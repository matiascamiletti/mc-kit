import {
  afterNextRender, ChangeDetectionStrategy, Component, computed, inject, Injector, input, numberAttribute, signal,
} from '@angular/core';
import { addDays, addMonths, CalendarDate, daysInMonth, fromLocalDate, isSameDay, today, toUtcDate, weeksOfMonth } from '../../helpers/calendar-date.helper';
import { DateText } from '../../helpers/date-text.helper';
import { tabbableElements } from '../../helpers/tabbable.helper';
import { FieldPanelBase } from '../field-panel/field-panel-base';

const DEFAULT_FORMAT = 'mm/dd/yy';
const YEARS_PER_PAGE = 10;

/** What the panel shows to choose from. */
type CalendarView = 'days' | 'months' | 'years';

/** A month or a year to choose. */
interface CalendarOption {
  readonly date: CalendarDate;
  readonly label: string;
  readonly isSelected: boolean;
  readonly isActive: boolean;
}

interface CalendarDay extends CalendarOption {
  /** For screen readers. */
  readonly name: string;
  readonly isToday: boolean;
  /** The days of other months fill the weeks, but they cannot be chosen. */
  readonly isOtherMonth: boolean;
}

/** In each view: how many months the buttons of the header move, and how many cells a row has. */
const VIEWS = {
  days: { page: 1, columns: 7, step: 0, label: 'month' },
  months: { page: 12, columns: 3, step: 1, label: 'year' },
  years: { page: 12 * YEARS_PER_PAGE, columns: 2, step: 12, label: 'decade' },
} as const;

let lastId = 0;

/**
 * A date for Angular forms, which is written or chosen in a calendar. The form gets a text with the format of the field, or
 * `null`. The calendar opens with the focus and goes in the body, so nothing cuts it off. The focus stays in the field until
 * the down arrow takes it to the calendar.
 */
@Component({
  selector: 'mc-date-picker',
  templateUrl: './date-picker.component.html',
  styleUrl: './date-picker.component.css',
  // The form does not notify when its control becomes invalid or dirty, so it is read in each check.
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { class: 'mc-date-picker' },
})
export class MCDatePickerComponent extends FieldPanelBase {
  /** With the codes of PrimeNG: in `dd/mm/yy`, `yy` is the year with four digits. */
  readonly dateFormat = input(DEFAULT_FORMAT, { transform: (format: string | null | undefined) => format || DEFAULT_FORMAT });
  /** Language of the names of the months and of the days, also in the text. */
  readonly locale = input('en-US', { transform: (locale: string | null | undefined) => locale || 'en-US' });
  /** From 0, for Sunday, to 6. */
  readonly firstDayOfWeek = input(0, { transform: (day: unknown) => numberAttribute(day, 0) });

  protected override readonly keepsSide = true;
  protected readonly panelId = `mc-date-picker-panel-${++lastId}`;
  protected readonly view = signal<CalendarView>('days');
  protected readonly text = computed(() => this.typed() ?? this.textOfValue());
  protected readonly monthName = computed(() => this.dateText().monthNames[this.active().month - 1]);
  protected readonly year = computed(() => this.active().year);
  protected readonly decade = computed(() => this.year() - this.year() % YEARS_PER_PAGE);
  protected readonly page = computed(() => VIEWS[this.view()].label);
  protected readonly weekdays = computed(() => {
    const { dayNames, shortDayNames } = this.dateText();
    return Array.from({ length: 7 }, (_, index) => {
      const day = (index + this.firstDayOfWeek()) % 7;
      return { name: dayNames[day], label: shortDayNames[day].slice(0, 2) };
    });
  });
  protected readonly weeks = computed(() => {
    const now = today();
    return weeksOfMonth(this.active(), this.firstDayOfWeek()).map(week => week.map((date): CalendarDay => ({
      ...this.toOption(date, String(date.day), isSameDay),
      name: this.dayName().format(toUtcDate(date)),
      isToday: isSameDay(date, now),
      isOtherMonth: date.month !== this.active().month,
    })));
  });
  protected readonly months = computed(() => this.dateText().shortMonthNames.map((label, index) =>
    this.toOption(addMonths(this.active(), index + 1 - this.active().month), label, (a, b) => a.year === b.year && a.month === b.month)));
  protected readonly years = computed(() => Array.from({ length: YEARS_PER_PAGE }, (_, index) => {
    const year = this.decade() + index;
    return this.toOption(addMonths(this.active(), (year - this.year()) * 12), String(year), (a, b) => a.year === b.year);
  }));

  private readonly injector = inject(Injector);
  /** What the user is writing, until they leave the field. */
  private readonly typed = signal<string | undefined>(undefined);
  /** The day that gets the focus. The panel shows its month. */
  private readonly active = signal<CalendarDate>(today(), { equal: isSameDay });
  private readonly dateText = computed(() => new DateText(this.dateFormat(), this.locale()));
  private readonly dayName = computed(() =>
    new Intl.DateTimeFormat(this.locale(), { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }));
  private readonly selected = computed(() => {
    const value = this.value();
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : fromLocalDate(value);
    return typeof value === 'string' ? this.dateText().parse(value) : undefined;
  });
  /** A value that is not a date with this format is shown as it is, and stays in the form until the user changes it. */
  private readonly textOfValue = computed(() => {
    const [value, selected] = [this.value(), this.selected()];
    return selected ? this.dateText().format(selected) : value == null ? '' : String(value);
  });

