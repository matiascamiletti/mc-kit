import { MCDialogPosition } from "@mckit/core";
import { MCConfigForm } from "./mc-config-form";

export class MCConfigModalForm extends MCConfigForm {
  title?: string;
  position?: MCDialogPosition;
  styleClass?: string;
  style?: any;
}
