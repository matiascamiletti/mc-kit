export type MCToastSeverity = 'success' | 'info' | 'warn' | 'error';

/** What `MCToastService` shows. */
export interface MCToastMessage {
  /** Its color and its icon: `info`, unless another one is chosen. */
  readonly severity?: MCToastSeverity;
  /** The title. */
  readonly summary?: string;
  /** The text below the title. */
  readonly detail?: string;
  /** How long it is shown, in milliseconds: 3000, unless another time is chosen. */
  readonly life?: number;
}