  override writeValue(value: unknown): void {
    super.writeValue(value);
    this.typed.set(undefined);
    this.active.set(this.selected() ?? today());
  }

  protected override panelContent(): unknown {
    return [this.view(), this.weeks()];
  }

  protected open(): void {
    if (this.isOpen() || this.isDisabled()) return;
    this.active.set(this.selected() ?? today());
    this.view.set('days');
    this.isOpen.set(true);
  }

  protected toggle(): void {
    if (this.isDisabled()) return;
    if (this.isOpen()) {
      this.close();
    } else {
      this.focusField();
      this.open();
    }
  }

  protected onInput(text: string): void {
    const date = this.dateText().parse(text);
    this.typed.set(text);
    this.change(date);
    if (!date) return;
    this.active.set(date);
    this.view.set('days');
  }

  protected override onBlur(): void {
    this.typed.set(undefined);
    super.onBlur();
  }

  protected onFieldKeydown(event: KeyboardEvent): void {
    if (event.isComposing) return;
    switch (event.key) {
      case 'ArrowDown':
        this.open();
        this.focusActive();
        break;
      case 'Enter':
      case 'Escape':
        // When it is closed, they are for what is around the field, like a form or a dialog.
        if (!this.isOpen()) return;
        this.close();
        break;
      case 'Tab':
        // The browser goes on from the field.
        this.close();
        return;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  protected onPanelKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') this.close();
    else if (event.key === 'Tab') this.moveFocus(event.target, event.shiftKey ? -1 : 1);
    else if (!this.onCellKey(event)) return;
    event.preventDefault();
    event.stopPropagation();
  }

  /** A click in what is not a button does not take the focus from where it is. */
  protected onPanelMousedown(event: Event): void {
    if (!(event.target as Element).closest('button')) event.preventDefault();
  }

  protected movePage(step: 1 | -1, button: HTMLElement): void {
    this.active.update(date => addMonths(date, step * VIEWS[this.view()].page));
    // Safari does not focus the buttons that are clicked.
    button.focus({ preventScroll: true });
  }

  /** The button that was clicked may no longer be there, so the focus goes to what there is to choose. */
  protected show(view: CalendarView, date?: CalendarDate): void {
    if (date) this.active.set(date);
    this.view.set(view);
    this.focusActive();
  }

  protected chooseDay(date: CalendarDate): void {
    this.typed.set(undefined);
    this.change(date);
    this.focusField();
    this.close();
  }

  /** Returns if the key was used. */
  private onCellKey({ key, target }: KeyboardEvent): boolean {
    if (!(target as Element).closest('.mc-date-picker-cell')) return false;
    const date = this.nextActive(key, this.active());
    if (!date) return false;
    this.active.set(date);
    this.focusActive();
    return true;
  }

  private nextActive(key: string, date: CalendarDate): CalendarDate | undefined {
    const view = this.view();
    const { columns, step } = VIEWS[view];
    const move = (cells: number) => view === 'days' ? addDays(date, cells) : addMonths(date, cells * step);
    switch (key) {
      case 'ArrowLeft':
        return move(-1);
      case 'ArrowRight':
        return move(1);
      case 'ArrowUp':
      case 'ArrowDown': {
        const isDown = key === 'ArrowDown';
        const next = move(isDown ? columns : -columns);
        if (view === 'months') return next.year === date.year ? next : date;
        if (view === 'years') return Math.floor(next.year / YEARS_PER_PAGE) === Math.floor(date.year / YEARS_PER_PAGE) ? next : date;
        // Out of the month, it goes to the nearest day of the other one.
        return next.month === date.month ? next : { ...next, day: isDown ? 1 : daysInMonth(next) };
      }
    }
    if (view !== 'days') return undefined;
    switch (key) {
      case 'PageUp':
        return addMonths(date, -1);
      case 'PageDown':
        return addMonths(date, 1);
      case 'Home':
        return { ...date, day: 1 };
      case 'End':
        return { ...date, day: daysInMonth(date) };
    }
    return undefined;
  }

  /** The focus goes around the panel. */
  private moveFocus(from: EventTarget | null, step: 1 | -1): void {
    const stops = tabbableElements(this.panel()!.nativeElement);
    const index = stops.findIndex(stop => stop === from);
    stops.at((index + step) % stops.length)?.focus({ preventScroll: true });
  }

  /** When it is in the page: the panel may have to open first, or to change. */
  private focusActive(): void {
    afterNextRender(() => {
      this.panel()?.nativeElement.querySelector<HTMLElement>('.mc-date-picker-cell[tabindex="0"]')?.focus({ preventScroll: true });
    }, { injector: this.injector });
  }

  private change(date: CalendarDate | undefined): void {
    const value = date ? this.dateText().format(date) : null;
    this.value.set(value);
    this.notifyChange(value);
  }

  private toOption(date: CalendarDate, label: string, isSame: (a: CalendarDate, b: CalendarDate) => boolean): CalendarOption {
    const selected = this.selected();
    return { date, label, isSelected: !!selected && isSame(date, selected), isActive: isSame(date, this.active()) };
  }
}
