# El prompt, mejorado

La idea original, reescrita como un encargo sin ambigüedades. Sirve para rehacer el proyecto o para pedir ampliaciones.

---

**Objetivo.** Crea RAIDMAP, una web de mapas interactivos de Escape from Tarkov para consultar *durante* la raid. Tengo segundos para mirarla: lo importante tiene que verse sin tocar nada.

**Usuario.** Jugador hispanohablante, con la web en el segundo monitor o en el móvil.

**Elección inicial.** Mapa, modo (PvP, PvE, PvP Season) y bando (PMC, Scav). Cada combinación cambia los datos de verdad: probabilidad de jefes, salidas válidas, precios y misiones. Recuerda la última elección y permite compartirla por URL.

**Contenido por mapa.**
1. Salidas de mi bando, con requisitos, y tránsitos.
2. Jefes: probabilidad por zona, escoltas, oleadas y puntos exactos.
3. Loot suelto con los objetos posibles y su precio, y contenedores por tipo.
4. Inicios de PMC y Scav, francotiradores, minas y morteros.
5. Llaves y cerraduras, interruptores, BTR.
6. Misiones con objetivos en el mapa y enlace a la wiki.
7. Plantas: al cambiar de planta, lo que está en otra se atenúa.

**Herramientas de raid.** Cuenta atrás, hora de Tarkov, «estoy aquí» con distancia a cada salida, posición automática a partir del nombre de las capturas del juego, buscador y vistas rápidas (Esencial, Salidas, Loot, Todo).

**Datos.** API pública de tarkov.dev (`json.tarkov.dev`), resumida en un JSON ligero por modo y mapa y actualizada con GitHub Actions. Si falta un dato, dilo; no lo inventes.

**Técnica.** Un solo `index.html` sin framework, más los datos. Marcadores en canvas para que vaya fluido con miles de puntos. Funciona sin conexión. Se publica en GitHub Pages.

**Diseño.** Propio, oscuro para no deslumbrar, con el mapa como protagonista. Controles de 40 px o más en el móvil. Nada de aspecto de plantilla.

**Límites.** Nada que lea la memoria del juego ni se superponga a él. Respeta las licencias: los planos SVG son CC BY-NC-SA (atribución y sin uso comercial).

**Hecho cuando.** Todas las combinaciones de mapa, modo y bando cargan sin errores en escritorio y móvil, y los marcadores coinciden con el plano.
