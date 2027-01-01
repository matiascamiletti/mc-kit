# Loader

## Functionality

The Loader library provides a service and components to manage and display loading states in your Angular application.

### Services

#### MCLoaderService

This service is used to control the loading state of the application.

- **isLoading**: A signal that indicates whether the loading state is active.
- **show()**: Sets the loading state to true.
- **hide()**: Sets the loading state to false.

### Resolvers

#### mcLoaderResolver

This resolver hides the loading state when a route is resolved.

### Components

#### MCSpinnerComponent

A circle that turns while something is loading. It needs neither PrimeNG nor Tailwind CSS in your application, and it follows the theme of PrimeNG if there is one.

```html
<mc-spinner />
<mc-spinner ariaLabel="Saving" strokeWidth="8" class="size-8" />
```

- **ariaLabel**: What assistive technologies say. `loading` by default.
- **strokeWidth**: Width of the line, when the spinner is 100 wide. `4` by default.
- **fill**: Color inside the circle. `none` by default.
- **animationDuration**: How long each turn takes. `2s` by default.

It is 100px wide. Change its size with a class or with CSS (`mc-spinner { width: 50px; height: 50px; }`), and its colors with `--p-progressspinner-color-one` to `--p-progressspinner-color-four`, and `--p-content-border-color` for the circle behind.

#### MCSpinnerFullScreenComponent

This component displays a full-screen spinner when the loading state is active.

- **isLoading**: Binds to the `isLoading` signal from `MCLoaderService`.

### Usage

1. **Inject the MCLoaderService** in your components or services to control the loading state.

```typescript
import { MCLoaderService } from '@mckit/loader';

constructor(private loaderService: MCLoaderService) {}

someMethod() {
  this.loaderService.show();
  // Perform some action
  this.loaderService.hide();
}
```

2. **Use the MCSpinnerFullScreenComponent** in your templates to display the loading spinner.

```html
<mc-spinner-full-screen></mc-spinner-full-screen>
```