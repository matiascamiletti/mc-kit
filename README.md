# 🛠️ MC Kit

> A modern, modular library suite designed to build premium, responsive, and feature-rich applications in **Angular 22** using **Tailwind CSS v4**.

MC Kit provides pre-configured layout wrappers, advanced form fields, OData bindings, authentication systems, chat components, multi-tenant helpers, and much more. It's structured as a monorepo containing individual libraries scoped under `@mckit/*`.

---

## 📣 Roadmap: Moving Away from PrimeNG (finished)

Starting with version 22, PrimeNG changed its license: it is no longer MIT and now requires a PrimeUI license key in every application that uses it.

Because of this change, MC Kit now has its own components and its own theme. **No `@mckit/*` library needs PrimeNG or `@primeuix/themes` any more**, and applications need no license key to use them. The icons are still the ones of PrimeIcons (`primeicons`), which is MIT.

### Moving your application to the theme of MC Kit

Before, PrimeNG added the variables of its theme (`--p-*`) to the page. Now they are in `@mckit/core`, with the same names and values as the Aura preset. Update all the `@mckit/*` libraries together, and then:

1. Import the theme in your styles. The second file has the Tailwind CSS classes that `tailwindcss-primeui` gave, like `bg-surface-0` or `text-muted-color`, which `@mckit/auth` and `@mckit/form` use:
   ```scss
   @use "tailwindcss";
   @use "primeicons/primeicons.css";
   @use "@mckit/core/theme.css";
   @use "@mckit/core/tailwind.css";
   ```
2. Remove `providePrimeNG({ ... })` and the import of your preset from `app.config.ts`, and `tailwindcss-primeui` from your styles and from `tailwind.config.js`.
3. Uninstall what is left: `npm uninstall primeng @primeuix/themes tailwindcss-primeui`.

- Only if your application has components of PrimeNG of its own: keep `primeng`, `@primeuix/themes`, `providePrimeNG` and your license key. MC Kit follows the theme of PrimeNG as before, so do not import `theme.css`. The notes below about the options of PrimeNG are for you.
- Only if `darkModeSelector` is not `.dark`: add your selector to your styles, for example `.my-app-dark { color-scheme: dark; }`. To follow the system, use `:root { color-scheme: light dark; }`.
- Only if you have your own preset: declare what it changes in your styles, after the theme. For example, for another main color: `:root { --p-primary-50: #eff6ff; /* ... */ --p-primary-950: #172554; }`. The variables of each component, like `--p-button-border-radius`, work too, and without them each component has its default value.
- Only if you use the animations of `tailwindcss-primeui` (like `animate-fadein`) or its variants (like `p-selected:`): they are not in `tailwind.css`. You can keep that plugin, which is MIT, next to the theme of MC Kit.

### What changed in each library

- **Done:** `@mckit/table` no longer uses PrimeNG. The table (`<mc-table>`, with its paginator, sorting and row selection), the actions column (`<mc-actions-column>`) and the show columns button (`<mc-show-columns-button>`) are now built in MC Kit and styled with Tailwind CSS. They keep the same API and look, and they follow the theme of the application, so no changes are needed when updating. Their styles come compiled in the package: there is nothing to add to your Tailwind configuration.
  - Only if your CSS changes the look of these components: the table keeps the `p-*` tags and class names, so what you have still works. The actions column and the show columns button are now plain HTML without those names, so CSS for `.p-button` or `.p-multiselect` no longer reaches them. For the two buttons of the actions column, use `.mc-button`, as explained below for the other buttons, or the variables of the theme. For example: `mc-actions-column { --p-button-outlined-success-color: #0ea5e9; }` or, for the show columns button and its list, `[data-mc-table] { --p-multiselect-border-radius: 0; --p-multiselect-overlay-border-radius: 0; }`.
  - Only if your preset customizes the `datatable`, `paginator`, `select`, `multiselect`, `checkbox`, `button` or `tooltip` components, or is not based on Aura: PrimeNG no longer adds those variables for this package, so declare the ones you need in your CSS. For example: `:root { --p-datatable-header-cell-background: #f8fafc; }`.
  - Only if you use the `cssLayer` option of PrimeNG: declare the order of your layers in your CSS too, because PrimeNG only adds it to pages that show one of its own components. For example: `@layer theme, base, primeng, components, utilities;`.
  - Only if you use other global options of PrimeNG, such as `translation`, `inputVariant` or `ripple`: they no longer reach this package. Its own texts, like `4 items selected` in the show columns button, are in English. To keep the look of `inputVariant: 'filled'`, add this to your CSS: `[data-mc-table] { --p-select-background: var(--p-form-field-filled-background); --p-multiselect-background: var(--p-form-field-filled-background); --p-checkbox-background: var(--p-form-field-filled-background); }`.
  - The actions column takes the tooltip from `@mckit/layout-core`, so your application needs that library too: npm installs it by itself, but with Yarn, or with the `--legacy-peer-deps` option of npm, you have to add it.
- **Done:** the tooltip is now the `mcTooltip` directive of `@mckit/core`, and any library or application can use it. Add `MCTooltipDirective` to the `imports` of your component and write `<button type="button" aria-label="Edit" mcTooltip="Edit">`. The text goes on the right of the element, or on the side you choose with `tooltipPosition` (`right`, `left`, `top` or `bottom`); when there is no room, it goes to another side. It follows the theme of the application. `@mckit/form` (in `IftaMultiSelectAvatarField`), `@mckit/layout-ai` (in the button of the sidebar) and the breadcrumb and the actions column use it instead of `pTooltip`. It looks the same and goes in the same place, so no changes are needed when updating, with a small improvement: screen readers now say what the button of the sidebar does and the names of all the selected users, also of those who do not fit.
  - `MCTooltipDirective` and `MCTooltipPosition` are also exported from `@mckit/layout-core`, so what already imports them from there still works. Update `@mckit/core` together with `@mckit/form`, `@mckit/layout-ai` and `@mckit/layout-core`.
  - Only if your CSS changes the look of these tooltips: CSS for `.p-tooltip` no longer reaches them. Use the variables of the theme instead, for example `:root { --p-tooltip-background: #0f172a; }`.
  - Only if your preset customizes the `tooltip` component, or is not based on Aura: declare the variables you need in your CSS, as explained above.
- **Done:** the `More options` button that `<mc-container-page>`, of `@mckit/layout-core`, and `<mc-odata-page>`, of `@mckit/odata`, show on small screens is now plain HTML. It works and looks the same. If you do not want it, add `[hasMoreOptions]="false"` to the page: there is no button, and small screens show everything from the start.
  - Only if your CSS changes the look of this button: as with the buttons of the actions column, CSS for `.p-button` no longer reaches it. Use `.mc-button`, as explained below for the other buttons, or the variables of the theme (`--p-button-link-color`, `--p-button-link-hover-color` and `--p-button-link-active-color` for its color).
  - Only if your preset customizes the `button` component, or is not based on Aura: declare the variables you need in your CSS, as explained above.
  - Only if you have your own HTML buttons with just the `p-button` class: add the `pButton` directive to them. PrimeNG only adds its button styles to pages that show one of its own buttons, and those of MC Kit that are now plain HTML no longer count.
- **Done:** the breadcrumb is now the `<mc-breadcrumb>` component of `@mckit/layout-core`, and the pages with a heading already use it: `<mc-page-heading>`, `<mc-container-page>`, `<mc-odata-page>` and `<mc-simple-page>`. It works and looks the same, and it takes the same items (a `MenuItem` of PrimeNG is valid), so no changes are needed when updating. To use it on its own, add `MCBreadcrumbComponent` to the `imports` of your component and write `<mc-breadcrumb [items]="items" />`.
  - Only if your CSS changes the look of the breadcrumb: CSS for `.p-breadcrumb` no longer reaches it. Use the variables of the theme instead, for example `mc-breadcrumb { --p-breadcrumb-padding: 0; --p-breadcrumb-background: transparent; }`. `<mc-simple-page>` still has its own padding: to change it there, add `!important` to that variable.
  - Only if your preset customizes the `breadcrumb` component, or is not based on Aura: declare the variables you need in your CSS, as explained above. For example, with Lara: `:root { --p-breadcrumb-padding: 1.125rem; }`.
  - Only if you use the `cssLayer` option of PrimeNG and change the links or the icons of the breadcrumb: it is not in that layer, so your CSS has to be stronger. For example, with Tailwind classes, `linkClass: 'text-red-500!'`.
  - Only if your levels have a `badge`, or tooltip options other than the text and the position: they have no effect.
- **Done:** the search field, `<mc-search-field>` of `@mckit/layout-core`, is now plain HTML styled with Tailwind CSS. `<mc-odata-page>` and `<mc-odata-grid-page>` use it. It works and looks the same, so no changes are needed when updating, with three small improvements: a click on its icon puts the cursor in the field; while it searches, the spinner takes the place of the icon, so the field no longer gets wider; and `<mc-spinner-full-screen>`, when it goes after the content of the page, also covers the icon.
  - Only if your CSS changes the look of the search field: CSS for `.p-inputtext`, `.p-iconfield` or `.p-inputicon` no longer reaches it. Use the variables of the theme instead, for example `mc-search-field { --p-inputtext-border-radius: 0; }`. CSS for `.mc-search-field-container input` still works, but with the `cssLayer` option of PrimeNG it may have to be stronger, because the field is not in that layer.
  - Only if your preset customizes the `inputtext` or `iconfield` components: declare the variables you need in your CSS, as explained above.
  - Only if you use `inputVariant: 'filled'`: to keep that background, add this to your CSS: `mc-search-field { --p-inputtext-background: var(--p-form-field-filled-background); }`.
  - Only if you have your own HTML fields with just the `p-inputtext` class: add the `pInputText` directive to them. PrimeNG only adds those styles to pages that show one of its own text fields, and the search field no longer counts.
