export const CONTACT_GROUPS = ['Clientes', 'Equipo', 'Proveedores'] as const;
export type ContactGroup = typeof CONTACT_GROUPS[number];

export interface Contact {
  id: number;
  name: string;
  group: ContactGroup;
  company: string;
  position: string;
  email: string;
  phone: string;
  notes: string;
  isFavorite: boolean;
  image?: string;
}

export const CONTACTS: readonly Contact[] = [
  {
    id: 1, name: 'Amy Elsner', group: 'Equipo', company: 'MC Kit', position: 'Ejecutiva de cuentas', email: 'amy@example.com', phone: '+54 11 5555-0101',
    notes: 'Lleva la cuenta de Café Central.', isFavorite: true, image: 'images/avatars/amyelsner.svg',
  },
  {
    id: 2, name: 'Anna Fali', group: 'Equipo', company: 'MC Kit', position: 'Especialista en migraciones', email: 'anna@example.com', phone: '+54 11 5555-0102',
    notes: '', isFavorite: false, image: 'images/avatars/annafali.svg',
  },
  {
    id: 3, name: 'Asiya Javayant', group: 'Proveedores', company: 'Imprenta Central', position: 'Ventas', email: 'asiya@example.com', phone: '+54 11 5555-0103',
    notes: 'Pedir los presupuestos con una semana de anticipación.', isFavorite: false, image: 'images/avatars/asiyajavayant.svg',
  },
  {
    id: 4, name: 'Bernardo Dominic', group: 'Equipo', company: 'MC Kit', position: 'Consultor', email: 'bernardo@example.com', phone: '+54 11 5555-0104',
    notes: 'Prepara la propuesta para Grupo Delta.', isFavorite: false, image: 'images/avatars/bernardodominic.svg',
  },
  {
    id: 5, name: 'Elwin Sharvill', group: 'Clientes', company: 'Grupo Delta', position: 'Director de operaciones', email: 'elwin@example.com', phone: '+54 341 555-0105',
    notes: 'Prefiere las reuniones por la mañana.\nQuiere empezar la implementación en enero.', isFavorite: true, image: 'images/avatars/elwinsharvill.svg',
  },
  {
    id: 6, name: 'Ioni Bowcher', group: 'Equipo', company: 'MC Kit', position: 'Ejecutiva de cuentas', email: 'ioni@example.com', phone: '+54 11 5555-0106',
    notes: '', isFavorite: false, image: 'images/avatars/ionibowcher.svg',
  },
  {
    id: 7, name: 'Lucía Núñez', group: 'Clientes', company: 'Café Central', position: 'Gerente general', email: 'lucia@example.com', phone: '+54 11 5555-0107',
    notes: 'Suma dos sucursales a partir de febrero.', isFavorite: true,
  },
  {
    id: 8, name: 'Martín Álvarez', group: 'Clientes', company: 'Logística Sur', position: 'Jefe de sistemas', email: 'martin@example.com', phone: '+54 291 555-0108',
    notes: '', isFavorite: false,
  },
  {
    id: 9, name: 'Soporte de hosting', group: 'Proveedores', company: 'Nube Sur', position: '', email: 'soporte@example.com', phone: '',
    notes: 'Responden solo por correo.', isFavorite: false,
  },
  {
    id: 10, name: 'Xuxue Feng', group: 'Equipo', company: 'MC Kit', position: 'Soporte', email: 'xuxue@example.com', phone: '+54 11 5555-0110',
    notes: '', isFavorite: false, image: 'images/avatars/xuxuefeng.svg',
  },
];
