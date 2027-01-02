/** What `mc-multi-select` gives when the user changes what is selected. */
export interface MCMultiSelectChangeEvent {
  /** The new value of the field: what is selected, or `null` when the user clears it. */
  // The values are the ones of the application, which knows their type.
  readonly value: any;
  /** The option that the user picked, whole. It is not there when they are several at once. */
  readonly itemValue?: any;
}

/** A group of options of `mc-multi-select`. */
export interface MCMultiSelectGroup {
  readonly label: string;
  readonly items: readonly unknown[];
}
