# RAIDMAP

Mapas interactivos y guía completa de Escape from Tarkov, en **español, inglés y ruso**, pensados para tenerlos abiertos durante la raid, en el segundo monitor o en el móvil. Eliges **modo** (PvP, PvE o Season), **bando** (PMC o Scav) y **mapa**, y cambian los jefes, las salidas, los precios y las misiones.

## Mapas

- **14 mapas**, con Factory de noche, Ground Zero 21+ y The Lab a oscuras como variantes.
- **Pantalla de raid**: mapa a pantalla completa y una barra fija con el mapa, el modo, el bando, el buscador y el reloj. Se cambia de mapa sin salir.
- **Maqueta 3D** de los 14 mapas: relieve, edificios, plantas interiores, bosque, agua, vías y tendido eléctrico, con los contenedores, coches y armas fijas en su sitio real y los mismos marcadores a su altura, de tarde o de noche. El motor solo se descarga al pulsar «3D».
- **Fotos del sitio** al pasar el ratón por una salida, un tránsito, una puerta con llave, un objetivo de misión, un interruptor o un contenedor (en el móvil, al pulsarlo). Se amplían y llevan su autor. De momento cubren el 90 % de las salidas y tránsitos, el 95 % de las puertas, el 84 % de los objetivos y el 46 % de los interruptores: el resto no tiene foto en la wiki.
- **Vista aérea donde no hay foto**: puestos de francotirador, inicios, loot, jefes, armas fijas… enseñan un recorte de la imagen de satélite centrado en el punto (o del plano en Streets, Lighthouse y End of the Line, que no tienen satélite), siempre rotulado como tal. La ficha añade las fotos que haya a menos de 45 m, con su distancia.
- **Panel y mapa conectados**: al señalar una fila se resalta su marcador y al revés; también se pueden señalar y pulsar los rótulos. Desde la ficha se pasa al punto siguiente y se copia un enlace directo.
- **End of the Line**, con un plano propio de la planta principal calcado del que hay en el juego.
- **Salidas de tu bando**, con lo que piden (dinero, bengala, cooperativa, objeto) y la distancia si marcas dónde estás.
- **Jefes** con su probabilidad en cada zona, escoltas y oleadas, según el modo.
- **Loot suelto** coloreado por valor medio, con filtro de precio y las zonas que más valen.
- **Contenedores, llaves, interruptores, minas, morteros, BTR y francotiradores.**
- **Misiones**: marcas las que llevas y solo ves sus objetivos. Cada una enlaza a la wiki. Además de las de tarkov.dev están las de eventos (activos y pasados), la historia, Arena, la cadena de Povodyr y las retiradas, que salen de la wiki.
- **Primeros pasos**: nivel, lealtad, refugio y las misiones que llevas; las anteriores de cada cadena se dan por hechas.
- **Lo que necesito**: lo que piden tus misiones y el refugio, con los mapas donde sale cada objeto, y descuentas lo que ya tienes.
- **Eventos**: los activos, con su avance, y todos los anteriores por año.
- **Reloj de raid** y hora de Tarkov.
- **Tu posición por capturas**: en Chrome o Edge de PC, eliges la carpeta `Documentos\Escape from Tarkov\Screenshots` y cada captura que haces en el juego te sitúa en el mapa. Solo se leen los nombres de los archivos y no sale nada del navegador. También puedes arrastrar una captura al mapa.
- Funciona sin conexión con los mapas que ya hayas abierto (vista de esquema).

## Guía

