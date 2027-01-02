/** A question for the user, which `MCConfirmationService` asks. */
export interface MCConfirmation {
  /** The question. It can have HTML, which Angular sanitizes. */
  message?: string;
  /** Its title. */
  header?: string;
  /** Classes of the icon at the left of the message, for example `pi pi-exclamation-triangle`. */
  icon?: string;
  /** `Yes` by default. */
  acceptLabel?: string;
  /** `No` by default. */
  rejectLabel?: string;
  accept?: () => void;
  /** It is also called when the user closes the window, with its button or with Escape. */
  reject?: () => void;
}