- **Done:** `@mckit/loader` no longer uses PrimeNG. Its spinner is now the `<mc-spinner>` component, and MC Kit uses it everywhere: in `<mc-spinner-full-screen>`, in `<mc-loaded-object>` of `@mckit/core`, and in the Fuse and Axis layouts while a page loads. It works and looks the same, so no changes are needed when updating. To use it on its own, add `MCSpinnerComponent` to the `imports` of your component and write `<mc-spinner />`.
  - `@mckit/core`, `@mckit/layout-fuse` and `@mckit/layout-axis` now need `@mckit/loader` too: npm installs it by itself, but with Yarn, or with the `--legacy-peer-deps` option of npm, you have to add it.
  - Only if your CSS changes the look of these spinners: CSS for `.p-progressspinner` no longer reaches them. Use the `mc-spinner` tag instead, for example `mc-spinner { width: 50px; height: 50px; }`, and the variables of the theme for its colors (`--p-progressspinner-color-one` to `--p-progressspinner-color-four`).
  - Only if your preset customizes the `progressspinner` component, or is based on Lara: declare the variables you need in your CSS, as explained above. For example, with Lara: `:root { --p-progressspinner-color-one: light-dark(var(--p-pink-500), var(--p-pink-400)); --p-progressspinner-color-two: light-dark(var(--p-sky-500), var(--p-sky-400)); --p-progressspinner-color-three: light-dark(var(--p-emerald-500), var(--p-emerald-400)); --p-progressspinner-color-four: light-dark(var(--p-amber-500), var(--p-amber-400)); }`.
- **Done:** the avatar of `@mckit/core` (`MCAvatar`) is now plain HTML styled with Tailwind CSS, and `@mckit/auth` (in the user menu, `MCAvatarWithMenu`) and `@mckit/chat` (in the list and the header of the conversations) use it too. It works and looks the same, so no changes are needed when updating, with some small improvements: a long name no longer squeezes the avatar next to it, a photo that is not square is cropped instead of stretched, and a photo that does not load also shows the initials or the name. With server rendering, its styles now always arrive with the page.
  - New: it can show an image. For example: `new MCAvatar({ image: 'https://example.com/photo.jpg', label: 'JD', shape: 'circle' })`. The label is then the alternative text of the image. You can also use it in your templates: add `AvatarComponent` to the `imports` of your component and write `<mc-avatar [image]="user.photo" label="JD" shape="circle" />`, which shows the label when there is no image.
  - `@mckit/auth` and `@mckit/chat` need `@mckit/core` 22.1.0, and `@mckit/chat` did not need it before: npm installs it by itself, but with Yarn, or with the `--legacy-peer-deps` option of npm, you have to add or update it.
  - Only if your CSS changes the look of the avatar: CSS for `.p-avatar` no longer reaches it. Give it a class, such as `new MCAvatar({ label: 'MC', class: 'my-avatar' })`, and write `mc-avatar .my-avatar { border-radius: 4px; }`, or use the variables of the theme: `mc-avatar { --p-avatar-border-radius: 4px; --p-avatar-lg-width: 3rem; }`. CSS for the `.topbar-avatar` class of the user menu still works.
  - Only if your preset customizes the `avatar` component, or is based on Nora: declare the variables you need in your CSS, as explained above. For example, with Nora: `:root { --p-avatar-background: var(--p-content-hover-background); }`.
  - Only if you use the `cssLayer` option of PrimeNG and give classes to the avatar, or change `.topbar-avatar`: it is not in that layer, so your CSS has to be stronger. For example, `mc-avatar .topbar-avatar { width: 3rem; }` or, with Tailwind classes, `class: 'bg-red-500!'`.
  - Only if you have your own HTML with just the `p-avatar` class: use `<p-avatar>` there. PrimeNG only adds those styles to pages that show one of its own avatars, and those of MC Kit no longer count.
- **Done:** the buttons of `@mckit/auth` (`<mc-auth-basic>` and `<mc-auth-sakai>`), `@mckit/chat` (the one that starts a new chat in `<mc-history-conversation>` and the one that sends the message in `<mc-writing-conversation>`), `@mckit/filter` (`<mc-filter-button>` and its panel), `@mckit/form` (the footer of the form dialogs, `<mc-form-wizard>`, the `ArrayField`, `ArrayIftaTextField`, `IftaPasswordField` and `SubmitButtonField` fields, and the two buttons of each image of `GalleryField`), `@mckit/layout` (`MCIconToggleSidebarButton`), `@mckit/layout-ai` (the ones that open and close the sidebar, the one that minimizes the chat and the one that sends the message), `@mckit/layout-axis` and `@mckit/layout-fuse` (the one that closes the sidebar on phones) and `@mckit/odata` (`<mc-load-more-button-odata>` and the two of `<mc-odata-grid-page>` that choose between table and grid) are now plain HTML styled with Tailwind CSS. The `More options` button and the two buttons of the actions column, which already were plain HTML, now have these same styles. No library uses `p-button` or `p-badge` any more. They work and look the same, so no changes are needed when updating, with some small improvements: each link of `<mc-auth-basic>` takes one press of `Tab` instead of two; a form is sent only once when its button is clicked twice before the page turns it off (in the footer of the form dialogs, in `<mc-form-wizard>` and in `SubmitButtonField`); the button that generates a password shows `Generate password` under the mouse; and screen readers now say what the buttons with only an icon do (`Remove filter`, `Toggle menu`, `Back`, `Close menu`, `Table`, `Grid`, `Move up`, `Move down`, `Remove`, `Add row`, `Primary image`, `Set as primary image`, `Remove image`, `Generate password`, `Submit`, `New chat`, `Minimize chat`, `Expand chat` and `Send`).
  - Only if your CSS changes the look of these buttons: CSS for `p-button`, `.p-button` or `.p-badge` no longer reaches them. Use `.mc-button` and `.mc-button-badge` instead, for example `.my-login .mc-button { border-radius: 999px; }`, or the variables of the theme, for example `mc-auth-basic { --p-button-border-radius: 999px; }`. The other classes of a button have similar names: `.mc-button-round` is the one for `.p-button-rounded`, `.mc-button-text-primary` for `.p-button-text`, and `.mc-button-icon` for `.p-button-icon`. The panel of the filters is outside `<mc-filter-button>`, so use `.mc-filter-panel .mc-button` for its buttons, and the buttons of a form dialog are in `<mc-footer-modal-form>` or `<mc-footer-with-delete-modal-form>`. CSS for the `.button-forgot-password` class still works.
  - Only if your preset customizes the `button` or `badge` components, or is not based on Aura: add a hidden PrimeNG button to the main component of your application, and PrimeNG will declare all the variables of your preset: `<div hidden><p-button badge="1" /></div>`. If you only need a few, you can declare them in your CSS instead, as explained above. For example: `:root { --p-button-border-radius: 0; }`.
  - Only if your preset is based on Material: it changes the background of the button that has the focus of the keyboard, so add this to your CSS too: `button.mc-button:focus-visible { background: var(--mc-button-active-background, color-mix(in srgb, var(--p-primary-color), transparent 84%)); border-color: var(--mc-button-focus-border-color, var(--mc-button-active-border-color, var(--mc-button-border-color, transparent))); }`.
  - Only if you use the `cssLayer` option of PrimeNG: these buttons are not in that layer, so your CSS has to be stronger. For example, `.my-login button { border-radius: 0; }` instead of `button { border-radius: 0; }`.
  - Only if you use other global options of PrimeNG, such as `ripple`, `pt` or `unstyled`: they no longer reach these buttons.
  - Only if `MCIconToggleSidebarButton` is in the sidebar of `@mckit/layout-axis`: update both libraries, so it keeps the color of that sidebar.
  - Only if you have your own HTML buttons with just the `p-button` class: add the `pButton` directive to them, as explained above.
