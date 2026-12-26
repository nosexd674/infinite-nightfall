/* Coordinación entre enemigos (día 12): turnos de ataque, respiro y plazas de presión.
   Sin estado propio del juego: RunScene lo llama una vez por frame antes de mover a los enemigos
   y reparte el resultado en `opts` de cada `Enemy.update`. No lee entradas: solo posiciones,
   estados y tiempos.

   Reglas:
   - Token de ataque (`SESSION_CONFIG.maxAttackers`, hoy 1): solo un enemigo puede estar a la vez
     en aviso (`telegraph`) o golpeando (`active`), sea cuerpo a cuerpo o a distancia. Los
     hostigadores respetan el mismo turno.
   - Hueco entre ataques (`turnGapMs`): cuando un ataque termina (pasa a recuperación, lo aturden
     o muere), nadie empieza otro aviso hasta que pasa el hueco.
   - Respiro (`attacksBeforeBreath` ataques seguidos → `breathMs`): pausa real sin avisos ni
     ataques para que el jugador respire, se mueva y lea la pantalla.
   - Plazas de presión cuerpo a cuerpo (`maxMelee` de la oleada): como mucho esos enemigos
     cuerpo a cuerpo pueden perseguir/acercarse a la vez. Los demás esperan su turno en una ronda
     alrededor del jugador (`waitRadius`), repartidos y dentro de la arena; los que tienen plaza
     pero no el token se apartan hasta `standoffRadius` (no se pegan al jugador).
   - La percepción (día 11) no cambia: un enemigo que no ve al jugador no recibe plaza ni permiso
     de ataque; sigue con su memoria (va a la última posición vista, busca y vuelve a su zona).
   - Apoyo (día 19): el demonio de apoyo (`cfg.support`) cuenta como enemigo a distancia para
     plazas y espera, pero solo pide el turno cuando la escena le ha encontrado un aliado herido
     (`wantsToken`); su canalización ocupa el token como cualquier aviso (uno a la vez). El apoyo no
     retiene el turno (vuelve al reparto). Cuando en el reparto hay un controlador o un apoyo, los
     enemigos a distancia listos rotan por turno: va el que lleva más tiempo sin actuar (empate: el
     más cercano), así el controlador también ataca cuando hay un apoyo más cerca. En las oleadas
     1-10 (sin arquetipos nuevos) se mantiene la regla de siempre: el más cercano.
   - Jefes (día 15): un enemigo con `isBoss` no ocupa plaza de presión y tiene prioridad en el
     turno: si está listo (en reposo, sin enfriamiento) se lleva el token. Mientras el jefe avisa
     o golpea, los adds esperan como cualquier otro enemigo; si el jefe está en recuperación o
     enfriamiento, el turno puede pasar a un add (siempre uno a la vez, con hueco y respiro). */

