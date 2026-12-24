# Dúplex San Clemente: especificación para Next.js

Esta es la referencia para construir el sistema de reservas del dúplex con Claude Code. Sale del prototipo interactivo ([Reservas Dúplex San Clemente](https://claude.ai/artifact/XGABRv6DEJYJHxJPBiK9ip)) y de las decisiones que tomó Matias durante el diseño.

> **Sobre `prototipo.html`:** es el código fuente del prototipo (plantilla y lógica en un solo archivo). Usa un formato de plantillas propio del editor de diseño (`{{...}}`, `<sc-for>`, `<sc-if>`) y **no abre solo en el navegador**. Sirve para consultar los estilos exactos (colores, tamaños, sombras), el marcado de cada pantalla y la lógica de cálculo. La lógica está en la clase `Component`, al final del archivo, y se puede trasladar casi tal cual a TypeScript.

---

## 1. Alcance

Es una aplicación para un solo dueño (Matias) que administra **una unidad**, el dúplex completo, que se alquila por temporada. No hay portal para huéspedes. Todo está en español rioplatense ("tocá", "elegí") y los montos son en ARS.

Secciones (pestañas del encabezado):

1. **Calendario**: reservas del mes, resumen y ficha de la reserva.
2. **Gastos y roturas**: registro de gastos e incidentes, y neto del mes.
3. **Contactos**: huéspedes agendados con su historial.

Además hay un **menú flotante** (dock) abajo al centro con el mes, el botón "Gasto" y el botón "Nueva reserva".

---

## 2. Modelo de datos

Los montos se guardan como enteros en pesos y las fechas como `YYYY-MM-DD` (fecha local, sin hora). Las noches se calculan como `salida − entrada` en días.

### Contacto

| campo    | tipo     | notas                                                                                     |
| -------- | -------- | ----------------------------------------------------------------------------------------- |
| id       | string   |                                                                                           |
| nombre   | string   | requerido y único sin distinguir mayúsculas (se usa para reconocer huéspedes que vuelven) |
| telefono | string?  |                                                                                           |
| email    | string?  |                                                                                           |
| ciudad   | string?  |                                                                                           |
| creadoEn | datetime |                                                                                           |

### Reserva

| campo              | tipo           | notas                                                |
| ------------------ | -------------- | ---------------------------------------------------- |
| id                 | string         |                                                      |
| codigo             | string         | correlativo visible, p. ej. `#0425`. Uso propio: `—` |
| contactoId         | string \| null | null solo si `estado = uso_propio`                   |
| entrada            | date           | check-in                                             |
| salida             | date           | check-out, siempre posterior a `entrada`             |
| personas           | int            | 1–8                                                  |
| estado             | enum           | `confirmada` \| `falta_sena` \| `uso_propio`         |
| precioNoche        | int            | tarifa por noche                                     |
| totalPersonalizado | int \| null    | si tiene valor, reemplaza al cálculo                 |
| sena               | int            | monto de la seña                                     |
| color              | string (hex)   | de la paleta de huéspedes. Se ignora en uso propio   |
| notas              | string?        |                                                      |

Valores derivados (no se guardan):

- `noches = salida − entrada`
- `total = uso_propio ? 0 : (totalPersonalizado ?? precioNoche × noches)`
- `saldo = falta_sena ? total : total − sena`

### Documento

| campo            | tipo        | notas                                                          |
| ---------------- | ----------- | -------------------------------------------------------------- |
| id               | string      |                                                                |
| reservaId        | string      |                                                                |
| tipo             | enum        | `dni` \| `contrato` \| `sena` (comprobante) \| `otro`          |
| nombreArchivo    | string      |                                                                |
| tamaño           | int (bytes) |                                                                |
| url / storageKey | string      | archivo en un storage (S3, R2, Vercel Blob, Supabase Storage…) |
| subidoEn         | datetime    |                                                                |

Documentos requeridos por reserva de huésped: **DNI del titular, contrato firmado y comprobante de seña**. La reserva está "completa" cuando tiene al menos un archivo de cada uno de los tres tipos. Uso propio no lleva documentación.

### Gasto (gastos, roturas y problemas)

| campo            | tipo   | notas                                                                            |
| ---------------- | ------ | -------------------------------------------------------------------------------- |
| id               | string |                                                                                  |
| fecha            | date   |                                                                                  |
| categoria        | enum   | `rotura` \| `mantenimiento` \| `plomeria` \| `electricidad` \| `limpieza` \| `servicios` \| `problema` \| `otro` |
| descripcion      | string | requerido                                                                        |
| monto            | int    | puede ser 0 (problema registrado sin costo todavía)                              |
| cobradoAlHuesped | bool   | solo se puede marcar si en esa fecha había un huésped                            |
| pendiente        | bool   | pendiente o resuelto                                                             |

El gasto **no guarda** la reserva a la que pertenece: se deduce por la fecha (ver 4.6). Si se prefiere, se puede guardar `reservaId` al crearlo con esa misma regla y permitir corregirlo a mano.

### Evento (visitas, reuniones, arreglos coordinados)

| campo  | tipo   | notas                                  |
| ------ | ------ | -------------------------------------- |
| id     | string |                                        |
| fecha  | date   |                                        |
| hora   | string | requerido, `HH:MM`                      |
| titulo | string | requerido: qué va a pasar              |
| nota   | string | opcional                               |
| hecho  | bool   | si ya ocurrió                          |
| gasto previsto | categoría + estimado | opcional; **no entra en las cuentas** |
| gastoId | string | el gasto real, una vez cargado |

El evento es del día y de la propiedad, **no de la reserva**: si la reserva se mueve, el evento queda en su día.

---

## 3. Sistema visual

### Colores base

| uso                                          | color                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------- |
| Fondo de página                              | `#F2F5F4`                                                                 |
| Tarjetas                                     | `#FFFFFF`, borde `#DCE5E3`                                                |
| Tinta principal (texto, dock, cards oscuras) | `#10282E`                                                                 |
| Texto secundario                             | `#3F5458`, `#4F6468`, `#566A6E`                                           |
| Acento (CTA, hoy, recambio)                  | `#E2622E`                                                                 |
| Texto claro sobre tinta                      | `#F2F5F4`, apagado `#A9C3C1`                                              |
| Positivo / confirmado                        | `#1F6F6B`, fondo `#DCEFEC`, texto `#14514E`                               |
| Advertencia / falta / gastos                 | fondo `#FFF4EC` o `#FFF1E8`, borde `#F5D3BD`, texto `#8A3F0B` o `#A8430B` |
| Neto (tarjeta)                               | fondo `#E4F1EE`, borde `#C3DFD9`                                          |

### Paleta de reservas (8 colores para huéspedes)

`#1F6F6B` Verde mar · `#2F5D9E` Azul océano · `#E2622E` Naranja guardavidas · `#B8862B` Arena · `#7A4E8C` Ciruela · `#C2456B` Frambuesa · `#5E7A2E` Oliva · `#0E7C93` Celeste.

El color del texto sobre cada barra se calcula por contraste: blanco o `#1B1205`, el que tenga más contraste.

**Uso propio**: color exclusivo `#26363A` con rayado fino `repeating-linear-gradient(135deg, rgba(255,255,255,.22) 0 2px, transparent 2px 5px)` y texto blanco. **No está en la paleta y ninguna reserva de huésped lo puede elegir.**

**Falta seña**: el color de la reserva con un rayado claro encima, `repeating-linear-gradient(135deg, rgba(255,255,255,.42) 0 5px, transparent 5px 10px)`.

### Tipografía

- Títulos y números grandes: **Bricolage Grotesque** (500/700/800), con letter-spacing `-0.02em` en los títulos grandes.
- Texto: **Inter** (400/500/600).
- Etiquetas de sección: 12 px, mayúsculas, `letter-spacing: 0.08em`.

### Motivos propios

- **Franja de guardavidas**: banda de 6 px arriba de todo, `repeating-linear-gradient(90deg, #E2622E 0 28px, #F2F5F4 28px 56px)`.
- **Logo**: dos casitas (el dúplex) sobre dos olas, la de abajo en naranja, dentro de un cuadrado `#10282E` de 48 px con radio 14.
- **Ficha "ticket"**: bloque oscuro con ENTRA / N noches / SALE, línea punteada horizontal y dos "mordidas" circulares a los costados, como un talón.
- **Barra de marea**: en la card de ocupación, un trazo por noche del mes (alquilada `#F7B98A`, uso propio `#4D6A6F`, libre `#2A454B`).
- Radios: tarjetas 18–22 px, botones tipo píldora 999 px, inputs 10 px.
- Íconos: SVG de trazo, de 2 px aproximadamente. Sin emojis.

### Accesibilidad

Elementos clicables con `<button>` o `<a>` reales, áreas táctiles de 44 px o más, `aria-label` en los botones que solo tienen ícono, contraste AA y foco visible (`outline 2px #E2622E`).

---

## 4. Reglas de negocio

### 4.1 Horarios y recambio

- La entrada es a las **15:00** y la salida a las **10:00**.
- Una reserva **puede empezar el mismo día en que termina otra** (recambio). Eso no cuenta como superposición.
- Hay superposición cuando dos reservas comparten alguna noche: `a.entrada < b.salida && a.salida > b.entrada`. En ese caso se bloquea el guardado con el mensaje "Se superpone con X (fechas). Entrar el mismo día que otro sale sí se puede."
- El formulario y la ficha avisan cuando hay recambio y quedan 5 horas para limpieza: "ese día X deja el dúplex a las 10:00…".

### 4.2 Calendario: cómo se dibuja

- Grilla mensual de lunes a domingo, con 5 o 6 filas según el mes.
- **Cada día se divide en mañana y tarde.** La barra de una reserva empieza en la mitad derecha (la tarde) del día de entrada y termina en la mitad izquierda (la mañana) del día de salida, con las puntas redondeadas.
- El nombre del huésped aparece en el día de entrada y se repite al inicio de cada semana si la estadía continúa. Se recorta con "…" para no pasar el final de la barra ni el de la fila.
- **Recambio**: en la unión de las dos barras va un "nudo", un círculo blanco de 24 px con aro naranja y el ícono de flechas de intercambio. Una línea punteada muy suave marca la mitad del día. El nudo **nunca tapa el número del día** y tiene un tooltip: "Recambio: sale X 10:00 · entra Y 15:00".
- La reserva seleccionada lleva un subrayado interno oscuro.
- Al tocar un día ocupado se abre su ficha. Al tocar un día libre se abre "Nueva reserva" con esa fecha de entrada (si es pasada, se usa la de hoy).
- El día de hoy se muestra con un círculo naranja. Los días de otros meses van atenuados.

### 4.3 Precio

- Se carga el **precio por noche** y se muestra en vivo "precio × N noches = total".
- Con la casilla **"Usar un total personalizado"** se ingresa el total acordado. La interfaz indica la diferencia: "Descuento de $X sobre $Y" o "Recargo de…".
- La ficha muestra "Tarifa $X × N = $Y" y la etiqueta "Total personalizado" cuando corresponde.
- Uso propio no tiene cobro y no pide precio, seña ni contacto.

### 4.4 Ingresos, gastos y neto del mes

- **Ingresos del mes, prorrateados por noche**: cada noche que cae en el mes aporta `total / noches` de su reserva. Una estadía del 26/12 al 2/1 reparte su total entre diciembre y enero según sus noches. Uso propio no suma.
- **Gastos del mes** = suma de `monto` de los gastos con fecha en el mes y `cobradoAlHuesped = false`.
- **Recuperado** = suma de los que tienen `cobradoAlHuesped = true`. Se informa aparte y **no resta del neto**.
- **Neto = ingresos − gastos.** Margen = neto / ingresos.
- La ocupación es la cantidad de noches con huésped sobre los días del mes. Uso propio no cuenta como ocupación.

### 4.5 Contactos

- Al guardar una reserva de huésped se busca un contacto con el mismo nombre (sin distinguir mayúsculas). Si existe, se vincula y se actualizan el teléfono y el email si se cargaron. Si no existe, **se crea automáticamente**.
- En el formulario, el campo de nombre autocompleta con los contactos existentes y, al elegir uno, completa su teléfono y su email. Debajo indica "Contacto agendado · N estadías previas" o "Se agenda como contacto nuevo al guardar".
- La ficha del contacto muestra la cantidad de estadías, las noches totales, el total facturado y el historial. Cada estadía de la lista lleva al calendario, en ese mes y con esa reserva seleccionada.

### 4.6 Gastos vinculados a estadías

- La estadía de un gasto se deduce así: primero, la reserva cuya **salida** es esa fecha (lo que se encuentra al salir es de quien se va); si no hay, la reserva que ocupa esa noche.
- "Cobrado al huésped" solo está disponible si en esa fecha hay un huésped (no uso propio).
- La ficha de la reserva muestra "Durante esta estadía" con las **roturas, plomería, electricidad, problemas y otros**, sin limpieza, mantenimiento ni servicios, y el total a cargo del dueño.

### 4.7 Documentos

- En la ficha se elige el tipo (DNI, Contrato, Seña u Otro) y después se arrastra el archivo o se lo elige. Se aceptan PDF, JPG y PNG, y varios a la vez.
- Después de subir, el tipo seleccionado pasa solo al próximo documento faltante.
- Hay una checklist de los 3 requeridos (Cargado / Falta) y la lista de archivos con tipo, tamaño, fecha y un botón para quitar.
- Los archivos tienen datos personales (DNI), así que van en un storage **privado**, con URLs firmadas y de corta duración.

### 4.8 Estados

- "Marcar seña como cobrada" pasa la reserva de `falta_sena` a `confirmada`.
- Cada gasto alterna entre pendiente y resuelto con un toque.

---

## 5. Pantallas

### Encabezado

A la izquierda el logo, "Dúplex San Clemente" y un subtítulo. A la derecha las pestañas en una píldora: Calendario (cantidad de reservas próximas), Gastos y roturas (cantidad de pendientes) y Contactos (cantidad).

### Dock flotante

Fijo abajo al centro, de color `#10282E`, con sombra. Contiene: ‹ Mes Año › (tocar el nombre vuelve al mes actual), separador, "Gasto" (abre Gastos con el formulario limpio) y "Nueva reserva" (naranja). En Contactos se oculta la navegación de meses. La página reserva unos 130 px abajo para que el dock no tape contenido. Si molesta al navegar, la alternativa es una barra superior fija que se compacta al hacer scroll.

### Calendario

1. Cuatro cards de resumen: **Ocupación** (oscura, con % y barra de marea), **Neto del mes** (ingresos − gastos), **Próxima entrada** y **Entradas del mes** (con recambios y señas pendientes).
2. A la izquierda, la grilla del calendario con la leyenda (color de la reserva, rayado = falta seña, uso propio, recambio) y "Entrada 15:00 · Salida 10:00". Debajo, **Próximas estadías**: lista con franja de color, fecha, nombre, rango, noches, personas, total y estado.
3. A la derecha, la ficha:
   - **Ficha de reserva**: franja de color arriba, estado, botón Editar, nombre, personas, teléfono, código y selector de color (en uso propio, una leyenda de "color fijo"). Después el ticket (entra, noches, sale, tarifa, total, seña, saldo), los avisos de recambio, "Marcar seña como cobrada", las notas, "Durante esta estadía" y la documentación.
   - **Formulario de nueva reserva o edición**: tipo (Confirmada / Falta seña / Uso propio), titular con autocompletado, teléfono, email, entrada, salida, personas, aviso de recambio, bloque de precio (precio por noche, seña, cálculo, total personalizado), color, notas, errores y Guardar.

4. **Eventos**: al tocar un día se marca con un borde, además de la reserva completa, y la ficha muestra arriba ese día con sus eventos y "Agendar". Los días con eventos llevan una leyenda ("2 eventos"; solo el número en celdas angostas). Un evento hecho queda tachado. Debajo del calendario, **Próximos eventos** lista primero los que pasaron sin marcar. Propietarios y administradores agendan, editan y marcan; solo el propietario elimina. Si se agendó con gasto, al marcarlo como hecho pregunta "¿Cuánto salió?" y recién ahí se crea el gasto; hasta cargarlo queda con el aviso "Falta el gasto".

### Gastos y roturas

1. Resultado del mes: Ingresos (con noches alquiladas), Gastos y roturas (con lo recuperado) y **Neto** (card oscura y ancha, con el margen y una barra apilada de neto más cada categoría, con su leyenda).
2. Lista del mes con filtros (Todos / Pendientes / Roturas). Cada fila muestra el ícono de la categoría, la descripción, fecha · categoría · estadía, la etiqueta "Cobrado al huésped", el monto y el botón de estado.
3. Formulario "Registrar": las 8 categorías como botones con ícono, descripción, fecha, monto, "En esa fecha estaba X…", "Se le cobra al huésped" (solo si hay huésped), "Todavía está pendiente" y Guardar.

### Contactos

A la izquierda, un buscador (nombre, teléfono o ciudad) y la lista con avatar de iniciales en el color de su última reserva, estadías · ciudad · teléfono y una etiqueta ("Próxima: 3 ene", "Recurrente" o "Pasado"). A la derecha, la ficha: avatar grande, nombre, teléfono (`tel:`), email (`mailto:`), ciudad, "Nueva reserva para X", métricas (estadías, noches, total facturado) e historial.

Todas las pantallas deben funcionar en el celular: las columnas se apilan y el calendario scrollea horizontalmente dentro de su caja (ancho mínimo de 760 px).

---

## 6. Stack sugerido (Next.js 16)

- **Next.js 16** con App Router, Server Components y Server Actions para las mutaciones. Antes de empezar, conviene que Claude Code revise la documentación vigente de Next.js 16, porque algunas APIs cambiaron respecto de versiones anteriores.
- **TypeScript** y **Tailwind CSS**, con los colores de la sección 3 como tokens del tema. Fuentes con `next/font/google` (Bricolage Grotesque e Inter).
- **Base de datos**: Postgres (Neon, Supabase o Vercel Postgres) con **Drizzle** o **Prisma**.
- **Archivos**: storage privado (Supabase Storage, Cloudflare R2, S3 o Vercel Blob privado) con URLs firmadas.
- **Autenticación**: un solo usuario. Alcanza con Auth.js usando email o Google, restringido al email de Matias, o con Supabase Auth.
- **Validación**: Zod, compartido entre el formulario y el servidor.
- **Fechas**: `date-fns` o `Temporal`, trabajando siempre con fechas puras (sin zona horaria) para entrada y salida.
- **Dinero**: `Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })`.

Rutas sugeridas: `/calendario?mes=2027-01&reserva=ID`, `/gastos?mes=2027-01`, `/contactos?id=ID`, y `/reservas/nueva` y `/reservas/[id]/editar` como panel lateral o con rutas interceptadas.

---

## 7. Orden de construcción sugerido

1. **Base del proyecto**: Next.js 16, Tailwind con tokens, fuentes, layout con encabezado, pestañas, dock flotante y franja de guardavidas. Todo con datos falsos.
2. **Modelo y base de datos**: esquema de Contacto, Reserva, Documento y Gasto, migraciones y un _seed_ con los datos de ejemplo del prototipo.
3. **Lógica pura con tests** (`lib/`): noches, total, saldo, superposición con el recambio permitido, ingresos prorrateados por mes, neto, estadía de un gasto y detección de recambios. Conviene tener tests unitarios (Vitest) antes de armar la interfaz.
4. **Calendario de solo lectura**: grilla mensual, barras de medio día, etiquetas, nudo de recambio, navegación de meses desde el dock y cards de resumen.
5. **Ficha y formulario de reserva**: crear y editar, precio por noche con total personalizado, color (con el bloqueo del color de uso propio) y validación de superposición.
6. **Contactos**: creación automática al guardar la reserva, autocompletado en el formulario y pantalla con historial.
7. **Documentos**: subida al storage privado, checklist de requeridos y lista de archivos con quitar y descargar.
8. **Gastos y roturas**: formulario, lista con filtros, estado pendiente o resuelto, cobrado al huésped y el neto en las dos pantallas.
9. **Autenticación** y protección de todas las rutas y de los archivos.
10. **Pulido**: versión para celular, estados vacíos, accesibilidad y deploy (por ejemplo, en Vercel).

---

## 8. Datos de ejemplo (para el seed)

Hoy = 7 dic 2026. Los meses con más datos son diciembre de 2026 y enero de 2027.

- **Contactos**: Andrés Molina (CABA), Pablo Gómez (La Plata), Lucía Fernández (Quilmes), Martín Rossi (Rosario), Carla Benítez (CABA), Sofía Paz (Mar del Plata).
- **Reservas**:
  - Gómez: 5–12 ene 2026 (pasada, $70.000/noche) y 26 dic 2026–2 ene 2027 ($90.000/noche).
  - Fernández: 14–18 feb 2026 (pasada, $75.000/noche) y 3–10 ene 2027 ($100.000/noche, le falta el contrato).
  - Molina: 12–15 dic 2026.
  - Uso propio: 10–14 ene 2027.
  - Rossi: 14–21 ene 2027, falta seña, total personalizado de $720.000 (tarifa $110.000/noche).
  - Benítez: 24–31 ene 2027.
  - Paz: 31 ene–7 feb 2027, falta seña.
  - Recambios en enero: 10/1, 14/1 y 31/1.
- **Gastos de enero de 2027**:
  - Limpiezas de $25.000 los días 2, 10 y 31.
  - Reposera rota el 8/1: $38.000, pendiente.
  - Pintura de la baranda el 12/1: $62.000.
  - Vaso de licuadora el 18/1: $15.000, cobrado al huésped.
  - Luz el 20/1: $54.000.
  - Pérdida de agua el 27/1: $0, pendiente.
- **Resultado esperado para enero de 2027**: ingresos $2.365.000, gastos $229.000, recuperado $15.000, neto $2.136.000 (90 %).

Ese último punto sirve como test de aceptación del cálculo de ingresos y neto.
