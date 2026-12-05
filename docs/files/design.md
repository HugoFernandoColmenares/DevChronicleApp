# Diseño — Libreta de apuntes

La superficie pública de DevChronicle es una **libreta de apuntes de software**: un escritorio neutro, una hoja con renglones y línea de margen, pestañas separadoras como navegación y notas adhesivas para los avisos. La promesa del producto sigue siendo encontrar y leer con comodidad: la libreta enmarca la prosa y el código, no compite con ellos.

Este archivo describe el sistema tal como está implementado en `src/styles.css` y en los estilos de cada sección. Sustituye a la dirección anterior, «Civic Terminal», que la Fase 3 del plan de mejoras pedía renovar.

## Marca y voz

- **Nombre:** DevChronicle, con la nota manuscrita «libreta de apuntes de software» bajo la marca.
- **Voz:** directa y técnica, en español. Solo se conservan en inglés los nombres propios de software (Firebase Studio, Android Studio, etc.).
- **Marca gráfica:** monograma «DC» sobre una hoja con renglones (`site-header.html`). El icono de la pestaña es `public/favicon.svg` (la misma hoja, con margen rojo y un trazo de resaltador), y `favicon.ico` es su copia para navegadores viejos.

## Tokens (`:root` en `src/styles.css`)

| Token                | Claro     | Oscuro           | Rol                                         |
| :------------------- | :-------- | :--------------- | :------------------------------------------ |
| `--color-desk`       | `#e6e9e2` | `#0d131a`        | Escritorio detrás de la hoja                |
| `--color-paper`      | `#fcfcf8` | `#151d27`        | Hoja                                        |
| `--color-surface`    | `#ffffff` | `#1b2532`        | Fichas, campos y tarjetas                   |
| `--color-rule`       | `#dfe8f1` | slate al 11 %    | Renglones                                   |
| `--color-margin`     | `#e9a7a7` | rojo al 38 %     | Línea de margen y detalles de ficha         |
| `--color-ink`        | `#1c2631` | `#e5ecf3`        | Texto principal                             |
| `--color-muted`      | `#4a5767` | `#a9b6c4`        | Texto secundario                            |
| `--color-accent`     | `#0f766e` | `#2dd4bf`        | Tinta azul petróleo: botones, foco, enlaces |
| `--color-accent-ink` | `#0d5f58` | `#5eead4`        | Texto de acento sobre papel                 |
| `--color-marker`     | `#fff1a6` | amarillo al 28 % | Resaltador                                  |
| `--color-sticky`     | `#fdf0b5` | `#3a3417`        | Nota adhesiva                               |
| `--color-slate`      | `#172131` | `#0b1119`        | Bloques de código                           |

Contraste (WCAG AA): tinta sobre papel ≈ 15:1, texto secundario ≈ 7:1, acento sobre papel ≈ 5,4:1 y texto blanco sobre el botón de acento ≈ 5,5:1. En oscuro, tinta ≈ 14:1 y acento ≈ 9:1. Los números decorativos del 404/503 llevan `aria-hidden`.

El tema sigue `prefers-color-scheme` hasta que quien lee elige claro u oscuro en el control de la cabecera (sol y luna). Esa elección se guarda en el navegador. Solo cambian los tokens, no la composición.

## Tipografía

| Familia        | Uso                                                                  |
| :------------- | :------------------------------------------------------------------- |
| Source Serif 4 | Titulares y títulos de tarjetas                                      |
| Source Sans 3  | Interfaz y prosa del lector (muy legible)                            |
| Caveat (OFL)   | **Solo acentos cortos**: antetítulos, notas al margen, nota adhesiva |
| JetBrains Mono | Código, editor, metadatos y etiquetas                                |

Todas están alojadas en `public/fonts` (licencias OFL; la de Caveat está en `public/fonts/LICENSE-caveat.txt`). La manuscrita nunca se usa para párrafos ni para texto por debajo de ~1,5 rem.

## Espaciado

El ritmo no se arma con `margin` de los hijos. Los grupos usan flex o grid y `gap`; el espacio hacia el borde de un bloque es `padding` del padre. En `src/` el único `margin` que queda es el reset universal (`*, *::before, *::after { margin: 0 }`) y el de `body`, para anular los márgenes del agente de usuario. `--color-margin` y `--margin-x` son la línea roja de la libreta, no márgenes CSS.

## Arquitectura CSS (SOLID / DRY)

Los tokens, utilidades y clases genéricas viven solo en `src/styles.css`. Cada componente guarda estilos que no se repiten en otro sitio y, si hace falta, sus propias media queries. No se redefinen `.copy`, `.split`, `.btn` ni el resto de clases compartidas en un CSS de feature.

Clases genéricas:

