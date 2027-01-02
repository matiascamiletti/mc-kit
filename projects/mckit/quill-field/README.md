# @mckit/quill-field

A rich text field for the forms of MC Kit, made with [Quill](https://quilljs.com) 2. It does not use PrimeNG.

## Installation

```bash
npm install @mckit/quill-field quill
```

The styles of Quill (snow theme) come with the package, so there is nothing to import in your CSS. Quill is loaded only in the
browser, so the field also works with server-side rendering.

## In a form of MC Kit

```typescript
import { QuillField } from '@mckit/quill-field';

config.fields = [
  QuillField.init('content'),
  QuillField.init('notes', { height: 400 }),
];
```

`height` is the height of the text in pixels, without the toolbar: 250 by default.

## On its own

Add `MCQuillEditorComponent` to the `imports` of your component. It works with `formControl`, `formControlName` and `ngModel`:

```html
<mc-quill-editor formControlName="content" [height]="300" />
```

## Value

The form gets the text as HTML, or `null` when the editor is empty, so `Validators.required` works. What the form writes does not
change until the user edits it. The HTML comes from the user: sanitize it in your server, and before showing it out of Angular.

## Styles

The colors are the ones of the theme of the application, or the ones of Aura when there is none. To change them, use these variables:

| Variables | What they change |
| :-- | :-- |
| `--p-editor-toolbar-background`, `-border-color`, `-border-radius` | The toolbar |
| `--p-editor-toolbar-item-color`, `-hover-color`, `-active-color` | Its buttons and menus |
| `--p-editor-overlay-background`, `-border-color`, `-border-radius`, `-shadow`, `-padding` | The list of a menu |
| `--p-editor-overlay-option-color`, `-focus-color`, `-focus-background`, `-padding`, `-border-radius` | Its options |
| `--p-editor-content-background`, `-border-color`, `-border-radius`, `-color` | The text |

```css
mc-quill-field { --p-editor-toolbar-background: #f8fafc; }
```

## Development

```bash
npm run test-quill-field
ng build @mckit/quill-field
```
