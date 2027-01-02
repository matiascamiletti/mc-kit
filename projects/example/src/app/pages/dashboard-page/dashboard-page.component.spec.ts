import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DashboardPageComponent } from './dashboard-page.component';

describe('DashboardPageComponent', () => {
  let fixture: ComponentFixture<DashboardPageComponent>;
  let element: HTMLElement;

  const text = (node: Element) => node.textContent!.replace(/\s+/g, ' ').trim();

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [DashboardPageComponent] }).compileComponents();

    fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  it('should show the numbers of the last month and their change', () => {
    expect([...element.querySelectorAll('.dashboard-stat')].map(text)).toEqual([
      'Ventas $81,600 +10.0% vs. noviembre',
      'Clientes activos 1,168 +6.0% vs. noviembre',
      'Oportunidades 168 +12.0% vs. noviembre',
      'Conversión 32.1% −1.9 pp vs. noviembre',
    ]);
    expect(element.querySelectorAll('.dashboard-stat .pi-arrow-down').length).toBe(1);
  });

  it('should show the other widgets', () => {
    expect(element.querySelector('.dashboard-sales app-line-chart')).not.toBeNull();
    expect(element.querySelectorAll('.dashboard-goals [role="meter"]').length).toBe(3);
    expect(element.querySelectorAll('.dashboard-stages li').length).toBe(5);
    expect(element.querySelectorAll('.dashboard-activity mc-avatar').length).toBe(4);
    expect(element.querySelectorAll('.dashboard-opportunities tbody tr').length).toBe(5);
  });

  it('should change between the chart and the table of the sales', () => {
    const sales = element.querySelector('.dashboard-sales')!;
    const button = sales.querySelector('button')!;

    button.click();
    fixture.detectChanges();
    expect(sales.querySelector('app-line-chart')).toBeNull();
    expect([...sales.querySelector('tbody tr')!.children].map(text)).toEqual(['Ene', '$42,300']);
    expect(text(button)).toBe('Ver gráfico');

    button.click();
    fixture.detectChanges();
    expect(sales.querySelector('app-line-chart')).not.toBeNull();
    expect(sales.querySelector('table')).toBeNull();
  });
});
