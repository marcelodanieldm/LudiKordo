# Changelog

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versiones: semver. Lo mantiene la skill `release-prep`.

## [Sin publicar]

### Nuevo
- LudiKordo Bass, nivel 2: módulos 2.1 «Corcheas y silencios» (corchea, cambio de cuerda, silencio de negra, notas en la «y» y un groove de 4 compases) y 2.2 «Notas en las cuerdas Mi y La» (naturales, sostenidos y bemoles, la misma nota en dos cuerdas y raíces de una canción). 10 lecciones en tres idiomas (`src/content/bass/level2.ts`).
- LudiKordo Bass, nivel 2: módulos 2.3 «Raíz, quinta y octava» (formas en el diapasón, en blancas, en negras y en octavas de corcheas, la quinta de abajo y una línea sobre Do–La menor–Fa–Sol) y 2.4 «Apagado y articulación» (cortar con cada mano, notas largas y cortas y un groove). 9 lecciones con acordes de fondo en los ejemplos.
- LudiKordo Bass, nivel 2 completo: módulo 2.5 «Tocar con batería» (bombo, espacio para la caja, corcheas con el hi-hat, el groove de 2.4 con soul y una jam) y checkpoint 2 «Groove con batería sin cortes». Los ejemplos y los ejercicios con el bajo pueden sonar con batería (`drums`) en lugar del clic.
- Cobro web (opción B, ADR 0011), parte 1: backend en Supabase para suscripciones con Mercado Pago en pesos, cripto (USDC/USDT, prepago) y promos con porcentaje, ciclos, vigencia y tope; Paddle en dólares y reales va por RevenueCat. Guía de puesta en marcha en `docs/WEB_BILLING.md`.
- Cobro web, parte 2: página de suscripción `/premium/` (inicio de sesión con Google, app, plan, país, forma de pago y moneda, código de promo, estado y cancelación) en español, inglés y portugués, y panel `/premium/admin.html` con el seteador de promos y los precios web. Enlace desde la sección de planes del sitio.
- Cobro web, parte 3: «Iniciar sesión con Google» en Perfil y en el paywall de las tres apps. La cuenta se conecta con RevenueCat, así el Premium pagado en la web aparece en la app y en otros dispositivos. Sin dependencias nuevas: el inicio de sesión se abre en el navegador.

## [0.4.0] — 2026-11-24