- **Done:** the toast, the message that is shown for a few seconds in a corner of the screen, is now the `<mc-toast>` component of `@mckit/core`, with its service, `MCToastService`. `@mckit/form` (`MCHttpFormModal`) and `@mckit/odata` (`<mc-odata-page>`, `<mc-odata-grid-page>`, `MCOdataTableComponent` and `MCOdataSignalTableComponent`) use them instead of `p-toast` and `MessageService`. It looks the same and lasts the same, with some small improvements: in a form dialog it goes in the corner of the screen, and not in the one of the dialog; it is always above the dialogs; it does not take the focus; and the focus of the keyboard stops its time, as the pointer does. Update `@mckit/core` together with `@mckit/form` and `@mckit/odata`.
  - **If you have components that extend `MCOdataTableComponent` or `MCOdataSignalTableComponent`, you have to change them:** they now send their errors to `MCToastService`, so a `<p-toast>` no longer shows them, and there is no error that tells you. In each one:
    1. In the template, change `<p-toast />` to `<mc-toast />`. If the `<p-toast />` is in the main component of your application, change it there.
    2. In the `imports` of the component that has it, change `ToastModule` to `MCToastComponent`, of `@mckit/core`.
    3. Remove `MessageService` from its `providers`, unless you use it for something else. `MCToastService` does not need a provider.
  - Only if you use the `messageService` of these components or of `MCHttpFormModal`, `MCOdataPage` or `MCOdataGridPage`: it is now an `MCToastService`. `this.messageService.add({ severity, summary, detail, life })` still works, with the severities `success`, `info`, `warn` and `error`. It does not have `addAll` or `clear`, nor the other options of a message, such as `sticky`, `key` or `icon`.
  - Only if your tests provide a `MessageService` for these components: provide `MCToastService` instead, or nothing.
  - To use it on your own, add `MCToastComponent` to the `imports` of your component, write `<mc-toast />` once in the page, and call `inject(MCToastService).add({ severity: 'success', summary: 'Saved' })` from anywhere. You can still use `p-toast` and `MessageService` for your own messages, but the two kinds do not know about each other, so they can be one over the other.
  - Only if your CSS changes the look of these toasts: CSS for `.p-toast` no longer reaches them. Use the variables of the theme instead, for example `mc-toast { --p-toast-width: 25rem; --p-toast-error-background: #fee2e2; }`.
  - Only if your preset customizes the `toast` component, or is not based on Aura: declare the variables you need in your CSS, as explained above.
- **Done:** the panel of each row of the `ArrayField` field, of `@mckit/form`, is now plain HTML styled with Tailwind CSS. It works and looks the same, so no changes are needed when updating.
  - Only if your CSS changes the look of this panel: CSS for `p-panel` or `.p-panel` no longer reaches it. Use `.mc-panel`, `.mc-panel-header`, `.mc-panel-title` and `.mc-panel-content` instead, or the variables of the theme, for example `mc-array-field { --p-panel-border-radius: 0; --p-panel-header-padding: 0.5rem 1rem; }`.
  - Only if your preset customizes the `panel` component, or is not based on Aura: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: this panel is not in that layer, so your CSS has to be stronger.
- **Done:** the steps of `<mc-form-wizard>`, of `@mckit/form`, are now plain HTML. They look the same and go from one step to another in the same way, with three fixes: `submit` now has the values of all the steps, when before it only had the ones of the first step; the form is also shown when the page is rendered on the server; and screen readers say which step is the current one.
  - Only if your application worked around the values that were missing in `submit`: you can remove that code. If two steps have a field with the same key, `submit` has the value of the first of them, as before.
  - Only if you use the `wizardStepper` of `MCFormWizard`: it no longer exists. Use the `activeStep` signal instead, which also starts at 1: `wizard.activeStep.set(2)` instead of `wizard.wizardStepper()?.updateValue(2)`, and `wizard.activeStep()` to read it.
  - Only if your CSS changes the look of the steps: CSS for `p-stepper`, `.p-stepper`, `.p-step-*` or `.p-steppanel` no longer reaches them. Use `.mc-step-list`, `.mc-step`, `.mc-step-active`, `.mc-step-header`, `.mc-step-number`, `.mc-step-title`, `.mc-step-separator` and `.mc-step-panels` instead, or the variables of the theme, for example `mc-form-wizard { --p-stepper-step-number-size: 3rem; }`.
  - Only if your preset customizes the `stepper` component, or is not based on Aura: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: these steps are not in that layer, so your CSS has to be stronger.
- **Done:** the top bar of `<mc-basic-layout>`, of `@mckit/layout`, is now plain HTML. It works and looks the same, so no changes are needed when updating.
  - Only if your CSS changes the look of this bar: CSS for `p-toolbar` or `.p-toolbar` no longer reaches it. Use `.mc-topbar` instead, or the variables of the theme, for example `mc-basic-layout { --p-toolbar-gap: 1rem; }`. The sections keep their classes: `.p-toolbar-group-start`, `.p-toolbar-group-center` and `.p-toolbar-group-end`.
  - Only if your preset customizes the `toolbar` component: declare the variables you need in your CSS, as explained above.
- **Done:** the panel that `<mc-filter-button>`, of `@mckit/filter`, opens next to the button is now the `<mc-popover>` component of `@mckit/core`, and any application can use it. It works and looks the same, so no changes are needed when updating, with two small improvements: when it goes above the button it no longer covers it, and when it closes, the focus of the keyboard goes back to the button.
  - `@mckit/filter` now needs `@mckit/core`: if your application does not have it, add it, and update both together.
  - Only if you use the `overlayPanel` of `MCFilterPanelComponent`: it is now an `MCPopoverComponent`, which has `toggle(event)` and `hide()`, but not the other options of `p-popover`.
  - Only if your CSS changes the look of this panel: CSS for `.p-popover` no longer reaches it. Use `.mc-popover` and `.mc-popover-arrow` instead, or the variables of the theme, for example `:root { --p-popover-border-radius: 0; }`.
  - Only if your preset customizes the `popover` component, or is not based on Aura: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: this panel is not in that layer, so your CSS has to be stronger.
- **Done:** the divider of the `DividerField` field, of `@mckit/form`, and the line of the quick and advanced filters panels, of `@mckit/filter`, are now plain HTML. They look the same, so no changes are needed when updating.
  - Only if your CSS changes the look of these dividers: CSS for `p-divider` or `.p-divider` no longer reaches them. Use `.mc-divider` and `.mc-divider-content` instead, or the variables of the theme, for example `mc-divider-field { --p-divider-horizontal-margin: 2rem 0; }`.
  - Only if your preset customizes the `divider` component, or is not based on Aura: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: these dividers are not in that layer, so your CSS has to be stronger.
- **Done:** the list of options of each quick filter, in the panel of `<mc-filter-button>`, of `@mckit/filter`, is now plain HTML with the scroll of the browser. It works and looks the same, so no changes are needed when updating, with two small improvements: the list no longer jumps back before you reach its last options, and it shows when it has the focus of the keyboard.
  - Only if your CSS changes the look of these lists: CSS for `p-scroller` or `.p-virtualscroller` no longer reaches them. Use `.mc-quick-filter-options` instead, for example `.mc-quick-filter-options { height: 300px !important; }`.
  - Only if a quick filter has thousands of options: all of them are now in the page, and not only the ones you see. For those, `MCFilter.autocomplete`, of the advanced filters, is a better choice.
- **Done:** the image of the chat messages, of `@mckit/chat`, and the one of `<mc-tenant-menu>`, of `@mckit/tenant`, are now plain HTML. The image of the chat still opens in large, with the same buttons to rotate and zoom, and it works and looks the same, so no changes are needed when updating.
  - The tenant menu now shows the image of the current tenant (`image_url`). Before, it always showed the same sample image.
  - Only if your CSS changes the look of these images: CSS for `p-image` or `.p-image-*` no longer reaches them. In the chat, use `.mc-image`, `.mc-image-mask`, `.mc-image-preview` and `.mc-image-toolbar` instead, or the variables of the theme, for example `mc-message-image { --p-image-toolbar-border-radius: 0; }`. In the tenant menu, use `.tenant-image`.
  - Only if your preset customizes the `image` component: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: these images are not in that layer, so your CSS has to be stronger.
  - Only if you use the `translation` option of PrimeNG: it no longer reaches the names that screen readers say for the buttons of the image, which are in English.
- **Done:** the card is now the `<mc-card>` component of `@mckit/core`, and any application can use it. `@mckit/auth` (`<mc-auth-basic>`) and `@mckit/layout` (`<mc-simple-page>` and `<mc-mini-resume-card>`) use it instead of `p-card`. It works and looks the same, so no changes are needed when updating. Update `@mckit/core` together with `@mckit/auth` and `@mckit/layout`.
  - To use it on your own, add `MCCardComponent` to the `imports` of your component and write `<mc-card header="Title" subheader="Subtitle">Content</mc-card>`. The title and the subtitle are optional. It does not have the templates of `p-card`, such as `#header` or `#footer`: write that content inside the card.
  - Only if your CSS changes the look of these cards: CSS for `p-card` or `.p-card` no longer reaches them. Use `.mc-card`, `.mc-card-body`, `.mc-card-title`, `.mc-card-subtitle` and `.mc-card-content` instead, for example `.my-login .mc-card { border-radius: 0; }`, or the variables of the theme, for example `mc-simple-page { --p-card-body-padding: 2rem; }`. `<mc-auth-basic>` still has its own padding: to change it there, write `.my-login .mc-card { --p-card-body-padding: 20px; }`.
  - Only if your preset customizes the `card` component, or is not based on Aura: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: these cards are not in that layer, so your CSS has to be stronger.
- **Done:** the box with a title of the `FieldsetField` field, of `@mckit/form`, is now a native `<fieldset>`. It works and looks the same, so no changes are needed when updating.
  - Only if you give it `classes`: they are still on the element around the box, which is now a block, so classes for its margin or its width, like `mb-4` or `w-1/2`, now work. Before, they did nothing.
  - Only if your CSS changes the look of this box: CSS for `p-fieldset` or `.p-fieldset` no longer reaches it. Use `.mc-fieldset`, `.mc-fieldset-legend`, `.mc-fieldset-title` and `.mc-fieldset-form` instead, or the variables of the theme, for example `mc-fieldset-field { --p-fieldset-border-radius: 0; }`.
  - Only if your preset customizes the `fieldset` component, or is not based on Aura: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: this box is not in that layer, so your CSS has to be stronger.
