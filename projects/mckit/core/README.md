# Core - MC Kit

Core de todo el paquete de librerias de MC Kit, incluye servicios, componentes y herramientas para facilitar el uso.

## Table of Contents

- [Installation](#installation)
  - [1. Install libraries](#1-install-libraries)
  - [2. Add Styles](#2-add-styles)
  - [3. Animations](#3-animations)
  - [4. Theme](#4-theme)
- [Components](#components)
  - [Card](#card)
  - [Color picker](#color-picker)
  - [Confirm dialog](#confirm-dialog)
  - [Date picker](#date-picker)
  - [Dialog](#dialog)
  - [Dialog service](#dialog-service)
  - [Dropdown menu](#dropdown-menu)
  - [Input Number](#input-number)
  - [Loaded Object](#loaded-object)
  - [Message](#message)
  - [Popover](#popover)
  - [Toast](#toast)
  - [Tooltip](#tooltip)

## Installation

### Auto install with Schematics

```bash
ng g @mckit/schematics:init
```

Esto se encarga de ejecutar todos los pasos, si no hubo error, ya ha dejado todo listo.

### 1. Install libraries

```bash
npm install --save @mckit/core @mckit/loader primeicons @ngx-pwa/local-storage@22
npm install tailwindcss @tailwindcss/postcss postcss --force
```

Configure PostCSS Plugins: ".postcssrc.json"
```json
{
  "plugins": {
    "@tailwindcss/postcss": {}
  }
}
```

### 2. Add Styles

**File**: ./src/styles.scss

```scss
@use "tailwindcss";
@use "primeicons/primeicons.css";
@use "@mckit/core/theme.css";
@use "@mckit/core/tailwind.css";

@custom-variant dark (&:where(.dark, .dark *));

body, html {
    height: 100%;
    margin: 0;
    min-height: 100%;
}
```

### 3. Animations

Open the "app.config.ts" and add lines:

```ts
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';

export const appConfig: ApplicationConfig = {
  providers: [
    // Others providers
    // ....

    provideAnimationsAsync()
  ]
};
```

### 4. Theme

`theme.css` tiene las variables `--p-*` que dan los colores y las medidas a los componentes. Son las mismas que las del tema Aura, y no hace falta PrimeNG. `tailwind.css` suma esos colores como clases de Tailwind CSS: `bg-primary`, `bg-surface-0`, `text-muted-color`, etc. Las usan `@mckit/auth` y `@mckit/form`.

Para cambiar el tema, declará las variables en tus estilos, después de importarlo:

```css
:root {
  /* El color principal: de 50 a 950 */
  --p-primary-50: var(--p-blue-50);
  --p-primary-100: var(--p-blue-100);
  --p-primary-200: var(--p-blue-200);
  --p-primary-300: var(--p-blue-300);
  --p-primary-400: var(--p-blue-400);
  --p-primary-500: var(--p-blue-500);
  --p-primary-600: var(--p-blue-600);
  --p-primary-700: var(--p-blue-700);
  --p-primary-800: var(--p-blue-800);
  --p-primary-900: var(--p-blue-900);
  --p-primary-950: var(--p-blue-950);

  /* Un solo componente */
  --p-button-border-radius: 0;
}
```

El modo oscuro se activa con la clase `dark` en `<html>`. Para usar otra clase: `.my-app-dark { color-scheme: dark; }`. Para seguir al sistema: `:root { color-scheme: light dark; }`. El `@custom-variant dark` de arriba tiene que usar el mismo criterio.

Si tu aplicación sigue usando PrimeNG, no importes `theme.css`: los componentes toman el tema de PrimeNG.

## Components

### Autocomplete

Campo de texto para formularios de Angular que sugiere opciones mientras se escribe. La lista va en el `body`, como la del [select](#select).

#### - Import component

```ts
imports: [MCAutocompleteComponent, ReactiveFormsModule],
```

#### - HTML

```html
<label for="city">City</label>
<mc-autocomplete inputId="city" formControlName="city" [search]="searchCities" optionLabel="name" optionValue="id" />
```

```ts
searchCities = (query: string) => this.http.get<City[]>('/cities', { params: { query } });
```

El formulario recibe lo que se va escribiendo y, al elegir una opción, su valor. Vacío queda en `null`.

- `search`: función que recibe el texto y devuelve un `Observable` con las opciones. Se llama después de una pausa de 300 ms. Si se sigue escribiendo, la búsqueda anterior se cancela y su respuesta no se muestra. Los errores van al `ErrorHandler` de la aplicación.
- `showClear`: botón para vaciar el campo.
- `optionLabel`, `optionValue`, `placeholder`, `inputId`, `ariaLabel` y `disabled`: como en el select.

Si el valor llega desde afuera y no es la opción entera, el campo muestra ese valor: no conoce el texto de su opción.

Con el teclado: las flechas recorren la lista, Enter y Tab eligen, y Escape la cierra y deja el texto.

### Card

Tarjeta con fondo y sombra para cualquier contenido, con título y subtítulo opcionales.

#### - Import component

```ts
imports: [MCCardComponent],
```

#### - HTML

```html
<mc-card header="Title" subheader="Subtitle">
  <p>Content</p>
</mc-card>
```

- `header`: título.
- `subheader`: subtítulo, debajo del título.

### Color picker

Campo para elegir un color en un panel. Sirve con Reactive Forms y con `ngModel`.

#### - Import component

```ts
imports: [MCColorPickerComponent, ReactiveFormsModule],
```

#### - HTML

```html
<label for="theme">Theme color</label>
<mc-color-picker inputId="theme" formControlName="theme" />
```

El valor del formulario es un texto `#rrggbb`, en minúsculas. También lee `rrggbb` y `#rgb`, que no se cambian hasta que el usuario elige un color. Sin valor, el campo muestra el rojo y el formulario queda vacío.

- `inputId`, `ariaLabel` y `disabled`: como en el [select](#select).

Con el teclado: Enter, Espacio o la flecha abajo abren el panel. Ahí Tab pasa de un control al otro, las flechas cambian el color de a 1 (de a 10 con Shift, o con Re Pág y Av Pág), y Enter o Escape cierran.

### Confirm dialog

Ventana que le pregunta al usuario antes de hacer algo, por ejemplo borrar. Es como la de [Dialog](#dialog), con dos botones.

#### - Import component

```ts
imports: [MCConfirmDialogComponent],
```

#### - HTML

Una sola vez en la página, por ejemplo en el componente principal de la app:

```html
<mc-confirm-dialog />
```

#### - Ask

No hace falta agregar el servicio en `providers`.

```ts
confirmationService = inject(MCConfirmationService);

remove(user: User) {
  this.confirmationService.confirm({
    header: 'Delete user',
    message: 'Are you sure?',
    icon: 'pi pi-exclamation-triangle',
    accept: () => this.delete(user),
  });
}
```

- `message`: la pregunta. Puede tener HTML, que Angular limpia.
- `header`: título.
- `icon`: clases del ícono.
- `acceptLabel` y `rejectLabel`: textos de los botones. Por defecto, `Yes` y `No`.
- `accept`: lo que se hace si acepta.
- `reject`: lo que se hace si no acepta, o si cierra la ventana con la X o con Escape.

El foco empieza en el botón que acepta. Si un componente tiene su propio `<mc-confirm-dialog />` y la app también tiene uno, agregar `providers: [MCConfirmationService]` en ese componente: si no, la pregunta aparece en los dos.

### Date picker

Campo de fecha para formularios de Angular. La fecha se escribe o se elige en un calendario, que se abre con el foco y va en el `body`.

#### - Import component

```ts
imports: [MCDatePickerComponent, ReactiveFormsModule],
```

#### - HTML

```html
<label for="birthday">Birthday</label>
<mc-date-picker inputId="birthday" formControlName="birthday" dateFormat="dd/mm/yy" />
```

El valor del formulario es un texto con ese formato, como `05/03/2026`, o `null` si está vacío o si lo escrito no es una fecha. También acepta un `Date` como valor inicial. Un texto con otro formato se muestra como está y no se cambia hasta que el usuario elige o escribe.

- `dateFormat`: formato, con los códigos de PrimeNG. Por defecto, `mm/dd/yy`.
  - `d`, `dd`: día, sin y con cero adelante. `o`, `oo`: día del año. `D`, `DD`: nombre del día, corto y largo.
  - `m`, `mm`: mes. `M`, `MM`: nombre del mes, corto y largo.
  - `y`: año con 2 dígitos. `yy`: año con 4 dígitos.
  - `@`: milisegundos desde 1970. `'texto'`: un texto tal cual. `''`: una comilla.
- `locale`: idioma de los meses y los días, también en el texto. Por defecto, `en-US`.
- `firstDayOfWeek`: primer día de la semana, de 0 (domingo, por defecto) a 6.
- `placeholder`, `inputId`, `ariaLabel` y `disabled`: como en el [select](#select).

Con el teclado: la flecha abajo va del campo al calendario. Ahí las flechas recorren los días, Re Pág y Av Pág cambian de mes, Inicio y Fin van al primer y al último día, Enter elige y Escape cierra.

### Dialog

Ventana modal. El resto de la página queda detrás de un fondo oscuro, sin scroll, hasta que se cierra. El foco queda adentro y, al cerrarla, vuelve al elemento que la abrió.

#### - Import component

```ts
imports: [MCDialogComponent],
```

#### - HTML

```html
<button type="button" (click)="visible.set(true)">Open</button>

<mc-dialog header="Title" width="90vw" [(visible)]="visible">
  <p>Content</p>
</mc-dialog>
```

- `visible`: si está abierta.
- `header`: título. Si no tiene, usar `ariaLabel` para darle un nombre para los lectores de pantalla.
- `width`: cualquier ancho de CSS. Por defecto, el de su contenido.
- `position`: `center` (por defecto), `top`, `bottom`, `left`, `right`, `topleft`, `topright`, `bottomleft` o `bottomright`.
- `closable`: si se puede cerrar con la X y con Escape. Por defecto, `true`.
- `dismissableMask`: si también se cierra con un click afuera. Por defecto, `false`.
- `footer`: un `<ng-template>` que va debajo del contenido y no se mueve con su scroll, por ejemplo para los botones.
- `panelClass` y `panelStyle`: clases y estilos de la ventana, que está en el `body`.
- `panelRole`: `dialog` (por defecto) o `alertdialog`, si el usuario tiene que responder algo.
- `ariaDescribedby`: el `id` del elemento que la describe, para los lectores de pantalla.
- Al abrirla, el foco va al primer elemento del contenido, o al que tenga el atributo `data-autofocus`.
- `close()`: la cierra.

Las listas que el contenido abre en el `body`, como las de un select, se ven por encima. Por eso no es un `<dialog>` nativo: el navegador las dejaría detrás.

### Dialog service

Abre un componente en una ventana como la de [Dialog](#dialog), sin escribirla en el HTML. No hace falta agregarlo en `providers`.

#### - Open

```ts
dialogService = inject(MCDialogService);

edit(user: User) {
  this.dialogService.open(EditUserComponent, { header: 'Edit user', data: user, closable: true })
    .onClose.subscribe(saved => { if (saved) this.reload(); });
}
```

- `data`: lo que necesita el componente.
- `header`, `width`, `position` y `dismissableMask`: como en Dialog.
- `closable`: si el usuario la puede cerrar. Acá, por defecto, `false`.
- `style` y `styleClass`: estilos y clases de la ventana.
- `templates: { footer: FooterComponent }`: componente para el pie.

#### - The component inside

```ts
export class EditUserComponent {
  dialogRef = inject(MCDialogRef);
  user: User = inject(MCDialogConfig).data;

  save() {
    this.dialogRef.close(this.user);
  }
}
```

`open()` devuelve el mismo `MCDialogRef` que recibe el componente:

- `close(result)`: cierra la ventana.
- `onClose`: emite el resultado una vez, cuando empieza a cerrarse. Si la cierra el usuario, no hay resultado.
- `onChildComponentLoaded`: da el componente de adentro, antes de su `ngOnInit`.

`getInstance(dialogRef)?.data` también da los datos, mientras la ventana está abierta.

Para que el componente de adentro pueda inyectar lo que provee el que lo abre, agregar `providers: [MCDialogService]` en ese componente.

Para formularios que se guardan en un endpoint, extender `MCBaseHttpFormModal` o `MCBaseHttpModelFormModal`, que ya tienen `dialogService` y `dialogRef`.

### Dropdown menu

Lista de acciones que se abre al lado de un botón. Va debajo del botón o, si no hay lugar, arriba. Se cierra al elegir una acción, con Escape, con Tab, con un click afuera, al cambiar el tamaño de la ventana y cuando un scroll la separa del botón. No es el menú de navegación lateral, que es `mc-menu`.

#### - Import component

```ts
imports: [MCDropdownMenuComponent],
```

#### - HTML

```html
<button type="button" aria-haspopup="menu" [attr.aria-expanded]="menu.isOpen()" (click)="menu.toggle($event)">Options</button>

<mc-dropdown-menu #menu ariaLabel="Options" [items]="items" />
```

```ts
items: MCDropdownMenuItem[] = [
  { label: 'Edit', icon: 'pi pi-pencil', command: () => this.edit() },
  { label: 'History', icon: 'pi pi-history', routerLink: '/history' },
  { separator: true },
  { label: 'Delete', icon: 'pi pi-trash', disabled: true, command: () => this.delete() },
];
```

- `items`: las acciones. De cada una:
  - `label` e `icon`: su texto y las clases de su ícono.
  - `command`: recibe `{ originalEvent, item }` y se llama con el menú ya cerrado.
  - `routerLink`: una página de la aplicación, con las opciones de `RouterLink` de Angular (`queryParams`, `fragment`, `state`, etc.).
  - `url`: cualquier otra dirección. Se abre en otra pestaña, salvo que `target` diga otra cosa.
  - `visible: false` la saca y `disabled: true` la deshabilita.
  - `separator: true`: es una línea entre dos acciones.
  - `items`: las acciones de un grupo. Su `label` es entonces el título del grupo, que no se puede elegir.
- `ariaLabel`: nombre del menú para los lectores de pantalla.
- `anchor`: elemento al lado del que va, y que le da el ancho mínimo, si es más ancho que `12.5rem`. Por defecto, el botón que lo abre.
- `toggle(event)`: abre el menú al lado del elemento del evento, o lo cierra si ya está ahí.
- `hide()`: lo cierra.
- `isOpen()` y `menuId`: si está abierto y su `id`, para `aria-expanded` y `aria-controls` del botón.

Con el teclado: flechas, Inicio, Fin o las primeras letras para moverse, y Enter o espacio para elegir.

### Input Number

Un número con formato en un `<input>`, para formularios de Angular. El campo muestra `$1,234.50` mientras se escribe, y el valor del formulario es `1234.5`, o `null` si está vacío.

#### - Import directive

```ts
imports: [MCInputNumberDirective, ReactiveFormsModule],
```

#### - HTML

```html
<input type="text" mcInputNumber currency="USD" [maxFractionDigits]="9" formControlName="price" />
```

- `currency`: código de la moneda. Sin él, es un número sin símbolo.
- `locale`: idioma del formato. Por defecto, `en-US`.
- `maxFractionDigits`: cuántos decimales se pueden escribir. Por defecto, los de la moneda.

Las flechas de arriba y abajo suman o restan uno.

### Loaded Object

Componente para implementar facilmente que obtenga un item a traves de un endpoint, se puede asignar el nombre del parametro a tener en cuenta desde el path.

#### - Import component

```ts
imports: [MCLoadedObject],
```

#### - Init service

```ts
itemService = inject(ItemService);

onLoaded(item: any) {
  // Set in signal
  // ...
}
```

#### - HTML

```html
<mc-loaded-object [key]="'id'" [httpService]="itemService" (onLoaded)="onLoaded($event)">

  <h1>Title item</h1>

</mc-loaded-object>
```

### Message

Aviso fijo dentro de la página, por ejemplo el error de un formulario. Para los que se muestran por unos segundos, usar [Toast](#toast).

#### - Import component

```ts
imports: [MCMessageComponent],
```

#### - HTML

```html
<mc-message severity="error">Wrong email or password</mc-message>
```

- `severity`: `success`, `info` (por defecto), `warn`, `error`, `secondary` o `contrast`.

Los lectores de pantalla lo leen cuando aparece y, si es un error, sin esperar a terminar lo que están leyendo.

### Password

Campo de contraseña para formularios de Angular, con un botón que muestra u oculta lo escrito.

#### - Import component

```ts
imports: [MCPasswordComponent, ReactiveFormsModule],
```

#### - HTML

```html
<label for="password">Password</label>
<mc-password inputId="password" formControlName="password" autocomplete="current-password" />
```

- `inputId`: `id` del campo, para el `for` de su label.
- `name` y `placeholder`: los del campo.
- `autocomplete`: qué hacen los gestores de contraseñas. `current-password` para completarla en un login, `new-password` para sugerir una nueva.
- `feedback`: muestra qué tan segura es la contraseña mientras el campo tiene el foco.
- `promptLabel`, `weakLabel`, `mediumLabel` y `strongLabel`: textos de `feedback`. Por defecto están en inglés.
- `inputClass`: clases para el campo. Con un label adentro del campo (`p-iftalabel`, por ejemplo) necesita `mc-input-text-ifta` y, con un ícono al inicio, `mc-input-text-icon`: dejan lugar para el label o el ícono.

### Popover

Panel flotante que se abre al lado de un elemento, por ejemplo un botón. Va debajo del elemento o, si no hay lugar, arriba. Se cierra con Escape, con un click afuera, al cambiar el tamaño de la ventana y cuando un scroll lo separa del elemento.

#### - Import component

```ts
imports: [MCPopoverComponent],
```

#### - HTML

```html
<button type="button" (click)="popover.toggle($event)">Options</button>

<mc-popover #popover ariaLabel="Options">
  <p>Content</p>
  <button type="button" (click)="popover.hide()">Close</button>
</mc-popover>
```

- `ariaLabel`: nombre del panel para los lectores de pantalla.
- `toggle(event)`: abre el panel al lado del elemento del evento, o lo cierra si ya está ahí.
- `hide()`: lo cierra.

Las listas que el contenido abre en el `body`, como las de un select, son parte del panel: un click en ellas no lo cierra.

### Select

Campo para formularios de Angular que elige una opción de una lista. La lista va en el `body`, debajo del campo o, si no hay lugar, arriba.

#### - Import component

```ts
imports: [MCSelectComponent, ReactiveFormsModule],
```

#### - HTML

```html
<label for="country">Country</label>
<mc-select inputId="country" formControlName="country" [options]="countries" optionLabel="name" optionValue="code" />
```

También funciona con `[(ngModel)]`.

- `options`: las opciones. Pueden ser textos, números u objetos. Las que tienen `disabled: true` no se pueden elegir.
- `optionLabel`: propiedad con el texto de cada opción (`label` por defecto). Puede ser una ruta, como `user.name`.
- `optionValue`: propiedad que recibe el formulario. Sin ella recibe la opción entera o, si tampoco hay `optionLabel`, su `value`.
- `placeholder`: texto mientras no hay nada elegido.
- `inputId`: `id` del campo, para el `for` de su label. Si no tiene label, usar `ariaLabel` para darle un nombre para los lectores de pantalla.
- `disabled`: lo deshabilita. En formularios reactivos, usar `control.disable()`.
- `loading`: muestra que las opciones se están cargando, y la lista no se puede abrir.
- `filter`: agrega un campo para buscar en la lista, sin distinguir mayúsculas ni acentos.
- `(onChange)`: `{ value }`, cuando el usuario elige otra opción.
- `(onFilter)`: `{ filter }`, cuando el usuario escribe en el buscador. Sirve para traer las opciones del servidor.

Con el teclado: las flechas, Inicio y Fin recorren la lista, Enter, Espacio y Tab eligen, Escape la cierra, y al escribir va a la opción que empieza con ese texto.

### Multi select

Campo para formularios de Angular que elige varias opciones de una lista. Se ve y funciona como el [select](#select), pero la lista queda abierta mientras se elige.

#### - Import component

```ts
imports: [MCMultiSelectComponent, ReactiveFormsModule],
```

#### - HTML

```html
<label for="countries">Countries</label>
<mc-multi-select inputId="countries" formControlName="countries" [options]="countries" optionLabel="name" optionValue="code" [filter]="true" />
```

El formulario recibe un array con lo elegido, en el orden en que se eligió. Además de las opciones del select (`options`, `optionLabel`, `optionValue`, `placeholder`, `inputId`, `ariaLabel`, `disabled`, `loading`, `filter` y `(onFilter)`), tiene:

- `maxSelectedLabels`: si hay más elegidas que este número (3 por defecto), el campo muestra solo cuántas son. Con `null` las muestra siempre.
- `showToggleAll`: casilla para elegir todas las opciones de la lista o ninguna. Está por defecto; con `false` no se muestra. Si hay una búsqueda, solo cambia las que se ven.
- `showClear`: botón para vaciar el campo, que queda en `null`.
- `group`: las opciones son grupos, `{ label, items }`.
- `filterBy`: propiedades donde busca, separadas por comas, como `name,email`. Por defecto busca en el texto de la opción.
- `resetFilterOnHide`: olvida la búsqueda al cerrar la lista.
- `panelClass`: clases para la lista, que está en el `body`.
- `(onChange)`: `{ value, itemValue }`, con todo lo elegido y la opción que se acaba de tocar. Si cambian varias a la vez, no hay `itemValue`.
- `(onShow)`: cuando se abre la lista.

Con estas plantillas se cambia lo que muestra:

```html
<mc-multi-select formControlName="users" [options]="users" optionLabel="name" optionValue="id">
  <ng-template #selectedItems let-users>{{ users.length }} users</ng-template>
  <ng-template #option let-user><img [src]="user.photo" alt="" /> {{ user.name }}</ng-template>
  <ng-template #empty>No users</ng-template>
</mc-multi-select>
```

Los lectores de pantalla siempre dicen el texto de las opciones, no el contenido de las plantillas.

Con el teclado: las flechas, Inicio y Fin recorren la lista, Enter y Espacio agregan o quitan la opción, Shift con las flechas agrega varias, Ctrl + A las agrega todas, Tab pasa a la casilla y al buscador, y Escape cierra la lista.

### Tags

Campo para formularios de Angular donde se escribe una lista de textos.

#### - Import component

```ts
imports: [MCTagsComponent, ReactiveFormsModule],
```

#### - HTML

```html
<label for="keywords">Keywords</label>
<mc-tags inputId="keywords" formControlName="keywords" />
```

El formulario recibe un array con los textos. No se agregan repetidos.

- `placeholder`: texto mientras no hay ninguna etiqueta.
- `inputId`, `ariaLabel` y `disabled`: como en el [select](#select).

Con el teclado: Enter agrega lo escrito. Con el campo vacío, Backspace quita la última, y la flecha izquierda va a los botones de las etiquetas, donde Backspace, Supr, Enter o Espacio quitan la elegida.

### Toast

Muestra mensajes por unos segundos en la esquina superior derecha de la pantalla, por encima de todo, incluso de las ventanas modales. Con el mouse o el foco encima, los mensajes se despliegan y esperan.

#### - Import component

```ts
imports: [MCToastComponent],
```

#### - HTML

Una sola vez por página, o en el componente principal de la aplicación:

```html
<mc-toast />
```

#### - Show a message

```ts
toastService = inject(MCToastService);

onSaved() {
  this.toastService.add({ severity: 'success', summary: 'Saved', detail: 'The item was saved.' });
}
```

- `severity`: `success`, `info` (por defecto), `warn` o `error`.
- `life`: cuánto dura, en milisegundos. Por defecto, 3000.

El servicio es el mismo para toda la aplicación y no hace falta agregarlo en `providers`. Si un componente tiene su propio `<mc-toast />` y sus mensajes no tienen que verse en el de la aplicación, agregar `providers: [MCToastService]` en ese componente.

### Tooltip

Muestra un texto al lado de un elemento mientras el mouse, o un dedo, está encima.

#### - Import directive

```ts
imports: [MCTooltipDirective],
```

#### - HTML

```html
<button type="button" aria-label="Edit" mcTooltip="Edit" tooltipPosition="top">...</button>
```

- `tooltipPosition`: `right` (por defecto), `left`, `top` o `bottom`. Si no hay lugar, el texto va a otro lado.

Los lectores de pantalla no leen este texto: un botón que solo tiene un ícono necesita también su `aria-label`.
