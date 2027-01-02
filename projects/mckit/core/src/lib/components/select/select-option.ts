/** An option of the list, with what is shown and what the form gets. */
export interface SelectOption {
  readonly label: string;
  readonly value: unknown;
  readonly isDisabled: boolean;
  /** The option as the application gave it. */
  readonly source?: unknown;
  /** Title of its group. */
  readonly group?: string;
  /** Texts to look for it, if they are not just its label. */
  readonly searchTexts?: readonly string[];
}

export const NO_OPTION = -1;

/** `label` and `value` are the properties of `option` with its text and its value. They may be paths, like `user.name`. */
export function toSelectOption(option: unknown, label?: string, value?: string): SelectOption {
  return {
    label: optionLabel(option, label),
    // A plain `{ label, value }` needs no configuration.
    value: value ? read(option, value) : label ? option : own(option, 'value'),
    isDisabled: !!read(option, 'disabled'),
  };
}

export function optionLabel(option: unknown, label?: string): string {
  const text = label ? read(option, label) : own(option, 'label');
  return text == null ? '' : String(text);
}

/** The options that have the text that the user is looking for. */
export function searchOptions(options: readonly SelectOption[], text: string): readonly SelectOption[] {
  const wanted = simplify(text.trim());
  return wanted ? options.filter(({ label, searchTexts = [label] }) => searchTexts.some(text => simplify(text).includes(wanted))) : options;
}

/** First option that can be chosen, from `index` on or, with a `step` of `-1`, from `index` back. */
export function findEnabled(options: readonly SelectOption[], index: number, step: 1 | -1): number {
  for (let i = index; i in options; i += step) {
    if (!options[i].isDisabled) return i;
  }
  return NO_OPTION;
}

/** The option with that label or, if there is none, the first one that starts with it. */
export function findByText(options: readonly SelectOption[], text: string): number {
  const wanted = text.toLocaleLowerCase();
  const labels = options.map(({ label, isDisabled }) => isDisabled ? undefined : label.toLocaleLowerCase());
  const exact = labels.indexOf(wanted);
  return exact === NO_OPTION ? labels.findIndex(label => label?.startsWith(wanted)) : exact;
}

/** Without accents or capital letters. */
function simplify(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase();
}

/** The property of the option or, if it is not there, the option itself. */
function own(option: unknown, key: string): unknown {
  const value = property(option, key);
  return value === undefined ? option : value;
}

function read(source: unknown, path: string): unknown {
  return property(source, path) ?? path.split('.').reduce(property, source);
}

function property(source: unknown, key: string): unknown {
  return typeof source === 'object' && source !== null ? (source as Record<string, unknown>)[key] : undefined;
}
