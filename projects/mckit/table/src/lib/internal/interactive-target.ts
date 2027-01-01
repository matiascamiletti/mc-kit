const CONTROL_TAGS: readonly string[] = ['INPUT', 'TEXTAREA', 'BUTTON', 'A'];
const CONTROL_CLASSES = '.p-button, .p-checkbox, .p-radiobutton';

/** True when the event comes from a control inside a row, so it must not select the row. */
export function isControlTarget(event: Event): boolean {
  const target = event.target as Element;
  return isControl(target) || isControl(target.parentElement) || target.closest(CONTROL_CLASSES) !== null;
}

/** True when the event comes from a control that has its own use for the Enter and Space keys. */
export function usesActivationKeys(event: Event): boolean {
  return isControlTarget(event) || (event.target as Element).nodeName === 'SELECT';
}

function isControl(element: Element | null): boolean {
  return !!element && CONTROL_TAGS.includes(element.nodeName);
}
