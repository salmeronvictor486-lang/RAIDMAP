# RAIDMAP

Mapas interactivos de Escape from Tarkov pensados para tenerlos abiertos durante la raid, en el segundo monitor o en el móvil. Eliges **modo** (PvP, PvE o Season), **bando** (PMC o Scav) y **mapa**, y cambian los jefes, las salidas, los precios y las misiones.

## Qué tiene

- **14 mapas**, con Factory de noche, Ground Zero 21+ y The Lab a oscuras como variantes.
- **Salidas de tu bando**, con lo que piden (dinero, bengala, cooperativa, objeto) y la distancia si marcas dónde estás.
- **Jefes** con su probabilidad en cada zona, escoltas y oleadas, según el modo.
- **Loot suelto** coloreado por valor medio, con filtro de precio y las zonas que más valen.
- **Contenedores, llaves, interruptores, minas, morteros, BTR y francotiradores.**
- **Misiones**: marcas las que llevas y solo ves sus objetivos. Cada una enlaza a la wiki.
- **Reloj de raid** y hora de Tarkov.
- **Tu posición por capturas**: en Chrome o Edge de PC, eliges la carpeta `Documentos\Escape from Tarkov\Screenshots` y cada captura que haces en el juego te sitúa en el mapa. Solo se leen los nombres de los archivos y no sale nada del navegador. También puedes arrastrar una captura al mapa.
- Funciona sin conexión con los mapas que ya hayas abierto (vista de esquema).

Atajos: `1`–`4` vistas rápidas, `/` buscar, `M` mapas, `P` mi posición, `V` satélite, `RePág`/`AvPág` plantas, `0` mapa entero.

## Publicarlo en GitHub Pages

1. **Settings → Pages → Source: GitHub Actions**. Con una cuenta gratuita el repositorio tiene que ser público.
2. **Settings → General → Default branch: `main`**. Si no, GitHub no ejecuta la actualización de cada 6 horas.
3. Sube cualquier cambio a `main` o lanza a mano el flujo «Publicar RAIDMAP».

El flujo vuelve a descargar los datos cada 6 horas.

## Probarlo en local

```bash
python3 -m http.server 8000
```

Abre `http://localhost:8000`. No funciona haciendo doble clic en `index.html`, porque el navegador no deja leer los JSON desde un archivo.

Para regenerar los datos (Node 22, sin dependencias):

```bash
node scripts/build-data.mjs
```

## Cómo está hecho

| Archivo | Qué es |
| --- | --- |
| `index.html` | Toda la aplicación: estilos, lógica y dibujo de marcadores en un canvas |
| `scripts/build-data.mjs` | Descarga la API de tarkov.dev y la resume en un JSON por modo y mapa |
| `data/` | Datos generados; no se editan a mano |
| `sw.js` | Copia para usarlo sin conexión |
| `.github/workflows/pages.yml` | Actualización y despliegue |

## Límites conocidos

- El loot suelto indica dónde **puede** salir algo, no la probabilidad: tarkov.dev no la publica.
- End of the Line no tiene plano publicado; se muestra sobre una rejilla con sus coordenadas.
- The Lab a oscuras y Terminal no tienen salidas en los datos de origen.

## Créditos y licencias

- Datos, geometría y teselas: [tarkov.dev](https://tarkov.dev) ([código MIT](https://github.com/the-hideout/tarkov-dev)).
- Planos SVG: [Shebuka / tarkov-dev-svg-maps](https://github.com/the-hideout/tarkov-dev-svg-maps), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es), con los colores cambiados. Las miniaturas de `assets/mapas/` derivan de ellos y llevan la misma licencia. **No permite uso comercial ni usarlos en trampas.**
- [Leaflet](https://leafletjs.com) (BSD-2), [Material Design Icons](https://pictogrammers.com) (Apache 2.0), Bender de Jovanny Lemonad (OFL).

Proyecto de fans sin relación con Battlestate Games. Escape from Tarkov es una marca de Battlestate Games.
