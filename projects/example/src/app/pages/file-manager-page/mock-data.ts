export interface FileItem {
  id: number;
  /** The folder where it is, or `null` for the first level. */
  parentId: number | null;
  name: string;
  isFolder: boolean;
  /** In bytes. The folders have the size of what is inside, so theirs is 0. */
  size: number;
  updatedAt: Date;
}

export interface FileKind {
  label: string;
  icon: string;
  extensions: readonly string[];
}

const KB = 1024;
const MB = KB * 1024;
const GB = MB * 1024;

/** The space of the account, in bytes. */
export const STORAGE_LIMIT = 10 * GB;

/** For the files that are not of any other kind. */
export const OTHER_KIND: FileKind = { label: 'Otros', icon: 'pi-box', extensions: [] };

export const FILE_KINDS: readonly FileKind[] = [
  { label: 'Documentos', icon: 'pi-file', extensions: ['pdf', 'doc', 'docx', 'txt', 'md', 'ppt', 'pptx'] },
  { label: 'Planillas', icon: 'pi-file-excel', extensions: ['xls', 'xlsx', 'csv'] },
  { label: 'Imágenes', icon: 'pi-image', extensions: ['png', 'jpg', 'jpeg', 'svg', 'gif', 'webp'] },
  { label: 'Videos', icon: 'pi-video', extensions: ['mp4', 'mov', 'webm'] },
  OTHER_KIND,
];

function folder(id: number, parentId: number | null, name: string, updatedAt: Date): FileItem {
  return { id, parentId, name, isFolder: true, size: 0, updatedAt };
}

function file(id: number, parentId: number | null, name: string, size: number, updatedAt: Date): FileItem {
  return { id, parentId, name, isFolder: false, size, updatedAt };
}

export const FILES: readonly FileItem[] = [
  folder(1, null, 'Clientes', new Date(2026, 11, 29, 16, 20)),
  folder(2, null, 'Diseño', new Date(2026, 11, 28, 11, 5)),
  folder(3, null, 'Facturación', new Date(2026, 11, 30, 9, 15)),
  folder(4, null, 'Videos', new Date(2026, 11, 18, 14, 40)),
  file(5, null, 'Plan anual 2027.pdf', 2.4 * MB, new Date(2026, 11, 30, 10, 12)),
  file(6, null, 'Presupuesto 2027.xlsx', 860 * KB, new Date(2026, 11, 29, 17, 45)),
  file(7, null, 'Reunión de equipo.docx', 124 * KB, new Date(2026, 11, 22, 12, 30)),
  file(8, null, 'Respaldo del sitio.zip', 1.2 * GB, new Date(2026, 11, 15, 3, 0)),

  folder(9, 1, 'Café Central', new Date(2026, 11, 29, 16, 20)),
  folder(10, 1, 'Grupo Delta', new Date(2026, 11, 27, 10, 0)),
  file(11, 1, 'Listado de clientes.csv', 340 * KB, new Date(2026, 11, 20, 9, 30)),
  file(12, 9, 'Contrato de renovación.pdf', 1.1 * MB, new Date(2026, 11, 29, 16, 20)),
  file(13, 9, 'Fachada del local.jpg', 4.8 * MB, new Date(2026, 10, 12, 15, 10)),
  file(14, 10, 'Propuesta de implementación.pptx', 18.5 * MB, new Date(2026, 11, 27, 10, 0)),

  file(15, 2, 'Logo de MC Kit.svg', 12 * KB, new Date(2026, 9, 5, 11, 0)),
  file(16, 2, 'Portada del sitio.png', 6.2 * MB, new Date(2026, 11, 28, 11, 5)),
  file(17, 2, 'Fotos del equipo.zip', 740 * MB, new Date(2026, 10, 30, 18, 25)),

  file(18, 3, 'Factura de noviembre.pdf', 210 * KB, new Date(2026, 10, 30, 8, 0)),
  file(19, 3, 'Factura de diciembre.pdf', 215 * KB, new Date(2026, 11, 30, 9, 15)),

  file(20, 4, 'Demo del producto.mp4', 2.1 * GB, new Date(2026, 11, 18, 14, 40)),
  file(21, 4, 'Entrevista a clientes.mov', 1.6 * GB, new Date(2026, 11, 10, 16, 0)),
];