- **Objetos**: buscador, precio e histórico del mercadillo, dónde venderlo, para qué sirve antes de venderlo y un plano con los sitios donde aparece.
- **Munición** con gráfico de daño y penetración, **llaves** y **qué lootear** por valor y casilla.
- **Misiones** con objetivos, requisitos, premios y un plano con cada objetivo numerado. Marcas las hechas y sabes cuáles tienes disponibles.
- **Antes de entrar**: en la portada y en la página de cada mapa, tus misiones disponibles allí, qué llevar y qué recoger de lo que te falta. Las misiones que el juego abre por diálogo o avance no se dan por disponibles hasta que las sigues, porque la fuente no dice qué las desbloquea.
- **Ahora mismo**: lo que más sube y baja en el Mercadillo, reposición de comerciantes y lo último que has visto.
- **Buscador**: `/` o `Ctrl+K`, flechas e `Intro`.
- **Refugio, comerciantes, trueques, fabricación y calculadoras** (comisión, beneficio, bitcoin).
- **Jefes** (vida, zonas, equipo), **logros, prestigio, temporada y habilidades**.
- **Wiki**: lector y buscador de la wiki de Fandom sin salir de la web. Las fotos de sitios se ven aquí; las demás se abren en Fandom, que no deja incrustarlas en otras webs.

El progreso se guarda por modo en tu navegador; no hay cuentas ni servidor.

Atajos del mapa: `1`–`4` vistas rápidas, `/` buscar, `M` mapas, `H` ocultar el panel, `P` mi posición, `T` maqueta 3D, `V` satélite, `RePág`/`AvPág` plantas, `0` mapa entero.

## Publicarlo en GitHub Pages

1. **Settings → Pages → Source: GitHub Actions**. Con una cuenta gratuita el repositorio tiene que ser público.
2. **Settings → General → Default branch: `main`**. Si no, GitHub no ejecuta la actualización de cada hora.
3. Sube cualquier cambio a `main` o lanza a mano el flujo «Publicar RAIDMAP».

El flujo vuelve a descargar los datos cada hora. Los precios del Mercadillo los pide la propia página al entrar y cada 5 minutos mientras está a la vista.

Al publicar, `scripts/paginas.mjs` crea una página real por cada mapa, jefe, misión, comerciante y objeto en los tres idiomas (`/es/jefe/reshala/`, `/en/mapa/customs/`…), con su título, resumen, imagen para compartir y `sitemap.xml`. Así las encuentran los buscadores. La app arranca encima de esa página y funciona igual; los enlaces antiguos con `#` siguen valiendo. Si se cambia de dominio, se indica con la variable `SITIO`.

## Probarlo en local

```bash
python3 -m http.server 8000
```

Abre `http://localhost:8000`. No funciona haciendo doble clic en `index.html`, porque el navegador no deja leer los JSON desde un archivo.

Para regenerar los datos (Node 22, sin dependencias):

```bash
node scripts/build-data.mjs
```

Para rehacer los planos de `assets/planos/` cuando cambien los mapas, mira la cabecera de `scripts/planos.cjs`.

Para rehacer las maquetas 3D (`assets/3d/`), con la web servida en el puerto 8123:

```bash
node scripts/tres-extrae.cjs /tmp/tres
python3 scripts/tres-monta.py /tmp/tres
node scripts/tres-portadas.cjs
```

Para bajar las fotos nuevas de la wiki y para rehacer el plano de End of the Line:

```bash
python3 scripts/fotos.py
python3 scripts/end-of-the-line.py
```

La cabecera de cada script dice qué necesita. `assets/three.js` es three.js 0.188 empaquetado con esbuild, con lo justo para la maqueta.

## Cómo está hecho

