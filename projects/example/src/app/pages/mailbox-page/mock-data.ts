export interface Person {
  name: string;
  email: string;
  image?: string;
}

/** Where a mail is. */
export type MailLocation = 'inbox' | 'sent' | 'archive' | 'trash';

/** The starred ones are not in a place of their own: they come from all of them, except the trash. */
export type MailFolder = MailLocation | 'starred';

export interface Mail {
  id: number;
  location: MailLocation;
  from: Person;
  to: Person;
  subject: string;
  body: string;
  date: Date;
  isRead: boolean;
  isStarred: boolean;
}

export const FOLDERS: readonly { id: MailFolder; label: string; icon: string }[] = [
  { id: 'inbox', label: 'Recibidos', icon: 'pi-inbox' },
  { id: 'starred', label: 'Destacados', icon: 'pi-star' },
  { id: 'sent', label: 'Enviados', icon: 'pi-send' },
  { id: 'archive', label: 'Archivados', icon: 'pi-box' },
  { id: 'trash', label: 'Papelera', icon: 'pi-trash' },
];

/** The owner of the mailbox. */
export const ME: Person = { name: 'MC Kit', email: 'mckit@example.com' };

const AMY: Person = { name: 'Amy Elsner', email: 'amy@example.com', image: 'images/avatars/amyelsner.svg' };
const ANNA: Person = { name: 'Anna Fali', email: 'anna@example.com', image: 'images/avatars/annafali.svg' };
const BERNARDO: Person = { name: 'Bernardo Dominic', email: 'bernardo@example.com', image: 'images/avatars/bernardodominic.svg' };
const IONI: Person = { name: 'Ioni Bowcher', email: 'ioni@example.com', image: 'images/avatars/ionibowcher.svg' };
const XUXUE: Person = { name: 'Xuxue Feng', email: 'xuxue@example.com', image: 'images/avatars/xuxuefeng.svg' };
const BILLING: Person = { name: 'Facturación', email: 'facturacion@example.com' };

export const MAILS: readonly Mail[] = [
  {
    id: 1, location: 'inbox', from: AMY, to: ME, subject: 'Renovación anual de Café Central', date: new Date(2026, 11, 30, 9, 42), isRead: false, isStarred: true,
    body: 'Hola:\n\nCafé Central confirmó la renovación anual. Firman esta semana y quieren sumar dos sucursales a partir de febrero.\n\n¿Podés revisar las condiciones antes del viernes? Así les envío la versión final.\n\nGracias,\nAmy',
  },
  {
    id: 2, location: 'inbox', from: BERNARDO, to: ME, subject: 'Propuesta para Grupo Delta', date: new Date(2026, 11, 29, 17, 5), isRead: false, isStarred: false,
    body: 'Hola:\n\nTerminé la propuesta de implementación para Grupo Delta. Incluye tres etapas, con una entrega por mes, y la capacitación de su equipo.\n\nMe falta confirmar la fecha de inicio. ¿Te parece bien la segunda semana de enero?\n\nSaludos,\nBernardo',
  },
  {
    id: 3, location: 'inbox', from: XUXUE, to: ME, subject: 'Reunión con Logística Sur', date: new Date(2026, 11, 29, 11, 20), isRead: true, isStarred: false,
    body: 'Hola:\n\nAgendé la reunión con Logística Sur para el martes a las 10. Quieren ver el soporte extendido y los tiempos de respuesta.\n\nSi querés sumar un tema, respondeme este correo.\n\nXuxue',
  },
  {
    id: 4, location: 'inbox', from: BILLING, to: ME, subject: 'Tu factura de diciembre', date: new Date(2026, 11, 28, 8, 0), isRead: true, isStarred: false,
    body: 'Hola:\n\nLa factura de diciembre ya está disponible. El pago se hará de forma automática el 5 de enero.\n\nNo hace falta que hagas nada más.\n\nEquipo de Facturación',
  },
  {
    id: 5, location: 'inbox', from: IONI, to: ME, subject: 'Licencias de Estudio Norte', date: new Date(2026, 11, 26, 15, 33), isRead: true, isStarred: true,
    body: 'Hola:\n\nEstudio Norte pidió ampliar sus licencias de 20 a 35. Les pasé el precio actual y están de acuerdo.\n\n¿Les mantenemos el descuento del año pasado?\n\nIoni',
  },
  {
    id: 6, location: 'sent', from: ME, to: ANNA, subject: 'Migración de Farmacias Vida', date: new Date(2026, 11, 27, 10, 12), isRead: true, isStarred: false,
    body: 'Hola, Anna:\n\nLa migración de Farmacias Vida salió muy bien. Gracias por el trabajo de estas semanas.\n\n¿Armamos un resumen con lo que aprendimos para los próximos clientes?\n\nSaludos',
  },
  {
    id: 7, location: 'archive', from: ANNA, to: ME, subject: 'Informe de la migración', date: new Date(2026, 11, 20, 13, 50), isRead: true, isStarred: false,
    body: 'Hola:\n\nPasamos todos los datos de Farmacias Vida sin errores. El sistema anterior queda disponible hasta fin de mes, solo para consultas.\n\nAnna',
  },
  {
    id: 8, location: 'trash', from: BILLING, to: ME, subject: 'Recordatorio de pago de noviembre', date: new Date(2026, 11, 3, 8, 0), isRead: true, isStarred: false,
    body: 'Hola:\n\nTe recordamos que el pago de noviembre vence el 5 de diciembre. Si ya lo hiciste, no tengas en cuenta este correo.\n\nEquipo de Facturación',
  },
];
