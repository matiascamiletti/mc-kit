export interface MonthSummary {
  month: string;
  sales: number;
  activeClients: number;
  /** Opportunities created in the month. */
  opportunities: number;
  /** How many of them were won. */
  won: number;
}

export type OpportunityStatus = 'won' | 'open' | 'lost';

export interface Opportunity {
  name: string;
  client: string;
  owner: string;
  amount: number;
  status: OpportunityStatus;
}

export const YEAR = 2026;

export const MONTHS: readonly MonthSummary[] = [
  { month: 'Ene', sales: 42300, activeClients: 812, opportunities: 96, won: 24 },
  { month: 'Feb', sales: 45100, activeClients: 830, opportunities: 102, won: 27 },
  { month: 'Mar', sales: 51800, activeClients: 861, opportunities: 118, won: 33 },
  { month: 'Abr', sales: 48600, activeClients: 874, opportunities: 109, won: 29 },
  { month: 'May', sales: 55200, activeClients: 902, opportunities: 121, won: 35 },
  { month: 'Jun', sales: 60400, activeClients: 941, opportunities: 130, won: 39 },
  { month: 'Jul', sales: 57900, activeClients: 958, opportunities: 124, won: 36 },
  { month: 'Ago', sales: 63700, activeClients: 987, opportunities: 137, won: 42 },
  { month: 'Sep', sales: 69500, activeClients: 1034, opportunities: 145, won: 46 },
  { month: 'Oct', sales: 66800, activeClients: 1058, opportunities: 141, won: 44 },
  { month: 'Nov', sales: 74200, activeClients: 1102, opportunities: 150, won: 51 },
  { month: 'Dic', sales: 81600, activeClients: 1168, opportunities: 168, won: 54 },
];

export const GOALS = [
  { label: 'Ventas del año', value: MONTHS.reduce((total, month) => total + month.sales, 0), target: 800000, isCurrency: true },
  { label: 'Clientes activos', value: MONTHS[MONTHS.length - 1].activeClients, target: 1250, isCurrency: false },
  { label: 'Oportunidades ganadas', value: MONTHS.reduce((total, month) => total + month.won, 0), target: 600, isCurrency: false },
];

export const STAGES = [
  { label: 'Contacto', count: 64 },
  { label: 'Calificación', count: 41 },
  { label: 'Propuesta', count: 27 },
  { label: 'Negociación', count: 15 },
  { label: 'Cierre', count: 8 },
];

export const ACTIVITIES = [
  { person: 'Amy Elsner', image: 'images/avatars/amyelsner.svg', action: 'ganó la oportunidad Renovación anual', time: 'Hace 12 min' },
  { person: 'Bernardo Dominic', image: 'images/avatars/bernardodominic.svg', action: 'envió una propuesta a Grupo Delta', time: 'Hace 48 min' },
  { person: 'Ioni Bowcher', image: 'images/avatars/ionibowcher.svg', action: 'agregó un cliente nuevo: Estudio Norte', time: 'Hace 2 h' },
  { person: 'Xuxue Feng', image: 'images/avatars/xuxuefeng.svg', action: 'agendó una reunión con Logística Sur', time: 'Ayer' },
];

export const OPPORTUNITIES: Opportunity[] = [
  { name: 'Renovación anual', client: 'Café Central', owner: 'Amy Elsner', amount: 12400, status: 'won' },
  { name: 'Implementación inicial', client: 'Grupo Delta', owner: 'Bernardo Dominic', amount: 28900, status: 'open' },
  { name: 'Ampliación de licencias', client: 'Estudio Norte', owner: 'Ioni Bowcher', amount: 7600, status: 'open' },
  { name: 'Soporte extendido', client: 'Logística Sur', owner: 'Xuxue Feng', amount: 5300, status: 'lost' },
  { name: 'Migración de datos', client: 'Farmacias Vida', owner: 'Anna Fali', amount: 16800, status: 'won' },
];
