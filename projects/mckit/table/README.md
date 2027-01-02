# Table

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 19.1.0.

## Paginator

`<mc-table>` already has a paginator. It starts in the first page and remembers what the user chooses. Two optional inputs change that:

| Name         | Description                                                                                                                                    |
| :----------- | :--------------------------------------------------------------------------------------------------------------------------------------------- |
| `[first]`    | Index of the first record of the page, `0` by default. Use it when the table is created with the records of another page, or to change the page from your code. It does not emit `(onPage)`. |
| `[pageSize]` | Page size when the response has no `per_page`, `50` by default.                                                                                 |

To add the same paginator to any other content, such as a grid of cards, add `MCPaginator` to the `imports` of your component:

```html
<mc-paginator [rows]="20" [totalRecords]="total()" (onPageChange)="load($event)" />
```

| Name                   | Description                                                                                     |
| :--------------------- | :---------------------------------------------------------------------------------------------- |
| `[rows]`               | Page size. Required. Also `[(rows)]`.                                                           |
| `[totalRecords]`       | How many records there are in all the pages. Required.                                          |
| `[first]`              | Index of the first record of the page, `0` by default. Also `[(first)]`.                        |
| `[rowsPerPageOptions]` | Page sizes to choose from, `[5, 10, 20, 50]` by default.                                        |
| `(onPageChange)`       | The user asked for another page or page size. Gives an `MCTablePageEvent`: `{ first, rows }`.    |

It remembers what the user chooses, so `[first]` is only needed to change the page from your code.

It follows the theme of the application. To change its look, use the variables of the theme, for example `mc-paginator { --p-paginator-background: transparent; }`.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the library, run:

```bash
ng build table
```

This command will compile your project, and the build artifacts will be placed in the `dist/` directory.

### Publishing the Library

Once the project is built, you can publish your library by following these steps:

1. Navigate to the `dist` directory:
   ```bash
   cd dist/table
   ```

2. Run the `npm publish` command to publish your library to the npm registry:
   ```bash
   npm publish
   ```

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
