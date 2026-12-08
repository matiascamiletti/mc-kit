import { DialogPosition } from "primeng/dialog";
import { MCConfigForm } from "./mc-config-form";

export class MCConfigModalForm extends MCConfigForm {
  title?: string;
  position?: DialogPosition;
  styleClass?: string;
  style?: any;
}