- **Done:** the message that stays in the page is now the `<mc-message>` component of `@mckit/core`, and any application can use it. The logins of `@mckit/auth` (`<mc-auth-basic>`, `<mc-auth-sakai>` and `<mc-auth-sakai-social>`) use it for their errors and notices instead of `p-message`. It works and looks the same, so no changes are needed when updating. Update `@mckit/core` together with `@mckit/auth`.
  - To use it on your own, add `MCMessageComponent` to the `imports` of your component and write `<mc-message severity="error">Text</mc-message>`. The severity can be `success`, `info` (the default one), `warn`, `error`, `secondary` or `contrast`. It does not have the other options of `p-message`, such as `closable`, `icon`, `life`, `size` or `variant`.
  - Only if your CSS changes the look of these messages: CSS for `p-message` or `.p-message` no longer reaches them. Use `.mc-message`, `.mc-message-error` (or the one of another severity) and `.mc-message-text` instead, for example `.my-login .mc-message { border-radius: 0; }`, or the variables of the theme, for example `:root { --p-message-error-background: #fee2e2; }`.
  - Only if your preset customizes the `message` component, or is not based on Aura: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: these messages are not in that layer, so your CSS has to be stronger.
- **Done:** the text fields of `@mckit/form` (`IftaTextField`, `IftaTextConditionalField` and `ArrayIftaTextField`), `@mckit/auth` (the email of `<mc-auth-basic>` and `<mc-auth-sakai>`), `@mckit/chat` (the message of `<mc-writing-conversation>`), `@mckit/filter` (the value of the advanced filters) and `@mckit/layout-ai` (the message of the chat) are now plain HTML, without the `pInputText` directive. They work and look the same, so no changes are needed when updating.
  - Only if your CSS changes the look of these fields: CSS for `.p-inputtext` no longer reaches them. Use `.mc-input-text` instead, or the variables of the theme, for example `mc-auth-basic { --p-inputtext-border-radius: 0; }`.
  - Only if your preset customizes the `inputtext` component: declare the variables you need in your CSS, as explained above.
  - Only if you use `inputVariant: 'filled'`: to keep that background, add this to your CSS: `.mc-input-text { --p-inputtext-background: var(--p-form-field-filled-background); }`.
  - Only if you use the `cssLayer` option of PrimeNG: these fields are not in that layer, so your CSS has to be stronger.
  - Only if you have your own HTML fields with just the `p-inputtext` class: add the `pInputText` directive to them, as explained above.
- **Done:** the dialog is now the `<mc-dialog>` component of `@mckit/core`, and any application can use it. On phones, `<mc-filter-button>`, of `@mckit/filter`, shows its filters in it instead of in `p-dialog`. It works and looks the same, so no changes are needed when updating, with two small improvements: when it closes, the focus of the keyboard goes back to the button, and screen readers now say its name, `Filters`. Update `@mckit/core` together with `@mckit/filter` and `@mckit/form`.
  - To use it on your own, add `MCDialogComponent` to the `imports` of your component and write `<mc-dialog header="Title" [(visible)]="visible">Content</mc-dialog>`. It does not have the other options of `p-dialog`, such as dragging it, resizing it or its templates.
  - Only if you use the `dialog` of `MCFilterPanelComponent`: it is now an `MCDialogComponent`, which has `visible` and `close()`, but not the other options of `p-dialog`.
  - Only if you use the type of the `position` of `MCConfigModalForm`: it is now `MCDialogPosition`, of `@mckit/core`, with the same values as `DialogPosition` of PrimeNG.
  - Only if your CSS changes the look of the dialog of the filters: CSS for `.p-dialog` no longer reaches it. Use `.mc-dialog`, `.mc-dialog-mask`, `.mc-dialog-header`, `.mc-dialog-title`, `.mc-dialog-close` and `.mc-dialog-content` instead, or the variables of the theme, for example `:root { --p-dialog-border-radius: 0; }`.
  - Only if your page has something with a `z-index` between 1000 and 1100: the dialog is now at 1000, and no longer at 1101, so that can be over it.
  - Only if your preset customizes the `dialog` component, or is not based on Aura: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: this dialog is not in that layer, so your CSS has to be stronger.
- **Done:** the password field is now the `<mc-password>` component of `@mckit/core`, and any application can use it. `@mckit/auth` (`<mc-auth-basic>` and `<mc-auth-sakai>`) and `@mckit/form` (`IftaPasswordField`) use it instead of `p-password`. It works and looks the same, so no changes are needed when updating. Update `@mckit/core` together with `@mckit/auth` and `@mckit/form`.
  - The eye that shows the password is now a button: it can be reached with the keyboard, and screen readers say what it does. The logins also tell password managers that they ask for the current password.
  - To use it on your own, add `MCPasswordComponent` to the `imports` of your component and write `<mc-password formControlName="password" />`. Add `feedback` to show how strong the password is, which `p-password` did by default. It does not have the other options of `p-password`, such as `showClear`, `mediumRegex` or `strongRegex`, nor its templates.
  - `IftaPasswordField.init('password', 'Password', { extra: { feedback: true } })` now shows how strong the password is. Before, `init` ignored that option.
  - Only if you use the `translation` option of PrimeNG: it no longer reaches this field. In `IftaPasswordField`, give the texts in `extra`, next to `feedback`: `promptLabel`, `weakLabel`, `mediumLabel` and `strongLabel`. The name that screen readers say for the button is in English.
  - Only if your CSS changes the look of this field: CSS for `p-password`, `.p-password` or `.p-inputtext` no longer reaches it. Use `.mc-password`, `.mc-password-input`, `.mc-password-toggle` and `.mc-password-panel` instead, or the variables of the theme, for example `mc-auth-basic { --p-inputtext-border-radius: 0; }`. In `<mc-auth-sakai>`, the id `password1` is now on the field itself, so its label works.
  - Only if your preset customizes the `password` or `inputtext` components, or is not based on Aura: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: this field is not in that layer, so your CSS has to be stronger.
- **Done:** the icons of the email and the password of `<mc-auth-basic>`, of `@mckit/auth`, are now plain HTML. They look the same, so no changes are needed when updating, with a small improvement: a click on an icon puts the cursor in its field.
  - Only if your CSS changes the look of these icons: CSS for `p-iconfield`, `.p-iconfield`, `p-inputicon` or `.p-inputicon` no longer reaches them. Use `.mc-icon-field` and `.mc-icon-field-icon` instead, or the variables of the theme, for example `mc-auth-basic { --p-iconfield-icon-color: #0ea5e9; }`.
  - Only if your preset customizes the `iconfield` component: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: these icons are not in that layer, so your CSS has to be stronger.
- **Done:** the blocks before and after the number of the `IftaCurrencyField` field, of `@mckit/form`, are now plain HTML. The field looks the same, so no changes are needed when updating.
  - `IftaCurrencyField.init('price', 'Price', { prepended: '$', appended: 'USD' })` now shows those blocks. Before, `init` ignored both options: if you give them and do not want the blocks, remove them.
  - Only if your CSS changes the look of this field: CSS for `p-inputgroup`, `.p-inputgroup`, `p-inputgroup-addon` or `.p-inputgroupaddon` no longer reaches it. Use `.mc-input-group` and `.mc-input-group-addon` instead, or the variables of the theme, for example `mc-ifta-currency-field { --p-inputgroup-addon-background: #f1f5f9; }`.
  - Only if your preset customizes the `inputgroup` component: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: these blocks are not in that layer, so your CSS has to be stronger.
- **Done:** the text areas of `@mckit/form` (`IftaTextareaField` and the alternative text of each image of `GalleryField`) are now plain HTML, without the `pTextarea` directive. They work and look the same, so no changes are needed when updating.
  - Only if your CSS changes the look of these fields: CSS for `.p-textarea` no longer reaches them. Use `.mc-textarea` instead, or the variables of the theme, for example `mc-ifta-textarea-field { --p-textarea-border-radius: 0; }`. These fields have the `.mc-input-text` class too, so your CSS for it also reaches them, except the variables `--p-inputtext-*`: here they are `--p-textarea-*`.
  - Only if your preset customizes the `textarea` component: declare the variables you need in your CSS, as explained above.
  - Only if you use `inputVariant: 'filled'`: to keep that background, add this to your CSS: `.mc-textarea { --p-textarea-background: var(--p-form-field-filled-background); }`.
  - Only if you use the `cssLayer` option of PrimeNG: these fields are not in that layer, so your CSS has to be stronger.
  - Only if you have your own HTML fields with just the `p-textarea` class: add the `pTextarea` directive to them. PrimeNG only adds those styles to pages that show one of its own text areas, and those of MC Kit no longer count.
- **Done:** the label inside of the 13 `Ifta` fields of `@mckit/form` is now plain HTML, without `p-iftalabel`. It works and looks the same, with the fields of MC Kit and with the ones that are still of PrimeNG, so no changes are needed when updating. Update `@mckit/monaco-field` together with `@mckit/form`: the label of its field used the variables that `p-iftalabel` added to the page, and now it has its own values.
  - In `IftaCurrencyField` and `IftaDateField` the label now also names the field for screen readers: the key of the field is the `id` of the `<input>`, and no longer the one of the element around it. Only if your CSS or your tests use that `id`, like `#price input`: change it to `#price`.
  - In `IftaPasswordField` the label now gets the color of the error too, like in the other fields.
  - Only if your CSS changes the look of these fields: CSS for `p-iftalabel` or `.p-iftalabel` no longer reaches them. Use `.mc-ifta-label` instead, for example `.my-form .mc-ifta-label > label { font-weight: 700; }`, or the variables of the theme, for example `mc-ifta-text-field { --p-iftalabel-color: #0ea5e9; }`.
  - Only if your preset customizes the `iftalabel` component: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: these labels are not in that layer, so your CSS has to be stronger.
  - Only if you have your own HTML with just the `p-iftalabel` class, or CSS that uses the variables `--p-iftalabel-*`: use the `<p-iftalabel>` component, or give the variables a value. PrimeNG only adds those styles to pages that show one of its own labels, and those of MC Kit no longer count.
