
import { Component, inject, OnDestroy, signal, ChangeDetectionStrategy } from '@angular/core';
import { MCComponent, MCCoreComponent, MCDropdownMenuComponent, MCDropdownMenuItem } from '@mckit/core';
import { MCTenantService } from '../../services/tenant.service';
import { MCTenant } from '../../entities/mc_tenant';
import { Subscription, tap } from 'rxjs';

@Component({
  selector: 'mc-tenant-menu',
  imports: [MCDropdownMenuComponent],
  templateUrl: './tenant-menu.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './tenant-menu.component.scss'
})
export class TenantMenuComponent extends MCCoreComponent implements OnDestroy {

  tenantService = inject(MCTenantService);

  current = signal<MCTenant | undefined>(undefined);
  currentSubscription?: Subscription;

  isLoading = signal(true);

  items = signal<MCDropdownMenuItem[]>([]);

  ngOnInit() {
    this.loadCurrent();
    this.loadAllTenants();
  }

  ngOnDestroy() {
    this.currentSubscription?.unsubscribe();
  }

  loadAllTenants() {
    this.tenantService.list('')
      .pipe(
        tap(response => {
          const items: MCDropdownMenuItem[] = response.data.map(tenant => ({
            label: tenant.name,
            icon: 'pi pi-building',
            command: () => this.tenantService.clickTenant(tenant)
          }));
          if (this.component.config?.allowNewTenant) {
            items.push({
              label: 'New tenant',
              icon: 'pi pi-plus',
              command: () => this.tenantService.clickNew()
            });
          }
          this.items.set(items);
        })
      )
      .subscribe();
  }

  loadCurrent() {
    this.currentSubscription = this.tenantService.getCurrent()
      .pipe(
        tap((tenant: MCTenant | undefined) => this.current.set(tenant)),
        tap(() => this.isLoading.set(false))
      )
      .subscribe();
  }

  onClickCurrent() {
    this.tenantService.clickCurrent(this.current());
  }

  protected openWithKey(event: Event, menu: MCDropdownMenuComponent) {
    // The page would scroll.
    event.preventDefault();
    menu.toggle(event);
  }
}

export class MCTenantMenu extends MCComponent {
  constructor(allowNewTenant: boolean = false) {
    super(TenantMenuComponent);
    this.config = {
      allowNewTenant
    };
  }
}
