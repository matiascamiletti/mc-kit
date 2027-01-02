# MC Odata Library

## Generar desde Schematics

ng g @mckit/schematics:add-table --name Person --component src/app/features/person/pages/PersonListPage

Donde --name es la clase/entidad/modelo
y --component es la ruta y nombre del componente

## Components

### MCOdataTableComponent

This abstract component provides a base for creating tables that interact with OData services. It includes functionalities for pagination, sorting, filtering, and searching.

Its errors are shown in the toast of `@mckit/core`: add `MCToastComponent` to the `imports` of your component and `<mc-toast />` to its template, unless the main component of your application already has one. `MCOdataSignalTableComponent` needs it too.

`onRemoveConfirm(id)` asks the user before deleting, in the confirm dialog of `@mckit/core`: add `MCConfirmDialogComponent` to the `imports` of your component and `<mc-confirm-dialog />` to its template, unless the main component of your application already has one. Without it, nobody is asked and nothing is deleted.

### MCOdataSignalTableComponent

Similar to `MCOdataTableComponent`, but uses Angular signals for state management.

### OdataMultiselectComponent

A multi-select component that interacts with OData services. It supports searching and selecting multiple items.

`(onChange)` gives a `MCMultiSelectChangeEvent` of `@mckit/core`: `{ value, itemValue }`, with the selected values and the whole item that was picked.

## Entities

### MCOdata

Represents the OData query parameters such as top, skip, orderBy, filters, and expands. It includes methods for setting pagination and converting the parameters to a query string.

`setPageByEvent(event)` takes the event of `<mc-table>` (`onPage`) or `<mc-paginator>` (`onPageChange`). `setPageByPrimeNg` does the same, but it is deprecated.

### MCFilterProcessor

Handles the conversion of table filters to OData filter strings. It supports various filter operations like equals, notEquals, startsWith, contains, and endsWith.

`setTableFilters(event)` and `addTableFilters(event)` take an `MCTableFilterEvent` of `@mckit/table`: `{ filters: { name: { value: 'Ana', matchMode: 'contains' } } }`. The filter event of PrimeNG works too.
