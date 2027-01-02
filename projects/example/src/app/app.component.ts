import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MCSubtitle } from '../../../mckit/core/src/public-api';
import { MCImage } from '../../../mckit/core/src/lib/components/image/image.component';
import { MCMenu } from '../../../mckit/core/src/lib/components/menu/menu.component';
import { ItemCustomMenuComponent } from './components/item-custom-menu/item-custom-menu.component';
import { MCLoaderService, MCSpinnerFullScreenComponent } from '../../../mckit/loader/src/public-api';
import { MCFooterService, MCSidebarService, MCTopbarService } from '../../../mckit/layout-core/src/public-api';
import { MCAvatar } from '../../../mckit/core/src/lib/components/avatar/avatar.component';
import { DarkModeButton } from './components/dark-mode-button/dark-mode-button.component';
import { MCIconToggleSidebarButton } from '@mckit/layout';
import { MCTenantMenu } from '../../../mckit/tenant/src/lib/components/tenant-menu/tenant-menu.component';
import { MCTenant, MCTenantService } from '../../../mckit/tenant/src/public-api';
import { MockTenantService } from './services/mock_tenant.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, MCSpinnerFullScreenComponent],
  providers: [
    { provide: MCTenantService, useClass: MockTenantService }
  ],
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit {

  footerService = inject(MCFooterService);
  tenantService = inject(MCTenantService);

  constructor(
    protected sidebarService: MCSidebarService,
    protected topbarService: MCTopbarService,
    protected loaderService: MCLoaderService
  ) { }

  ngOnInit(): void {
    this.configLoader();
    this.loadTenants();
    this.loadSidebar();
    this.loadTopbar();
    this.loadFooter();
  }

  loadTopbar() {
    this.topbarService.addComponentToLeft(new MCIconToggleSidebarButton());
    //this.topbarService.addComponentToLeft(new MCImage('logo.svg', 150));

    this.topbarService.addComponentToRight(new DarkModeButton());
    this.topbarService.addComponentToRight(new MCAvatar({ label: 'MC', shape: 'circle' }));
  }

  loadSidebar() {
    /**
     * Add component in sidebar one to one
     */
    //this.sidebarService.addComponent(new MCSubtitle('MENU'));

    /**
     * Add components in sidebar all at once
     */
    this.sidebarService.setComponents([
      new MCImage('logo.svg', 150),
      new MCTenantMenu(),
      new MCSubtitle('MENU'),
      new MCMenu([
        { label: 'Dashboard', link: '/dashboard', icon: 'pi pi-home' },
        { label: 'Notes', link: '/notes', icon: 'pi pi-bookmark' },
        { label: 'Mailbox', link: '/mailbox', icon: 'pi pi-envelope' },
        { label: 'File manager', link: '/file-manager', icon: 'pi pi-folder' },
        { label: 'Contacts', link: '/contacts', icon: 'pi pi-users' },
        { label: 'Test page', link: '/test', icon: 'pi pi-file' },
        { label: 'Table', link: '/table', icon: 'pi pi-table' },
        { label: 'OData', link: '/odata', icon: 'pi pi-database' },
        { label: 'OData grid', link: '/odata-grid', icon: 'pi pi-th-large' },
        { label: 'Form', link: '/form', icon: 'pi pi-pencil' },
        { label: 'Form wizard', link: '/wizard', icon: 'pi pi-list-check' },
        { label: 'Post', link: '/post', icon: 'pi pi-file-edit' },
        { label: 'Product', link: '/product', icon: 'pi pi-box' },
        { label: 'Conversation', link: '/conversation', icon: 'pi pi-comments' },
        { label: 'Axis page', link: '/axis-page', icon: 'pi pi-id-card' },
      ])
    ]);
  }

  loadFooter() {
    this.footerService.addComponent(new MCSubtitle('© 2025 - Todos los derechos reservados'));
  }

  loadTenants() {
    let tenant = new MCTenant();
    tenant.id = '1';
    tenant.name = 'First Tenant';
    tenant.image_url = '/images/tenant.svg';
    this.tenantService.setCurrent(tenant);

    this.tenantService.onEvent.subscribe(event => {
      if (event.type == 'click') {
        this.tenantService.setCurrent(event.tenant);
      }
    });
  }

  configLoader() {
    setTimeout(() => {
      this.loaderService.hide();
    }, 3000);
  }
}