| Clase                                 | Uso                                                                                   |
| :------------------------------------ | :------------------------------------------------------------------------------------ |
| `.page`                               | Hoja de contenido: columna con `gap`                                                  |
| `.stack`                              | Hijos en columna                                                                      |
| `.cluster` / `.cluster--between`      | Hijos en fila, a veces con espacio entre extremos                                     |
| `.actions`                            | Grupo de botones o enlaces                                                            |
| `.split`                              | Dos columnas desde `62rem`: prosa ancha a la izquierda, acción o enlaces a la derecha |
| `.kicker`                             | Antetítulo manuscrito                                                                 |
| `.title` / `.title--section`          | Titular de página o de bloque                                                         |
| `.copy`                               | Párrafo de lectura (tinta secundaria, ~1.06 rem, interlineado 1.65)                   |
| `.filter` / `.filter__control`        | Campo de catálogo (buscador y combobox)                                               |
| `.suggest`                            | Lista de autocompletado                                                               |
| `.muted`                              | Texto secundario sin el tamaño de `.copy`                                             |
| `.meta` / `.meta--caps`               | Metadatos en monoespaciada                                                            |
| `.link`                               | Enlace subrayado de acento                                                            |
| `.results`, `.empty`, `.empty-state`  | Conteos y estados vacíos                                                              |
| `.back`, `.mast`, `.chip`, `.rule`    | Volver, cabecera de lectura, pastilla, raya de tinta                                  |
| `.error-state` / `.error-state__code` | 404/503 blandos                                                                       |

En pantallas anchas (desde `62rem`) `.split` ensancha el texto y coloca el segundo hijo al frente. Se usa en la portada («Qué es este diario»), en `/articles` y en `/challenges`. `.copy` no lleva `max-width`: el ancho lo marca la columna. La medida estrecha (~70ch) queda solo en `.article-canvas`, para el lector de una entrada.

## Patrones de composición

- **Shell:** escritorio → cabecera con marca y pestañas (Diario / Artículos / Desafíos, y Estudio solo para cuentas autoras) → hoja con renglones, margen rojo y perforaciones → pie sobre el escritorio. La pestaña activa se funde con la hoja.
- **Portada (`/`):** antetítulo manuscrito, marca, línea del producto y dos acciones. Debajo, «Qué es este diario» usa `.split` + `.copy`. El blog lleva una pastilla `NSFW` junto al enlace; el aviso completo sale en un cartel al pasar el cursor, al enfocar o al pulsar. Solo se muestran los últimos apuntes: la ficha «Lo más reciente» y hasta tres más. El archivo completo está en `/articles`.
- **Resaltador (`.marker`):** banda sobre el texto. En los títulos de ficha el color rota entre amarillo, rosa, menta y cielo, siempre el mismo para el mismo slug. El resto de la clase sigue en amarillo.
- **Archivo (`/articles`):** misma introducción `.split` + `.copy` que la portada, con el botón de volver al frente en pantallas grandes → `dev-search-field` con autocompletado y `dev-combobox` de etiquetas (buscable) → conteo → apuntes paginados (6 por página). Ambos filtros viven en `src/app/shared` y se encienden o apagan con `input()` de Angular.
- **Lector (`/post/:slug`):** columna de ~70ch; cabecera con metadatos en monoespaciada y una raya de tinta; bloques de código color pizarra con botón de copiar.
- **Desafíos:** misma cabecera `.split` + `.copy` que el archivo; búsqueda con autocompletado y combobox buscables de dificultad, lenguaje y etiqueta; fichas paginadas con margen rojo; el detalle repite la columna del lector.
- **404 y 503:** número manuscrito en tinta roja, titular y dos acciones.
- **Estudio:** mismos tokens sobre la misma hoja. Las listas de artículos y desafíos tienen búsqueda, estado y paginación. El editor es de dos columnas en escritorio y se apila en pantallas estrechas; los botones ocupan el ancho en móvil. Los diálogos de SweetAlert2 usan la paleta del sitio. El editor de desafíos está en español, igual que el de artículos.

## Estados de caída y copia sin conexión

- **Sello «Diario sin conexión»** en la cabecera siempre que `JournalService.offline` sea verdadero.
- **Nota adhesiva «Estás leyendo sin conexión»** encima del contenido cuando la página muestra la copia estática (`/offline/journal.json`) o datos de la caché del navegador. Dice la fecha de la copia, avisa que puede estar desactualizada y ofrece «Intentar de nuevo».
- Si no hay copia, se muestra el estado de error con «Intentar de nuevo». Una entrada inexistente nunca se rellena con la copia.

## Movimiento

Mínimo y con `prefers-reduced-motion`: entrada suave del encabezado de la portada y de la ficha destacada, subrayado de los títulos al pasar el cursor y una ligera inclinación de las notas adhesivas (se anula con movimiento reducido).

## Accesibilidad

Enlace «Saltar al contenido», `<main>` enfocable, navegación etiquetada, etiquetas visibles en el buscador y en las listas desplegables, `aria-live` en el conteo y en la nota sin conexión, `aria-current` en el paginador y foco visible de 2 px. La prueba E2E corre axe sobre la portada.

## Capturas

Las capturas de `docs/screenshots/` se generan con `npm run screenshots` contra los emuladores (Auth + Firestore) con datos importados de `public/content` y la cuenta falsa `admin@devchronicle.test`. Nunca se usan credenciales reales.