- **Done:** the number of the `IftaCurrencyField` field, of `@mckit/form`, is now the `mcInputNumber` directive of `@mckit/core`, and any application can use it. The field has the same format and look, and the form still gets a number or `null`, so no changes are needed when updating. Update `@mckit/core` together with `@mckit/form`.
  - To use it on your own, add `MCInputNumberDirective` to the `imports` of your component and write `<input type="text" mcInputNumber currency="USD" formControlName="price" />`. It also has `locale` (`en-US` by default) and `maxFractionDigits`. It does not have the other options of `p-inputnumber`, such as its buttons, `min`, `max`, `prefix` or `suffix`.
  - Some details are better: with just a minus sign the form gets `null`, and no longer the text `-`; it can start with the point (`.5`); cutting a part of the number changes its value at once; and the `Delete` key works before the symbol of the currency.
  - Only if your CSS or your tests use this field: `p-inputnumber`, `.p-inputnumber` and `.p-inputtext` are no longer there. Use `.mc-input-text` instead, or the variables of the theme, for example `mc-ifta-currency-field { --p-inputtext-background: #f8fafc; }`.
  - Only if your preset customizes the `inputtext` component: declare the variables you need in your CSS, as explained above.
  - Only if you use `inputVariant: 'filled'`: to keep that background, add this to your CSS: `mc-ifta-currency-field { --p-inputtext-background: var(--p-form-field-filled-background); }`.
  - Only if you use the `cssLayer` option of PrimeNG: this field is not in that layer, so your CSS has to be stronger.
- **Done:** the checkbox of the `CheckboxField` field, of `@mckit/form`, is now a native `<input type="checkbox">`, without `p-checkbox`. It works and looks the same, so no changes are needed when updating. `<mc-auth-sakai>` and `MCAuthSakaiSocialComponent`, of `@mckit/auth`, no longer load the one of PrimeNG, which they did not show.
  - Only if the value of the field is not a boolean: the checkbox now follows the rule of Angular, so any value that JavaScript takes as true, such as `1` or the text `'false'`, shows it checked. Before, only `true` did. When the user changes it, the form still gets `true` or `false`.
  - Only if your CSS or your tests use this field: `p-checkbox`, `.p-checkbox` and `.p-checkbox-box` are no longer there. Use `.mc-checkbox` in your tests, and the variables of the theme in your CSS, for example `lib-checkbox-field { --p-checkbox-border-radius: 0; }`.
  - Only if your preset customizes the `checkbox` component: declare the variables you need in your CSS, as explained above.
  - Only if you use `inputVariant: 'filled'`: to keep that background, add this to your CSS: `lib-checkbox-field { --p-checkbox-background: var(--p-form-field-filled-background); }`.
  - Only if you use the `cssLayer` option of PrimeNG: this checkbox is not in that layer, so your CSS has to be stronger.
  - Only if you have your own HTML with just the `p-checkbox` classes: use the `<p-checkbox>` component. PrimeNG only adds those styles to pages that show one of its own checkboxes, and the one of MC Kit no longer counts.
