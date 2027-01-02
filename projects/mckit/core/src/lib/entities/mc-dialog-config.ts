import { Type } from '@angular/core';
import { MCDialogPosition } from './dialog-position';

/** How `MCDialogService` opens a dialog. The component inside can inject it. */
export class MCDialogConfig<DataType = any> {
  /** What the component inside needs. */
  data?: DataType;
  /** Its title. */
  header?: string;
  /** Any CSS width. Without it, the dialog is as wide as its content. */
  width?: string;
  /** Where it goes. In the center by default. */
  position?: MCDialogPosition;
  /** If the user can close it, with its button or with Escape. Not by default. */
  closable?: boolean;
  /** If a click outside closes it too, when it is closable. */
  dismissableMask?: boolean;
  /** Styles of the dialog. */
  style?: Record<string, any> | null;
  /** Classes of the dialog. */
  styleClass?: string;
  /** Components for its parts. They can inject the same as the one inside. */
  templates?: { footer?: Type<any> };
}
