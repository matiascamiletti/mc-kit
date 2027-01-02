/** An item of `mc-dropdown-menu`. A `MenuItem` of PrimeNG is valid too. */
export interface MCDropdownMenuItem {
  label?: string;
  /** Classes of an icon font, like `pi pi-building`. */
  icon?: string;
  /** Called when the user chooses the item, once the menu is closed. */
  command?: (event: { originalEvent: Event; item: MCDropdownMenuItem }) => void;

  /** Data of the application, for its `command` to use. The menu does nothing with it. */
  [data: string]: any;
}