- **Done:** the select is now the `<mc-select>` component of `@mckit/core`, and any application can use it. `IftaSelectField`, `IftaSelectObsField` and `IftaSubSelectField`, of `@mckit/form`, and the advanced filters of `@mckit/filter` use it, without `p-select`. They work and look the same, so no changes are needed when updating. Update `@mckit/core`, `@mckit/form`, `@mckit/filter` and `@mckit/monaco-field` together: the box of the Monaco field used the variables that `p-select` added to the page, and now it has its own values.
  - To use it on your own, see the [README of `@mckit/core`](./projects/mckit/core/README.md#select). It has the options that MC Kit uses, and not the others of `p-select`, such as `editable`, `showClear`, `group`, templates or `virtualScroll`.
  - Some details are better: the label of the field, or a name in the filters, now names it for screen readers; a field with an error gets its color, like the text fields; and the Tab key in the search field goes on to the next field, choosing the active option if there is one, as it already did without the search field.
  - Only if your code extends `IftaSelectObsFieldComponent` or `IftaSubSelectFieldComponent`: `onChange` and `onFilter` now get a `MCSelectChangeEvent` (`{ value }`) and a `MCSelectFilterEvent` (`{ filter }`), of `@mckit/core`, without `originalEvent`.
  - Only if your CSS or your tests use these fields: `p-select` and the `.p-select*` classes are no longer there. In your tests use `.mc-select`, and `.mc-select-option` for the options, which are in the `body`. In your CSS use the variables of the theme, for example `mc-ifta-select-field { --p-select-background: #f8fafc; }`; the ones of the list, such as `--p-select-option-padding`, go in `:root`.
  - Only if your preset customizes the `select` component: declare the variables you need in your CSS, as explained above.
  - Only if you use other global options of PrimeNG: `inputVariant`, `ripple` and `translation` no longer reach these fields. Their own texts, like `No results found`, are in English. To keep the background of `inputVariant: 'filled'`, add this to your CSS: `.mc-select { --p-select-background: var(--p-form-field-filled-background); }`.
  - Only if you use the `cssLayer` option of PrimeNG: these fields are not in that layer, so your CSS has to be stronger.
  - Only if you have your own HTML with just the `p-select` classes, or CSS that uses the variables `--p-select-*`: use the `<p-select>` component, or give the variables a value. PrimeNG only adds those styles to pages that show one of its own selects, and those of MC Kit no longer count.
- **Done:** the multiple select is now the `<mc-multi-select>` component of `@mckit/core`, and any application can use it. `IftaMultiSelectField`, `IftaMultiSelectObsField` and `IftaMultiSelectAvatarField`, of `@mckit/form`, the advanced filters of `@mckit/filter` and `<mc-odata-multiselect>`, of `@mckit/odata`, use it, without `p-multiselect`. They work and look the same, so most applications need no changes when updating. Update `@mckit/core`, `@mckit/form`, `@mckit/filter` and `@mckit/odata` together.
  - To use it on your own, see the [README of `@mckit/core`](./projects/mckit/core/README.md#multi-select). It has the options that MC Kit uses, and not the others of `p-multiselect`, such as `display="chip"`, `selectionLimit` or `virtualScroll`.
  - Some details are better: after a click in an option the keyboard still works; "select all" with a search does not lose what the search hides; a field with an error gets its color; and screen readers say what is selected.
  - Only if your code uses `(onChange)` of `<mc-odata-multiselect>`: it now gets a `MCMultiSelectChangeEvent` (`{ value, itemValue }`), of `@mckit/core`. `value` and `itemValue` are the same as before, but `originalEvent` is no longer there. If your method has the type `MultiSelectChangeEvent` of PrimeNG, change it. The list of this component now goes in the `body`.
  - Only if your code extends `MCOdataTableComponent` or `MCOdataSignalTableComponent` and uses `columnsChange`: its event is now the `MCColumnsChangeEvent` of `@mckit/table`, the one that the show columns button gives.
  - Only if your code extends `IftaMultiSelectAvatarFieldComponent`: `selectedId` and `multiSelectPt` are no longer there.
  - Only if your CSS or your tests use these fields: `p-multiselect` and the `.p-multiselect*` classes are no longer there. In your tests use `.mc-multi-select`, and `.mc-select-option` for the options, which are in the `body`. In your CSS use the variables of the theme, for example `mc-ifta-multi-select-field { --p-multiselect-background: #f8fafc; }`; the ones of the list, such as `--p-multiselect-option-padding`, go in `:root`.
  - Only if your application has its own `p-multiselect`: the advanced filters no longer change its label and its options.
  - Only if your preset customizes the `multiselect` component: declare the variables you need in your CSS, as explained above.
  - Only if you use other global options of PrimeNG: `inputVariant`, `ripple` and `translation` no longer reach these fields. Their own texts, like `4 items selected`, are in English. To keep the background of `inputVariant: 'filled'`, add this to your CSS: `.mc-multi-select { --p-multiselect-background: var(--p-form-field-filled-background); }`.
  - Only if you use the `cssLayer` option of PrimeNG: these fields are not in that layer, so your CSS has to be stronger.
  - Only if you have your own HTML with just the `p-multiselect` classes, or CSS that uses the variables `--p-multiselect-*`: use the `<p-multiselect>` component, or give the variables a value. PrimeNG only adds those styles to pages that show one of its own.
- **Done:** the field with suggestions and the field of tags are now the `<mc-autocomplete>` and `<mc-tags>` components of `@mckit/core`, and any application can use them. The `MCFilter.autocomplete` filters of `@mckit/filter` use the first one, and `TagsField`, of `@mckit/form`, the second one, without `p-autocomplete`. The form and the filters get the same values, so most applications need no changes when updating. Update `@mckit/core`, `@mckit/form` and `@mckit/filter` together.
  - To use them on your own, see the README of `@mckit/core`: [autocomplete](./projects/mckit/core/README.md#autocomplete) and [tags](./projects/mckit/core/README.md#tags). They have what MC Kit uses, and not the other options of `p-autocomplete`, such as `dropdown`, `forceSelection`, `group`, `separator` or templates.
  - Some details are better: the suggestions no longer say `No results found` while the search is still on its way; they do not open when the user has already left the field; an error in the search no longer leaves the field searching; and the tags show the color of an error, and have a button that screen readers can name. When the tags need several lines, each line is about 1px less high.
  - Only if your code extends `ItemAdvancedFilterComponent`: `onFilterAutocomplete` is now only for the filters with multiple values.
  - Only if the value of a `TagsField` has objects with `label` and `value`: they stay as they are when the user changes the tags. Before, the form got just their `value`.
  - Only if your CSS or your tests use these fields: `p-autocomplete` and the `.p-autocomplete*` and `.p-chip*` classes are no longer there. In your tests use `.mc-autocomplete`, with `.mc-select-option` for the options, which are in the `body`, and `.mc-tags`, with `.mc-tags-tag` for each tag. In your CSS use the variables of the theme, for example `mc-tags-field { --p-chip-background: #e0f2fe; }`; the ones of the list, such as `--p-autocomplete-option-padding`, go in `:root`.
  - Only if your preset customizes the `autocomplete`, `chip` or `inputtext` components: declare the variables you need in your CSS, as explained above.
  - Only if you use other global options of PrimeNG: `inputVariant`, `ripple` and `translation` no longer reach these fields. Their own texts, like `No results found`, are in English.
  - Only if you use the `cssLayer` option of PrimeNG: these fields are not in that layer, so your CSS has to be stronger.
  - Only if you have your own HTML with just the `p-autocomplete` or `p-chip` classes, or CSS that uses their variables: use the components of PrimeNG, or give the variables a value. PrimeNG only adds those styles to pages that show one of its own.
- **Done:** the date field is now the `<mc-date-picker>` component of `@mckit/core`, and any application can use it. `IftaDateField`, of `@mckit/form`, uses it, without `p-datepicker`. It has the same look and the same format codes in `date_format` (`dd/mm/yy`, where `yy` is the year with four digits), and the form still gets a text with that format, or `null`, so most applications need no changes when updating. Update `@mckit/core` together with `@mckit/form`.
  - To use it on your own, see the [README of `@mckit/core`](./projects/mckit/core/README.md#date-picker). It has what MC Kit uses, and not the other options of `p-datepicker`, such as ranges, times, `minDate` or `inline`.
  - Some details are better: with the down arrow, the focus goes to the chosen day and not to today, and it also opens the calendar; the focus is no longer lost when the months or the years open, nor with Page Up and Page Down in a month without that day; a date that is pasted with the mouse reaches the form; a field with an error gets its color; and it no longer needs `ngSkipHydration`.
  - Only if you use the `translation` option of PrimeNG, for example to have the calendar in Spanish: it no longer reaches this field. Use the new options `locale` and `first_day_of_week`: `IftaDateField.init('date', 'Fecha', { date_format: 'dd/mm/yy', locale: 'es', first_day_of_week: 1 })`. If your format has names (`D`, `DD`, `M` or `MM`), check that they are written as in the dates you already have: they are now the ones of the browser, which can be different, like `sept` and not `sep`. Its own texts, which only screen readers say, are in English.
  - Only if your CSS or your tests use this field: `p-datepicker` and the `.p-datepicker*` classes are no longer there. In your tests use `.mc-date-picker`, and `.mc-date-picker-panel` for the calendar, which is in the `body`, with `.mc-date-picker-day` for each day. In your CSS use the variables of the theme, in `:root` for the ones of the calendar, such as `--p-datepicker-date-selected-background`.
  - Only if you have your own fields of PrimeNG inside of a `mc-ifta-label` of MC Kit: it no longer changes them. Use `p-iftalabel`.
  - Only if your preset customizes the `datepicker` or `inputtext` components: declare the variables you need in your CSS, as explained above.
  - Only if you use other global options of PrimeNG: `inputVariant` and `ripple` no longer reach this field.
  - Only if you use the `cssLayer` option of PrimeNG: this field is not in that layer, so your CSS has to be stronger.
- **Done:** the rich text field, `QuillField` of `@mckit/quill-field`, now uses Quill directly, in the new `<mc-quill-editor>` component, without `p-editor`. It has the same tools, look and `height`, and the form still gets HTML, so most applications need no changes when updating. The package no longer needs PrimeNG nor `@primeuix/themes`.
  - To use it on your own, see the [README of `@mckit/quill-field`](./projects/mckit/quill-field/README.md). It has what MC Kit uses, and not the other options of `p-editor`, such as its own toolbar, `placeholder`, `formats` or `modules`.
  - The styles of Quill now come with the package: you can remove `quill/dist/quill.snow.css` from your CSS, unless you use Quill somewhere else. Keeping it does no harm.
  - When the user deletes all the text, the form now gets `null`. Before, it got `<p></p>`, so `Validators.required` took it as filled. Only if your code compares the value with `<p></p>`: change it.
  - Some details are better: a disabled control can no longer be edited; undo no longer takes away the text that the form loaded; the field is also marked as touched when the focus leaves it; and the lists no longer show a number over their dots.
  - Only if your CSS or your tests use this field: `p-editor` and the `.p-editor*` classes are no longer there. Use `.mc-quill-editor`, `.mc-quill-editor-toolbar` and `.mc-quill-editor-content`. The `.ql-*` classes of Quill are the same.
  - Only if your preset customizes the `editor` component: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: this field is not in that layer, so your CSS has to be stronger.
- **Done:** the button that uploads images in `GalleryField`, of `@mckit/form`, is now plain HTML, without `p-fileupload`. It works and looks the same, so most applications need no changes when updating. Update `@mckit/core` together with `@mckit/form`.
  - Files that are not images are no longer uploaded. Before, the field showed an error for them, but it uploaded them and added them to the form anyway. The error is now below the title of the field, with all its width.
  - Only if your code calls `onUpload` of `GalleryFieldComponent`: it now takes a `MCFileSelectEvent` (`{ files }`), of `@mckit/form`. The `FileSelectEvent` of PrimeNG is still valid.
  - Only if your CSS or your tests use this button: `p-fileupload` and the `.p-fileupload*` classes are no longer there. Use `.mc-gallery-field input[type="file"]` and `.mc-gallery-field .mc-button-text-primary`.
  - Only if you use the `translation` option of PrimeNG: it no longer reaches the text of the button when the field has no `labelAddButton`, which is `Choose`.
  - Only if your preset customizes the `button` or `message` components, or is not based on Aura: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: this button is not in that layer, so your CSS has to be stronger.
- **Done:** the color field is now the `<mc-color-picker>` component of `@mckit/core`, and any application can use it. `ColorField`, of `@mckit/form`, uses it, without `p-colorpicker`. It has the same look, and the form still gets a text like `#336699`, so most applications need no changes when updating. Update `@mckit/core` together with `@mckit/form`.
  - To use it on your own, see the [README of `@mckit/core`](./projects/mckit/core/README.md#color-picker). It has what MC Kit uses, and not the other options of `p-colorpicker`, such as `format`, `inline` or `defaultColor`.
  - Some details are better: the color can also be chosen with the keyboard; a click on the label opens the panel; screen readers say the name of the field and the color; and colors with 3 digits, like `#369`, are shown well.
  - Only if your CSS or your tests use this field: `p-colorpicker` and the `.p-colorpicker*` classes are no longer there. In your tests use `.mc-color-picker button`, and `.mc-color-picker-panel` for the panel, which is in the `body`. In your CSS use the variables of the theme, in `:root` for the ones of the panel, such as `--p-colorpicker-panel-background`.
  - Only if your preset customizes the `colorpicker` component, or is not based on Aura: declare the variables you need in your CSS, as explained above.
  - Only if you use the `translation` option of PrimeNG: it no longer reaches this field. Its own texts, which only screen readers say, are in English.
  - Only if you use the `cssLayer` option of PrimeNG: this field is not in that layer, so your CSS has to be stronger.
- **Done:** the dialogs that are opened from the code are now opened by `MCDialogService`, of `@mckit/core`, instead of `DialogService` of PrimeNG. The form dialogs of `@mckit/form` (`MCFormModalService` and `MCHttpFormModalService`) use it, and look the same. **This one needs changes in applications that extend `MCBaseHttpFormModal` or `MCBaseHttpModelFormModal`**, or that use the `dialogService` or the `dialogRef` of MC Kit. Update `@mckit/core` together with `@mckit/form`.
  - If you only open forms with `MCFormModalService` or `MCHttpFormModalService`: there is nothing to change. `DialogService` can go from your `providers` if nothing else of yours uses it.
  - If you extend `MCBaseHttpFormModal` or `MCBaseHttpModelFormModal`, the component has to be opened with `MCDialogService`. With `DialogService` of PrimeNG it fails when it opens, with the error `NG0201` (in development, `No provider found for MCDialogRef`), and the build does not warn about it. To find them, search your code for `primeng/dynamicdialog`:
    1. Change the import, and the names where they are used: `DialogService` is now `MCDialogService`, `DynamicDialogRef` is `MCDialogRef` and `DynamicDialogConfig` is `MCDialogConfig`, all of `@mckit/core`. Your tests that provide the ones of PrimeNG need the same change.
    2. Remove `DialogService` from `providers`, and `DynamicDialogModule` from `imports`. Keep `MCDialogService` in the `providers` of a component only if what it opens injects something that this component provides.
    3. `open()`, `close(result)`, `onClose`, `onChildComponentLoaded` and `getInstance(ref)?.data` work as before. The options are `data`, `header`, `width`, `position`, `closable`, `dismissableMask`, `style`, `styleClass` and `templates.footer`: the build tells you which others to remove. All the dialogs are modal, so `modal: true` is not needed.
    4. `open()` never returns `null`: the same component can be opened twice, as with `duplicate: true`.
  - Dialogs of your own that do not extend those classes can stay with PrimeNG until you want to move them, with the same steps.
  - The dialogs can no longer be moved by their title or resized from their corner. When they close, the focus of the keyboard goes back to where it was.
  - Only if you use the `dialog` of `MCEventModalForm`: it is now an `MCDialogRef`. It has no `onDestroy`, `onMaximize` or the events of moving and resizing.
  - Only if your CSS changes the look of these dialogs: CSS for `.p-dialog` no longer reaches them. Use the variables of the theme, for example `.mc-form-modal { --p-dialog-border-radius: 0; }`, or the `style` option.
  - Only if your preset customizes the `dialog` component: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: these dialogs are not in that layer, so your CSS has to be stronger.
- **Done:** `@mckit/tenant` no longer uses PrimeNG. The two buttons of `<mc-tenant-menu>` are now plain HTML, and the list of tenants is the new `<mc-dropdown-menu>` component of `@mckit/core`, which any application can use. It works and looks the same, so no changes are needed when updating. Update `@mckit/core` and `@mckit/tenant` together.
  - To use the menu on your own, see the [README of `@mckit/core`](./projects/mckit/core/README.md#dropdown-menu). It has what MC Kit uses, and not the other options of `p-splitbutton` or `p-tieredmenu`, such as submenus.
  - Some details are better: when the list closes, the focus of the keyboard goes back to the button with the arrow; that button has a name for screen readers; and a list that is longer than the window can be scrolled.
  - Only if you extend `TenantMenuComponent`: its `items` are now `MCDropdownMenuItem`, of `@mckit/core`. The `MenuItem` of PrimeNG is still valid there, with the same limits as in the user menu, explained below.
  - Only if your CSS or your tests use these buttons or the list: `p-splitbutton` and the `.p-splitbutton*` and `.p-tieredmenu*` classes are no longer there. Use `.mc-split-button .mc-button` for the buttons, and `.mc-dropdown-menu` and `.mc-dropdown-menu-item` for the list, which is in the `body`. You can also use the variables of the theme, for example `:root { --p-tieredmenu-border-radius: 0; }`.
  - Only if your preset customizes the `splitbutton`, `tieredmenu` or `button` components, or is not based on Aura: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: these buttons and the list are not in that layer, so your CSS has to be stronger.
- **Done:** `@mckit/auth` no longer uses PrimeNG. The menu that opens from the avatar of the user, `MCAvatarWithMenu`, is now the `<mc-dropdown-menu>` of `@mckit/core`, which now also has links, separators, groups, and hidden and disabled items. It works and looks the same, and it takes the same items (a `MenuItem` of PrimeNG is valid), so no changes are needed when updating. Update `@mckit/core` and `@mckit/auth` together.
  - The type of the items is now `MCDropdownMenuItem`, of `@mckit/core`. In `<mc-odata-page>` and `<mc-odata-grid-page>`, the one of the `breadcrumb` is now `MCBreadcrumbItem`, of `@mckit/layout-core`.
  - New: the avatar is now a button, so the menu can also be opened with the keyboard, and screen readers say what it is. When the menu closes, the focus goes back to it.
  - Only if your items have other options of `MenuItem`, such as `badge`, `tooltipOptions`, `escape`, `toggleable`, `title`, `id`, `automationId`, or classes and styles (`styleClass`, `linkClass`, `iconStyle`...): they have no effect.
  - Only if your CSS or your tests use this menu: `p-menu` and the `.p-menu*` classes are no longer there. Use `.mc-dropdown-menu` and `.mc-dropdown-menu-item`, which are in the `body`. CSS for the `.topbar-avatar` class still works.
  - Only if your preset customizes the `menu` component, or is not based on Aura: declare the variables you need in your CSS, as explained above, with the names of `tieredmenu`. For example: `:root { --p-tieredmenu-border-radius: 0; }`.
  - Only if you use the `cssLayer` option of PrimeNG: this menu is not in that layer, so your CSS has to be stronger.
- **Done:** the window that asks the user before deleting is now the `<mc-confirm-dialog>` component of `@mckit/core`, with its service, `MCConfirmationService`. `@mckit/odata` (`<mc-odata-page>`, `<mc-odata-grid-page>`, `MCOdataTableComponent` and `MCOdataSignalTableComponent`) use them instead of `p-confirmdialog` and `ConfirmationService`. It works and looks the same, but the text of its buttons is now centered. Update `@mckit/core` and `@mckit/odata` together.
  - If you only use `<mc-odata-page>` or `<mc-odata-grid-page>`: there is nothing to change.
  - **If you have components that extend `MCOdataTableComponent` or `MCOdataSignalTableComponent`, you have to change them:** they now ask with `MCConfirmationService`, so a `<p-confirmdialog>` no longer opens and nothing is deleted. The build does not warn about it; in development, the console does. In each one:
    1. In the template, change `<p-confirmdialog />` to `<mc-confirm-dialog />`. If the `<p-confirmdialog />` is in the main component of your application, change it there.
    2. In the `imports` of the component that has it, change `ConfirmDialogModule` to `MCConfirmDialogComponent`, of `@mckit/core`.
    3. Remove `ConfirmationService` from its `providers`, unless you use it for something else. `MCConfirmationService` does not need a provider.
  - Only if you use the `confirmationService` of these components or pages: it is now an `MCConfirmationService`. `confirm({ message, header, icon, acceptLabel, rejectLabel, accept, reject })` works as before, and the build tells you which other options to remove. `acceptIcon: 'none'`, `rejectIcon: 'none'` and `rejectButtonStyleClass: 'p-button-text'` are not needed: it already looks like that. It has no `close()`.
  - Only if your application translates PrimeNG (`accept` and `reject` of its `translation` option): the buttons of this window now say `Yes` and `No`. To change them, use `acceptLabel` and `rejectLabel` in your own questions, or override `onClickRemove` or `onRemoveConfirm`.
  - Only if your tests provide a `ConfirmationService` for these components: provide `MCConfirmationService` instead, or nothing.
  - You can still use `p-confirmdialog` and `ConfirmationService` for your own questions. To use the new one, see the [README of `@mckit/core`](./projects/mckit/core/README.md#confirm-dialog).
  - The window can no longer be moved by its title. When it closes, the focus of the keyboard goes back to where it was.
  - Only if your CSS or your tests use this window: the `.p-confirmdialog*` and `.p-dialog*` classes are no longer there. Use `.mc-confirm-dialog`, `.mc-confirm-dialog-icon` and `.mc-confirm-dialog-message`, or the variables of the theme, for example `:root { --p-confirmdialog-icon-size: 2rem; }`.
  - Only if your preset customizes the `confirmdialog`, `dialog` or `button` components, or is not based on Aura: declare the variables you need in your CSS, as explained above.
  - Only if you use the `cssLayer` option of PrimeNG: this window is not in that layer, so your CSS has to be stronger.
- **Done:** the paginator of the grid of `<mc-odata-grid-page>`, of `@mckit/odata`, is now the one that `<mc-table>` already had. It is public as the `<mc-paginator>` component of `@mckit/table`, and any application can use it. It works and looks the same, so no changes are needed when updating. Update `@mckit/table` and `@mckit/odata` together.
  - Your CSS for `p-paginator`, `.p-paginator` and the rest of its classes still works: inside `<mc-paginator>` they keep their names, as in the table. Only if it uses `>` to get to the paginator, as in `.odata-grid-paginator > p-paginator`: change `>` to a space.
  - To use it on your own, see the [README of `@mckit/table`](./projects/mckit/table/README.md#paginator). You can still use `p-paginator` of PrimeNG in your application.
  - `MCOdata` has a new method, `setPageByEvent`, for the events of `<mc-table>` and `<mc-paginator>`. `setPageByPrimeNg` still works, but it is deprecated.
  - Only if you have components that extend `MCOdataPage` or `MCOdataGridPage` and call their `onPageOnly`: it now takes an `MCTablePageEvent`, where `first` and `rows` are required.
  - Only if your preset customizes the `paginator` or `select` components, or is not based on Aura: declare the variables you need in your CSS, as explained above. For example: `:root { --p-paginator-nav-button-border-radius: 6px; }`.
  - Only if you use other global options of PrimeNG, such as `translation`, `ripple`, `inputVariant` or `overlayAppendTo`: they no longer reach this paginator. What it says to screen readers is in English.
- **Done:** the links of the menu of the sidebar, `MCMenu` of `@mckit/core`, no longer use the `pRipple` directive of PrimeNG. It was the last thing that `@mckit/core` used from PrimeNG. The menu works and looks the same, so no changes are needed when updating.
  - Only if you turn on the `ripple` option of PrimeNG (it is off by default): these links no longer show the wave when they are clicked. If you want them to react to the click, add this to your CSS: `.mc-menu-container a:active { opacity: 0.7; }`.
  - Only if your CSS or your tests use the `.p-ripple` class of these links: it is no longer there. Use `.mc-menu-container a`.
  - Only if you use the `cssLayer` option of PrimeNG, or its `.p-hidden-accessible` class in your own HTML: PrimeNG only adds the order of its layers and that class to pages that show one of its own components, and this menu no longer counts. Declare the order of your layers in your CSS, as explained above for the table, and use `sr-only` of Tailwind CSS instead of that class.
- **Done:** `@mckit/odata` no longer uses the types of the PrimeNG table. The events of `<mc-odata-page>`, `<mc-odata-grid-page>`, `MCOdataTableComponent`, `MCOdataSignalTableComponent` and `MCFilterProcessor` now have the types of `@mckit/table`. They have the same properties, so your code still compiles and works as before, and no changes are needed when updating. Update `@mckit/table` and `@mckit/odata` together.
  - You can still give these components the events of a `p-table` of PrimeNG, and your methods can still use its types. When you want to stop using them, change `TablePageEvent` to `MCTablePageEvent`, `SortMeta` to `MCTableSortEvent`, `TableRowSelectEvent` to `MCTableRowSelectEvent`, `TableRowUnSelectEvent` to `MCTableRowUnselectEvent`, `TableFilterEvent` to `MCTableFilterEvent` and `FilterMetadata` to `MCTableFilterMetadata`. The last two are new.
- **Done:** the theme is now in `@mckit/core` (`theme.css` and `tailwind.css`), and no library has `primeng` or `@primeuix/themes` in its `peerDependencies`. See [how to move your application](#moving-your-application-to-the-theme-of-mc-kit).

---

## 📦 Monorepo Structure & Packages

The workspace is structured around a core library and multiple feature/utility sub-libraries located in `projects/mckit/`:

| Package                   | Description                             | Key Dependencies & Peer Dependencies                                                                   |
| :------------------------ | :-------------------------------------- | :----------------------------------------------------------------------------------------------------- |
| **`@mckit/core`**         | Core foundations of MC Kit              | Base services, utilities, `mc-toast`, `mc-popover`, `mc-dropdown-menu`, `mc-confirm-dialog`, `mc-card`, `mc-password`, `mc-select`, `mc-multi-select`, `mc-autocomplete`, `mc-tags`, `mc-date-picker`, `mc-color-picker`, the `mcTooltip` and `mcInputNumber` directives, styling hooks, and the theme (`theme.css` and `tailwind.css`). |
| **`@mckit/loader`**       | Global and local loading indicators     | Smooth loaders, spinners, interceptors, and loading overlay components.                                |
| **`@mckit/auth`**         | Full authentication client scaffolding  | Login/register layouts (split, Sakai, half-screen), JWT interceptor, route guards, and state services. |
| **`@mckit/filter`**       | Query and filter configuration engine   | Dynamic builders for filtering tables and API requests.                                                |
| **`@mckit/layout-core`**  | Base templates and structural parts     | Component contracts, headings, layout structures, and `mc-breadcrumb`.                                 |
| **`@mckit/layout`**       | Basic application layout shells         | Sidebars, toggle buttons, customizable topbars, and responsiveness.                                    |
| **`@mckit/layout-sakai`** | Sakai theme structure wrapper           | Integrates the Sakai theme as an MC Layout.                                                            |
| **`@mckit/layout-fuse`**  | Fuse theme structure wrapper            | Integrates clean Fuse-style structural shell for layout control.                                       |
| **`@mckit/layout-ai`**    | AI/Chat-focused page layout shell       | Side-panels, focus structures, and widgets for AI agent workflows.                                     |
| **`@mckit/table`**        | Advanced data table with state          | Columns toggler, default actions, state persistence, and `mc-paginator`.                               |
| **`@mckit/odata`**        | Seamless OData API binding              | OData table binding, server-side pagination/filtering/sorting, and multi-select OData helpers.         |
| **`@mckit/form`**         | Dynamic and reactive form components    | Base inputs, validations, helper modules, and custom forms.                                            |
| **`@mckit/monaco-field`** | Monaco Code Editor input control        | Embedded Monaco editor with Angular Forms integration.                                                 |
| **`@mckit/quill-field`**  | Quill Rich-Text Editor input control    | `mc-quill-editor`, a pre-configured WYSIWYG editor for standard HTML text formats.                     |
| **`@mckit/tenant`**       | Multi-tenant context and layout helpers | Switchers, interceptors, and hooks for SaaS environments.                                              |
| **`@mckit/chat`**         | Real-time chat elements                 | Bubbles, list of conversations, input bars, and message templates.                                     |
| **`@mckit/socket`**       | Socket.io integration layer             | Pre-configured providers, services, and RxJS-friendly socket events.                                   |
| **`@mckit/cron`**         | Cron expression builder component       | Friendly UI to generate standard crontab configurations.                                               |
| **`@mckit/layout-axis`**  | Axis theme structure wrapper            | Integrates clean Axis-style structural shell for layout control.                                       |

---

## 🚀 Getting Started

### Prerequisites

To use or develop in this project, you need:

- **Node.js** 22+
- **Angular CLI** 22+
- **Tailwind CSS** v4+

### Installation & Setup

1. Clone the repository and install dependencies:
   ```bash
   npm install --force
   ```
2. Start the playground/example application to view live examples:
   ```bash
   npm start
   ```
   Open [http://localhost:4200](http://localhost:4200) in your browser.

---

## 🛠️ Development & Script Commands

Useful workspace commands defined in `package.json`:

### Running & Building

- **Start Playground**: `npm start` (Runs the `example` application).
- **Build a single library**: `ng build @mckit/<project-name>` (e.g. `ng build @mckit/core`).
- **Build all libraries**:
  ```bash
  npm run build-all
  ```
  _(Builds all packages sequentially matching their internal dependencies)._

### Publishing to NPM

The project publishes packages to NPM. Use the following commands (or let CI handle it on merge):

- **Publish core modules package**: `npm run publish-core`
- **Publish layout package**: `npm run publish-layout`
- **Publish OData package**: `npm run publish-odata`
- _(Individual `publish-<package>` scripts are available for all 16+ libraries)._
- **Publish all main packages**: `npm run upload-npm`

---

## 🖥️ Playground / Example Application

The `example` application (`projects/example`) showcases real-life implementations of the modules. All its pages use the Axis layout (`@mckit/layout-axis`), except the authentication screens, which have no layout. You can explore the following features:

- 📊 **Dashboard**: The default page (`/dashboard`), with statistics, a line chart, goals, recent activity and a table in the cards of the Axis layout.
- 📝 **Notes**: Notes that can be searched, filtered, pinned, created, edited and deleted, in the cards of the Axis layout (`/notes`). They are only in memory.
- 📬 **Mailbox**: Mailbox with folders, search, a reading pane, and mails that can be starred, archived, deleted, written and replied, in the cards of the Axis layout (`/mailbox`). They are sample data, only in memory: nothing is sent.
- 📁 **File Manager**: Folders and files that can be searched, uploaded (also by dropping them), renamed and deleted, and the space they use, in the cards of the Axis layout (`/file-manager`). They are sample data, only in memory: nothing is sent.
- 👥 **Contacts**: Contacts that can be searched, filtered by group, marked as favorites, created, edited and deleted, with their details next to the list, in the cards of the Axis layout (`/contacts`). They are sample data, only in memory.
- 🗂️ **Layout & Cards**: Page with the heading, the cards and the lists (`/test`), and the components of the Axis layout (`/axis-page`).
- 🔑 **Authentication Screens**: Standard basic (`/login`), screen-split half (`/login-half`), Sakai-styled (`/login-sakai`), and split registration (`/register-split`).
- 📋 **Components & Forms**: Form fields with Monaco (`/form`) and Quill (`/post` and `/product`), step-by-step form (`/wizard`), and OData table integration (`/odata`, `/odata-grid` and `/table`).
- 💬 **Chat & Socket**: Real-time conversation layouts (`/conversation`).

---

## 📦 Tailwind CSS & Styling Integration

MC Kit is styled using **Tailwind CSS v4** and its own theme, which has the look of **Aura**.
Both are configured in `projects/example/src/styles.scss`. In an application, the theme is imported from the package:

```scss
@use "tailwindcss";
@use "primeicons/primeicons.css";
@use "@mckit/core/theme.css";
@use "@mckit/core/tailwind.css";

// Tells Tailwind to scan MC Kit libraries for utilities
@source "../../node_modules/@mckit/auth";
@source "../../mckit/auth/src/lib";
@source "../../node_modules/@mckit/tenant";
@source "../../mckit/tenant/src/lib";

@custom-variant dark (&:where(.dark, .dark *));
```

The theme is a list of CSS variables (`--p-*`). To change them, and for dark mode, see the [README of `@mckit/core`](./projects/mckit/core/README.md#4-theme).

---

## 🧪 Testing

To run unit tests via Karma:

```bash
npm run test
```

---

## 🔗 Reference Links & Resources

- [Angular 22 Documentation](https://angular.dev)
- [PrimeIcons](https://primeng.org/icons)
- [Angular Tutorial: First App](https://v17.angular.io/tutorial/first-app/first-app-lesson-10)
