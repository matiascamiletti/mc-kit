import { TemplateRef } from '@angular/core';
import { Params, QueryParamsHandling, UrlTree } from '@angular/router';
import { MCTooltipPosition } from './tooltip-position';

type Styles = Record<string, unknown> | null | undefined;

/** A level of `mc-breadcrumb`. A `MenuItem` of PrimeNG is valid too. */
export interface MCBreadcrumbItem {
  label?: string;
  /** With `false`, the label can have HTML. Angular removes what is not safe. */
  escape?: boolean;
  /** Classes of an icon font, like `pi pi-home`. */
  icon?: string;
  /** With `false`, the level is not there. */
  visible?: boolean;
  disabled?: boolean;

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
  /** Called on click, whether there is a link or not. */
  command?: (event: { originalEvent: Event; item: MCBreadcrumbItem }) => void;

  title?: string;
  /** Text next to the level while the pointer is on it. Templates, and other options, do nothing. */
  tooltipOptions?: { tooltipLabel?: string | TemplateRef<void>; tooltipPosition?: MCTooltipPosition; [option: string]: any };
  id?: string;
  tabindex?: string;
  /** Value of `data-automationid`, for tests. */
  automationId?: string;

  /**
   * Look of the level, and then of each of its parts. The classes of Tailwind that change something that the breadcrumb
   * already sets, like the color of a link, need its important mark: `text-red-500!`.
   */
  styleClass?: string;
  style?: Styles;
  linkClass?: string;
  linkStyle?: Styles;
  iconClass?: string;
  iconStyle?: Styles;
  labelClass?: string;
  labelStyle?: Styles;

  /** Data of the application, for its `command` to use. The breadcrumb does nothing with it. */
  [data: string]: any;
}
