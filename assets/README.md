# assets/

Recursos del juego: sprites, efectos, audio y fuentes. **Todos deben ser originales** o tener una
licencia compatible y documentada en [ASSETS_LEDGER.md](ASSETS_LEDGER.md).

Regla fija del proyecto: nada de música, audio, sprites, capturas ni fotogramas extraídos del anime,
del manga o de juegos oficiales.

## Estado actual (v0.1.0)

Las carpetas están vacías (solo `.gitkeep`):

```
assets/sprites/   spritesheets (jugador, enemigos, efectos de escena)
assets/vfx/       texturas y hojas de efectos
assets/audio/     SFX y música
assets/fonts/     fuentes con licencia (si se añaden)
```

Todo lo que se ve hoy en pantalla se dibuja con primitivas de Canvas (menú, suelo de la arena,
muros y marcador de prueba). El `AssetLoader` ya existe y está probado, con un manifiesto vacío.

Cuando se añada un asset:
1. Guardarlo en la carpeta que corresponda.
2. Registrar una fila en `ASSETS_LEDGER.md` (id, archivo, tipo, autor, origen, licencia).
3. Añadirlo al manifiesto de carga y a la sección "Archivos referenciados" del ledger.