(function (root) {
  'use strict';
  var DS = root.DS || (root.DS = {});

  var DEFAULTS = {
    turnGapMs: 380,
    attacksBeforeBreath: 2,
    breathMs: 1500,
    standoffRadius: 52,
    waitRadius: 96,
    waitRadiusStep: 8,
    slotHysteresis: 24,
    defaultMaxMelee: 2
  };

  function Coordinator(cfg) {
    this.cfg = {};
    var k;
    for (k in DEFAULTS) this.cfg[k] = DEFAULTS[k];
    if (cfg) for (k in cfg) if (cfg[k] !== undefined) this.cfg[k] = cfg[k];
    this.reset();
  }

  Coordinator.prototype.reset = function () {
    this.turnGapLeftMs = 0;
    this.breathMsLeft = 0;
    this.attacksSinceBreath = 0;
    this.attacksTotal = 0;
    this.breaths = 0;
    this.threatening = 0;
    this.attackOpen = false;
    this.turnState = 'open';
    this.engagedCount = 0;
    this.waitingCount = 0;
    this.rangedCount = 0;
    this.maxMelee = 0;
    this._threat = {};
    this._engaged = {};
    this._plans = {};
    this._tokenId = null;
    this._lastKind = null; // tipo del último ataque terminado ('melee' | 'ranged'), para alternar
    this._acted = {};      // día 19: último número de turno en que atacó cada enemigo (reparto justo a distancia)
    this._actSeq = 0;
  };

  function emptyPlan(e) {
    return { role: 'none', canAttack: false, waitX: e.x, waitY: e.y, standoff: 0 };
  }

  /** Plan del frame para un enemigo: { role, canAttack, waitX, waitY, standoff }. */
  Coordinator.prototype.getPlan = function (e) {
    return this._plans[e.id] || emptyPlan(e);
  };

  /** Estado del turno para HUD, depuración y pruebas. */
  Coordinator.prototype.getInfo = function () {
    return {
      turn: this.turnState,
      open: !!this.attackOpen,
      breathMsLeft: Math.round(this.breathMsLeft),
      turnGapLeftMs: Math.round(this.turnGapLeftMs),
      engaged: this.engagedCount,
      waiting: this.waitingCount,
      ranged: this.rangedCount,
      maxMelee: this.maxMelee,
      attacksTotal: this.attacksTotal,
      attacksSinceBreath: this.attacksSinceBreath,
      breaths: this.breaths
    };
  };

  /**
   * Calcula el plan del frame. `waveCfg` es la oleada actual (su `maxMelee` limita las plazas
   * cuerpo a cuerpo). Devuelve el estado del turno.
   */
  Coordinator.prototype.update = function (dtMs, enemies, player, playerAlive, waveCfg, arena) {
    var cfg = this.cfg;
    var i, e;
    enemies = enemies || [];
    player = player || { x: 0, y: 0 };

    // 1. Relojes del turno: hueco entre ataques y respiro.
    if (this.turnGapLeftMs > 0) this.turnGapLeftMs = Math.max(0, this.turnGapLeftMs - dtMs);
    if (this.breathMsLeft > 0) this.breathMsLeft = Math.max(0, this.breathMsLeft - dtMs);

    // 2. Fin de ataques: aviso/activo → cualquier otra cosa (recuperación, aturdido o muerte).
    var threatening = 0;
    var nextThreat = {};
    for (i = 0; i < enemies.length; i++) {
      e = enemies[i];
      var th = (e.state === 'telegraph' || e.state === 'active');
      if (th) threatening++; // incluye al jefe: mientras avisa o golpea, nadie más ataca
      var was = !!this._threat[e.id];
      if (was && !th && playerAlive) {
        this.turnGapLeftMs = cfg.turnGapMs;
        this.attacksTotal++;
        this.attacksSinceBreath++;
        this._lastKind = e.cfg.ranged ? 'ranged' : 'melee';
        this._actSeq++;
        this._acted[e.id] = this._actSeq; // día 19: queda anotado para el reparto entre los de a distancia
        if (this.attacksSinceBreath >= cfg.attacksBeforeBreath) {
          this.attacksSinceBreath = 0;
          this.breathMsLeft = cfg.breathMs;
          this.breaths++;
        }
      }
      if (th) nextThreat[e.id] = true;
    }
    this._threat = nextThreat;
    this.threatening = threatening;

    var maxAttackers = (DS.SESSION_CONFIG && DS.SESSION_CONFIG.maxAttackers) || 1;
    var open = !!playerAlive && threatening < maxAttackers && this.turnGapLeftMs <= 0 && this.breathMsLeft <= 0;
    this.attackOpen = open;
    this.turnState = !playerAlive ? 'none'
      : (this.breathMsLeft > 0 ? 'breath'
        : (this.turnGapLeftMs > 0 ? 'gap'
          : (threatening > 0 ? 'busy' : 'open')));

    // 3. Plazas de presión cuerpo a cuerpo: los más cercanos que ya perciben al jugador (o están
    //    en medio de un ataque) y no están aturdidos. Pequeña ventaja para quien ya tenía plaza.
    var maxMelee = (waveCfg && waveCfg.maxMelee > 0) ? waveCfg.maxMelee : cfg.defaultMaxMelee;
    var cands = [];
    for (i = 0; i < enemies.length; i++) {
      e = enemies[i];
      if (!e.alive || e.cfg.ranged || e.isBoss) continue; // el jefe no ocupa plaza de presión
      if (e.state === 'stunned' || e.state === 'dying' || e.state === 'dead' || e.state === 'mark') continue;
      var attacking = (e.state === 'telegraph' || e.state === 'active' || e.state === 'recovery');
      if (!e.reacted && !attacking) continue; // sin ver al jugador: manda la memoria (día 11)
      var dx = e.x - player.x;
      var dy = e.y - player.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      var bonus = this._engaged[e.id] ? cfg.slotHysteresis : 0;
      cands.push({ e: e, score: d - bonus, idx: i });
    }
    cands.sort(function (a, b) { if (a.score !== b.score) return a.score - b.score; return a.idx - b.idx; });
    var engaged = {};
    for (i = 0; i < cands.length && i < maxMelee; i++) engaged[cands[i].e.id] = true;
    this._engaged = engaged;

    // 4. Turno libre: se concede a un solo enemigo listo (en idle, percibiendo al jugador, con
    //    plaza o a distancia y sin enfriamiento). Se mantiene mientras siga listo (sin parpadeo).
    //    Si hay listos de los dos tipos (cuerpo a cuerpo y a distancia), se alterna con el tipo
    //    del último ataque para que los hostigadores no se queden sin turno; dentro del tipo,
    //    el más cercano al jugador. Solo ese puede acercarse a atacar y avisar.
    var tokenId = null;
    if (open) {
      // Prioridad del jefe (día 15): si está listo, se lleva el turno; los adds esperan.
      for (i = 0; i < enemies.length; i++) {
        e = enemies[i];
        if (e.isBoss && e.alive && e.state === 'idle' && e.reacted && (e.attackCooldownLeft || 0) <= 0) { tokenId = e.id; break; }
      }
    }
    if (open && tokenId === null) {
      var prev = this._tokenId;
      for (i = 0; i < enemies.length; i++) {
        e = enemies[i];
        if (e.id !== prev || e.isBoss) continue;
        if (e.cfg.support) {
          // Día 19: el apoyo no retiene el turno aunque siga teniendo a quién curar (`wantsToken`):
          // vuelve al reparto para que los controladores y hostigadores no se queden sin turno.
        } else if (e.alive && e.state === 'idle' && e.reacted && (e.attackCooldownLeft || 0) <= 0 && (e.cfg.ranged || engaged[e.id])) tokenId = prev;
        break;
      }
      if (tokenId === null) {
        var ready = [];
        for (i = 0; i < enemies.length; i++) {
          e = enemies[i];
          if (!e.alive || e.isBoss || e.state !== 'idle') continue;
          // Día 19: el apoyo no necesita ver al jugador (cura a un aliado) y solo pide turno si
          // tiene un aliado herido a mano (`wantsToken`); los demás siguen necesitando `reacted`.
          if (e.cfg.support) { if (e.wantsToken === false) continue; }
          else if (!e.reacted) continue;
          if ((e.attackCooldownLeft || 0) > 0) continue;
          if (!e.cfg.ranged && !engaged[e.id]) continue;
          var tdx = e.x - player.x;
          var tdy = e.y - player.y;
          ready.push({ e: e, d: Math.sqrt(tdx * tdx + tdy * tdy), kind: e.cfg.ranged ? 'ranged' : 'melee' });
        }
        // Alternar tipo con el último ataque si se puede; si no, el más cercano de los listos.
        var pool = ready;
        if (this._lastKind && ready.some(function (r) { return r.kind !== this._lastKind; }.bind(this))) {
          pool = ready.filter(function (r) { return r.kind !== this._lastKind; }.bind(this));
        }
        // Día 19: cuando en el reparto hay un controlador o un apoyo, los enemigos a distancia
        // listos rotan por turno: va el que lleva más tiempo sin actuar (empate: el más cercano),
        // para que el controlador no se quede sin turno detrás de un apoyo siempre más cerca.
        // Sin arquetipos nuevos en el reparto (oleadas 1-10) se mantiene la regla de siempre
        // (el más cercano), así que esas oleadas se comportan exactamente igual que en v1.6.0.
        var newRanged = function (r) {
          return r.kind === 'ranged' && (r.e.cfg.support || (r.e.cfg.shape === 'controller'));
        };
        var fair = pool.some(newRanged);
        var bestD = Infinity;
        var bestAct = Infinity;
        for (i = 0; i < pool.length; i++) {
          var act = fair && pool[i].kind === 'ranged' ? (this._acted[pool[i].e.id] || 0) : 0;
          if (act < bestAct || (act === bestAct && pool[i].d < bestD)) {
            bestAct = act;
            bestD = pool[i].d;
            tokenId = pool[i].e.id;
          }
        }
      }
    }
    this._tokenId = tokenId;

    // 5. Planes. Los que no tienen plaza ni son a distancia esperan en ronda si ya te perciben.
    var waiters = [];
    var engagedCount = 0;
    var waitingCount = 0;
    var rangedCount = 0;
    for (i = 0; i < enemies.length; i++) {
      e = enemies[i];
      var plan = this._plans[e.id];
      if (!plan) { plan = emptyPlan(e); this._plans[e.id] = plan; }
      plan.role = 'none';
      plan.canAttack = false;
      plan.standoff = 0;
      plan.waitX = e.x;
      plan.waitY = e.y;
      if (!playerAlive || !e.alive) continue;
      var isThreat = (e.state === 'telegraph' || e.state === 'active');
      if (e.isBoss) {
        // El jefe ataca con el turno (prioridad arriba); no cuenta como plaza de presión.
        plan.role = 'engage';
        plan.canAttack = isThreat || (open && tokenId === e.id);
        plan.standoff = 0;
        continue;
      }
      if (e.cfg.ranged) {
        plan.role = 'ranged';
        plan.canAttack = isThreat || (open && tokenId === e.id); // el hostigador respeta el mismo turno
        rangedCount++;
        if (!plan.canAttack && e.state === 'idle' && e.reacted) waitingCount++;
        continue;
      }
      if (engaged[e.id]) {
        plan.role = 'engage';
        plan.canAttack = isThreat || (open && tokenId === e.id);
        plan.standoff = cfg.standoffRadius;
        engagedCount++;
        if (!plan.canAttack && e.state === 'idle' && e.reacted) waitingCount++;
        continue;
      }
      if (e.reacted && e.state !== 'stunned' && e.state !== 'recovery') {
        plan.role = 'wait';
        waiters.push(e);
        waitingCount++;
      }
    }

    // 6. Puntos de espera: alrededor del jugador, repartidos y dentro de la arena.
    var n = waiters.length;
    if (n > 0) {
      var list = [];
      for (i = 0; i < n; i++) {
        list.push({ w: waiters[i], a: Math.atan2(waiters[i].y - player.y, waiters[i].x - player.x), k: i });
      }
      list.sort(function (a, b) { if (a.a !== b.a) return a.a - b.a; return a.k - b.k; });
      var a0 = list[0].a;
      for (i = 0; i < n; i++) {
        var pl = this._plans[list[i].w.id];
        var ang = a0 + i * (Math.PI * 2 / n);
        var rad = cfg.waitRadius + cfg.waitRadiusStep * i;
        var tx = player.x + Math.cos(ang) * rad;
        var ty = player.y + Math.sin(ang) * rad;
        if (arena) {
          var wall = arena.wall || 0;
          var hw = (list[i].w.halfW || 8) + 6;
          var hh = (list[i].w.halfH || 10) + 6;
          tx = Math.max(wall + hw, Math.min(arena.width - wall - hw, tx));
          ty = Math.max(wall + hh, Math.min(arena.height - wall - hh, ty));
        }
        pl.waitX = tx;
        pl.waitY = ty;
      }
    }

    this.engagedCount = engagedCount;
    this.waitingCount = waitingCount;
    this.rangedCount = rangedCount;
    this.maxMelee = maxMelee;
    return this.getInfo();
  };

  DS.Coordinator = Coordinator;
})(typeof window !== 'undefined' ? window : globalThis);
