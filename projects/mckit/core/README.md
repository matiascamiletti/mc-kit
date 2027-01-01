# Core - MC Kit

Core de todo el paquete de librerias de MC Kit, incluye servicios, componentes y herramientas para facilitar el uso.

## Table of Contents

- [Installation](#installation)
  - [1. Install libraries](#1-install-libraries)
  - [2. Add Styles](#2-add-styles)
- [Components](#components)
  - [Card](#card)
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
npm install --save @mckit/core @mckit/loader primeng @primeuix/themes primeicons @ngx-pwa/local-storage@20
npm install tailwindcss @tailwindcss/postcss postcss --force
npm i tailwindcss-primeui --save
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

body, html {
    height: 100%;
    margin: 0;
    min-height: 100%;
}
```

### 3. Configure your template paths
Add the paths to all of your template files in your tailwind.config.js file.

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
    // ...
    plugins: [require('tailwindcss-primeui')]
};
```

### 4. Configure PrimeNg

Open the "app.config.ts" and add lines:

```ts

import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { providePrimeNG } from 'primeng/config';
import Aura from '@primeuix/themes/aura';

export const appConfig: ApplicationConfig = {
  providers: [
    // Others providers
    // ....

    provideAnimationsAsync(),
    providePrimeNG({
      theme: {
        preset: Aura,
        options: {
          prefix: 'p',
          darkModeSelector: '.my-app-dark',
          cssLayer: false
        }
      }
    })
  ]
};


```

## Components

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