| Archivo | Qué es |
| --- | --- |
| `index.html` | Toda la aplicación: estilos, lógica y dibujo de marcadores en un canvas |
| `scripts/build-data.mjs` | Descarga la API de tarkov.dev y la resume en un JSON por idioma, modo y mapa |
| `scripts/paginas.mjs` | Prepara la web para publicarla: una página por ficha e idioma y el `sitemap.xml` |
| `scripts/og.cjs` | Imágenes que salen al compartir un enlace (`assets/og/`) |
| `scripts/misiones.mjs` | Lee de la wiki las misiones que tarkov.dev no trae. `misiones.json` es la copia que se usa si no responde |
| `scripts/extra.mjs`, `misiones-idioma.mjs`, `misiones-textos.txt`, `misiones-nombres.txt` | Las pasan a los tres idiomas, con nuestros objetos y mapas. Las frases nuevas que no sepa traducir salen en inglés y en el registro |
| `scripts/guia.mjs` | La parte de la guía: objetos, precios, misiones, comercio, jefes |
| `scripts/tres-*` | Generan las maquetas 3D a partir de los planos SVG y las alturas de los puntos |
| `idiomas/` | Traducción de la interfaz: la frase en español y su equivalente (`#` vale por un número y `*` por cualquier texto) |
| `data/` | Datos generados, una carpeta por idioma; no se editan a mano |
| `sw.js` | Copia para usarlo sin conexión |
| `.github/workflows/pages.yml` | Actualización y despliegue |

## Límites conocidos

- El loot suelto indica dónde **puede** salir algo, no la probabilidad: tarkov.dev no la publica.
- La maqueta 3D es aproximada: el relieve se calcula con la altura de los puntos de tarkov.dev, la altura de los edificios sin puntos dentro está estimada, y árboles, fachadas y tejados son decorativos. De contenedores y coches se conoce la posición, no hacia dónde miran.
- End of the Line solo tiene plano de la planta principal: tarkov.dev aún no publica el suyo, y cuando lo haga la web lo usará solo. Las puertas están puestas a ojo sobre el plano del juego.
- La wiki no tiene fotos de los puestos de francotirador, solo mapas marcados. Los puntos salen de las zonas de aparición de tarkov.dev.
- Las vistas aéreas se piden a tarkov.dev al momento: sin conexión se ve el plano en su lugar.
- Las fotos no se actualizan solas: si la wiki añade alguna, hay que repetir `scripts/fotos.py`. Sus pies están en inglés.
- La traducción de misiones y objetos es la de tarkov.dev; lo que no está traducido sale en inglés.
- La wiki en español es corta y está poco al día; por eso las guías salen en inglés, o en ruso si usas la web en ruso.
- The Lab a oscuras y Terminal no tienen salidas en los datos de origen.

## Créditos y licencias

- Datos, geometría y teselas: [tarkov.dev](https://tarkov.dev) ([código MIT](https://github.com/the-hideout/tarkov-dev)).
- Planos SVG: [Shebuka / tarkov-dev-svg-maps](https://github.com/the-hideout/tarkov-dev-svg-maps), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es), con los colores cambiados. Las imágenes de `assets/mapas/` y `assets/planos/` derivan de ellos y llevan la misma licencia. **No permite uso comercial ni usarlos en trampas.**
- Texto de la wiki: [Escape from Tarkov Wiki](https://escapefromtarkov.fandom.com), de sus autores, [CC BY-NC-SA](https://www.fandom.com/licensing). Los artículos se leen al momento por su API. De las misiones que no trae tarkov.dev se guardan los datos (objetivos, premios y cadena) traducidos.
- Fotos de `assets/fotos/`: copias reducidas de las de la wiki, de sus autores (cada una con su nombre y enlace en `assets/fotos/*.json` y en la web), CC BY-NC-SA. Son capturas del juego. **No permiten uso comercial.**
- El plano de End of the Line está calcado del que sale en el juego, a partir de una foto de Muhawi en la wiki.
- Las maquetas de `assets/3d/` y las portadas de `assets/mapas/` derivan de esos planos y comparten su licencia CC BY-NC-SA 4.0.
- [three.js](https://threejs.org) (MIT), [Leaflet](https://leafletjs.com) (BSD-2), [Material Design Icons](https://pictogrammers.com) (Apache 2.0), Onest y Sofia Sans Extra Condensed (OFL, `assets/fuentes.LICENSE.txt`).

Proyecto de fans sin relación con Battlestate Games. Escape from Tarkov es una marca de Battlestate Games.
