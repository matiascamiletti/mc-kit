/** What `mc-select` gives when the user chooses another option. */
export interface MCSelectChangeEvent {
  /** The new value of the field. */
  readonly value: unknown;
}

/** What `mc-select` gives when the user writes in the search field of its list. */
export interface MCSelectFilterEvent {
  readonly filter: string;
}