### Nuevo
- LudiKordo Guitar: tarjeta «Tus manos en la guitarra» en el paso «Entiende». Muestra el acorde (o la araña) con un color por dedo, vista como la ve el alumno o de frente, el pulgar detrás del mástil, O y X, los pasos para colocar los dedos uno por uno con su nota, y «Escuchar cómo suena» con la cuerda que suena iluminada. Guías de postura: el mástil de costado (bien y evita) y la zona de la mano derecha con p-i-m-a. En todas las lecciones de acorde, en 1.2.2, 1.2.3 y 1.4.2.
- La misma tarjeta llega a LudiKordo (bajo) y LudiKordo Electric Guitar: araña y guías de postura en 1.2.1, 1.3.1 y 1.3.2 del bajo y en 1.2.2 y 1.3.1 de la eléctrica, más todos los acordes de mano de la eléctrica. La guía de mano derecha muestra la púa entre las pastillas en la eléctrica y el pulgar apoyado en la pastilla con índice y medio alternados en el bajo.
- Cambios en un minuto (bajo y guitarras): un minuto cambiando entre dos acordes (o dos notas en el bajo), contados por el micrófono o tocando la pantalla, con récord, historial y consejos para la mano (dedo ancla, dedo que se desliza, dedos que se mueven en bloque).
- Notas en el mástil: entrenador del diapasón de un minuto por ronda, en tres etapas (trastes 0 a 5, hasta el 12, con ♯ y ♭); se contesta en la pantalla o tocando el instrumento, y las notas falladas o lentas vuelven más seguido.
- Ritmo: cuatro compases en una grilla de corcheas, con cuenta previa y clic, en tres niveles y cinco tempos; cada nota queda marcada a tiempo, adelantada, atrasada o perdida, con consejos para la mano y el tempo sugerido.
- Repetir un tramo: en la práctica en vivo de canciones y ejercicios se eligen unos compases para tocar en bucle (hasta 8 vueltas), también a tempo lento.
- Cartoon de acordes animado (guitarras): la mano arma el acorde dedo por dedo, con el pulgar detrás del mástil, la cejilla y el rasgueo, y vibran solo las cuerdas que suenan.
- Ejemplos de práctica sobre los acordes del ejercicio y con la partitura que sigue la nota que suena; en improvisación, una frase de pregunta y respuesta que cae en notas del acorde.
- Explicaciones centradas en la mano y los cinco dedos en lecciones y práctica de las tres apps.
- Ejercicios con el instrumento (notas, rasgueo, improvisación, vibrato y bend): antes de empezar, una explicación de cómo hacerlo armada con los datos del ejercicio (tempo, cuerdas, trastes, figuras, patrón contado, escala) y un ejemplo para escuchar; al terminar, una devolución con el conteo nota por nota (a tiempo, antes, tarde, otra nota, no se oyó), las notas con problemas y hasta tres consejos concretos. En las tres apps.
- La app de guitarra criolla se llama «LudiKordo Guitar».
- La app de guitarra eléctrica se llama «LudiKordo Electric Guitar» (antes, provisional «Kordi Guitar»).
- Guitarra criolla: módulos 5.4–5.6 (armónicos, pizzicato, tambora, rasgueo continuo, vibrato, modos dórico, mixolidio y frigio, proyecto final) y checkpoint 5; curso completo de 151 lecciones y cancionero de 18 canciones.
- Guitarra criolla: módulos 5.1–5.3 (mapa del mástil, tríadas e inversiones, chord-melody), acordes C/E, G/B y D/F# y tres canciones de nivel 5.
- Guitarra criolla: Práctica con banda, un ejercicio por cada lección (se abre al terminarla y se enlaza desde su final) y repasos de los niveles 1 a 4; filtro por nivel en la lista de ejercicios.
- Guitarra criolla: módulos 4.4–4.6 (las cinco cajas, escalas mayor y menor natural, fraseo e improvisación sobre los cambios) y checkpoint 4; nivel 4 completo.
- Guitarra criolla: módulos 4.1–4.3 (campo armónico, acordes de jazz con II-V-I mayor y menor y comping, bossa nova con pulgar, dedos sincopados y batida), 12 acordes nuevos en el álbum y canciones de jazz y bossa nova.
- Guitarra criolla: módulo 3.7 (6/8, zamba, chacarera, tango y milonga, vals criollo), nivel 3 completo y cuatro canciones de música popular.
- Compases de 3/4 y 6/8 en el motor (rasgueo, batería, banda, ejemplos y tablatura) y cuatro estilos de banda nuevos: zamba, chacarera, tango y vals criollo; género «Música popular» en el cancionero.
- App de guitarra criolla desde el mismo código (ADR 0010, `npm run android:nylon`): ruta de 5 niveles y 151 lecciones, y los módulos gratuitos 1.1 y 1.2 en es, en y pt, con timbre de nylon, figuras de la criolla y Kordi con guitarra criolla.
- Guitarra criolla: módulos 3.5–3.6 (ligados, arrastre, trino, escala de blues, pentatónica mayor, cajas 1 y 2) y checkpoint 3.
- Guitarra criolla: módulos 3.1–3.4 (media cejilla, cejillas formas de E y de A, séptimas, boogie, blues en Mi y La, turnaround), 14 acordes nuevos en el álbum y tres canciones (rock, pop y blues).
- Guitarra criolla: nivel 2 completo (rasgueos con pulgar e índice, chasquido, arpegios p-i-m-a, bajo alternado y constante, teoría de intervalos y tríadas, capotraste, pentatónica, improvisación y blues de 12 compases), checkpoint 2 y dos canciones más (pop y blues).
- Guitarra criolla: álbum de acordes (los acordes desbloquean canciones), módulos 2.1–2.3 con 14 acordes abiertos (incluidas E7, A7, D7, G7, Em7 y Am7) y las dos primeras canciones del cancionero.
- Guitarra criolla: nivel 1 completo (25 lecciones: pulsar tirando y apoyando, pulgar en los bajos, mano izquierda, cromático, pulso, figuras, corcheas y tablatura) y checkpoint 1.

## [0.3.0] — 2026-11-19

### Nuevo
- Práctica de habilidades (bajo y guitarra): 34 ejercicios por habilidad con evaluación en vivo nota por nota (a tiempo, antes, tarde, otra nota, perdida), racha, estrellas y tempos que se desbloquean.
- Banda que acompaña: batería sintetizada en 9 estilos (rock, pop, funk, balada, shuffle, jazz, soul, reggae, bossa), bajo o guitarra y teclado según el cifrado; cada parte se prende o apaga.
- Improvisación con la escala y «Practicar con la banda» en cada canción del cancionero.
- Dibujos de la mano que se mueven con el sonido; tono del bajo más audible en el teléfono.
- APK de prueba numerados con la versión de app.json.

### Arreglos
- El cancionero de guitarra mostraba los nombres de módulo del bajo.
- El afinador y el metrónomo se apagan al salir de la pestaña Practicar.

## [0.2.0] — 2026-11-18

Primera versión en APK para instalar a mano (teléfonos y tablets), de las dos apps. No sale por Google Play.

### Nuevo
- App de guitarra eléctrica desde el mismo código (ADR 0009): curso completo de 4 niveles, 132 lecciones y 4 checkpoints, en es, en y pt.
- Ejercicios de guitarra: rasgueo, bend, vibrato e improvisación sobre una pista; ejemplos con timbres de guitarra eléctrica, pista de acompañamiento y efectos (delay, reverb, chorus).
- Cancionero de guitarra: 10 canciones originales (rock, pop, funk, jazz y gospel).
- Bajo: nivel 1 completo con checkpoint, pentagrama en clave de fa (módulo 2.6), ejemplos sonoros y cancionero de 14 canciones.
- Versiones en APK con el workflow `apk-release` (tag `apk-vX.Y.Z`): las dos apps, para ARM de 64 y 32 bits y x86_64.

### Arreglos
- Detección de notas y tempos ajustados al micrófono del teléfono; correcciones de las revisiones de cada nivel.

### Nuevo
- Código base: curriculum de 123 lecciones, 4 lecciones modelo, 4 tipos de ejercicio, detección de notas, progreso y suscripciones.
- Flujo agéntico: reglas compartidas, subagentes y skills, CI, revisión con Claude y deploy a Google Play por etapas.
