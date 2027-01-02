import { Params, QueryParamsHandling, UrlTree } from '@angular/router';

/** An item of `mc-dropdown-menu`. A `MenuItem` of PrimeNG is valid too. */
export interface MCDropdownMenuItem {
  label?: string;
  /** Classes of an icon font, like `pi pi-building`. */
  icon?: string;
  /** With `false`, the item is not there. */
  visible?: boolean;
  disabled?: boolean;
  /** With `true`, it is a line between two items, and the other options do nothing. */
  separator?: boolean;
  /** With items inside, it is the heading of a group, and the user cannot choose it. */
  items?: MCDropdownMenuItem[];
  /** Called when the user chooses the item, once the menu is closed, whether there is a link or not. */
  command?: (event: { originalEvent: Event; item: MCDropdownMenuItem }) => void;

  /** A page of the application. It is the `routerLink` of Angular, and so are the options that follow. */
  routerLink?: string | readonly unknown[] | UrlTree | null;
  queryParams?: Params;
  queryParamsHandling?: QueryParamsHandling;
  fragment?: string;
  preserveFragment?: boolean;
  skipLocationChange?: boolean;
  replaceUrl?: boolean;
  state?: Record<string, unknown>;

  /** Any other address. It opens in another tab, unless `target` says otherwise. */
  url?: string;
  /** Where the link opens, like `_self` or `_blank`. */
  target?: string;

  /** Data of the application, for its `command` to use. The menu does nothing with it. */
  [data: string]: any;
}
