import { CurrencyPipe, DecimalPipe, formatCurrency, formatNumber, formatPercent, PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, LOCALE_ID, signal } from '@angular/core';
import { AvatarComponent, MCColumn, MCListResponse } from '@mckit/core';
import { MCCardRoundedComponent, MCPageTitleComponent } from '../../../../../mckit/layout-axis/src/public-api';
import { MCTable, MCTdTemplateDirective } from '../../../../../mckit/table/src/public-api';
import { LineChartComponent } from '../../components/line-chart/line-chart.component';
import { ACTIVITIES, GOALS, MONTHS, MonthSummary, OPPORTUNITIES, Opportunity, OpportunityStatus, STAGES, YEAR } from './mock-data';

interface Stat {
  label: string;
  icon: string;
  value: string;
  /** Change from the month before, with its sign. */
  change: string;
  isUp: boolean;
}

@Component({
  selector: 'app-dashboard-page',
  imports: [
    CurrencyPipe, DecimalPipe, PercentPipe, AvatarComponent, MCPageTitleComponent, MCCardRoundedComponent, MCTable, MCTdTemplateDirective,
    LineChartComponent,
  ],
  templateUrl: './dashboard-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './dashboard-page.component.scss',
})
export class DashboardPageComponent {
  private readonly locale = inject(LOCALE_ID);

  protected readonly year = YEAR;
  protected readonly months = MONTHS;
  protected readonly goals = GOALS;
  protected readonly stages = STAGES;
  protected readonly activities = ACTIVITIES;

  protected readonly stats = this.createStats(MONTHS[MONTHS.length - 1], MONTHS[MONTHS.length - 2]);

  protected readonly isSalesTable = signal(false);
  protected readonly salesPoints = MONTHS.map(({ month, sales }) => ({ label: month, value: sales }));
  protected readonly totalSales = MONTHS.reduce((total, { sales }) => total + sales, 0);
  protected readonly formatMoney = (value: number) => formatCurrency(value, this.locale, '$', 'USD', '1.0-0');
  protected readonly formatThousands = (value: number) => value ? `$${formatNumber(value / 1000, this.locale)}K` : '$0';

  protected readonly maxStage = Math.max(...STAGES.map(({ count }) => count));

  protected readonly columns: MCColumn[] = [
    { field: 'name', title: 'Oportunidad' },
    { field: 'client', title: 'Cliente' },
    { field: 'owner', title: 'Responsable' },
    { field: 'amount', title: 'Monto' },
    { field: 'status', title: 'Estado' },
  ];
  protected readonly opportunities: MCListResponse<Opportunity> = { data: OPPORTUNITIES };
  private readonly statuses: Record<OpportunityStatus, { label: string, icon: string, class: string }> = {
    won: { label: 'Ganada', icon: 'pi pi-check', class: 'bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-400' },
    open: { label: 'En curso', icon: 'pi pi-clock', class: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400' },
    lost: { label: 'Perdida', icon: 'pi pi-times', class: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400' },
  };

  protected statusOf(opportunity: Opportunity) {
    return this.statuses[opportunity.status];
  }

  private createStats(current: MonthSummary, previous: MonthSummary): Stat[] {
    const conversion = (month: MonthSummary) => month.won / month.opportunities;
    const points = (conversion(current) - conversion(previous)) * 100;
    const change = (key: 'sales' | 'activeClients' | 'opportunities') => {
      const ratio = current[key] / previous[key] - 1;
      return { change: withSign(ratio, formatPercent(Math.abs(ratio), this.locale, '1.1-1')), isUp: ratio >= 0 };
    };

    return [
      { label: 'Ventas', icon: 'pi pi-dollar', value: formatCurrency(current.sales, this.locale, '$', 'USD', '1.0-0'), ...change('sales') },
      { label: 'Clientes activos', icon: 'pi pi-users', value: formatNumber(current.activeClients, this.locale), ...change('activeClients') },
      { label: 'Oportunidades', icon: 'pi pi-lightbulb', value: formatNumber(current.opportunities, this.locale), ...change('opportunities') },
      {
        label: 'Conversión', icon: 'pi pi-percentage', value: formatPercent(conversion(current), this.locale, '1.1-1'),
        change: withSign(points, `${formatNumber(Math.abs(points), this.locale, '1.1-1')} pp`), isUp: points >= 0,
      },
    ];
  }
}

function withSign(value: number, text: string): string {
  return `${value < 0 ? '−' : '+'}${text}`;
}
