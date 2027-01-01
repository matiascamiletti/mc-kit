/*
 * Public API Surface of layout-core
 */

/**
 * Entities
 */
export * from './lib/entities/breadcrumb-item';

/**
 * Services
 */
export * from './lib/services/topbar.service';
export * from './lib/services/sidebar.service';
export * from './lib/services/footer.service';
export * from './lib/services/navigation.service';

/**
 * Directives
 */
export * from './lib/directives/dark-mode-click.directive';
export * from './lib/directives/mc-right-header-page-template.directive';

/**
 * The tooltip is in `@mckit/core`, and is also exported from here for those who already import it from this library.
 */
export { MCTooltipDirective, type MCTooltipPosition } from '@mckit/core';

/**
 * Components
 */
export * from './lib/components/breadcrumb/breadcrumb.component';
export * from './lib/components/page-heading/page-heading.component';
export * from './lib/components/search-field/search-field.component';
export * from './lib/components/container-page/container-page.component';

/**
 * Pages
 */
export * from './lib/pages/base-back-page';
