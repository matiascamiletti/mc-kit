export const CATEGORIES = ['Trabajo', 'Reuniones', 'Ideas', 'Personal'] as const;

export type NoteCategory = typeof CATEGORIES[number];

export interface Note {
  id: number;
  title: string;
  content: string;
  category: NoteCategory;
  isPinned: boolean;
  updatedAt: Date;
}

export const NOTES: readonly Note[] = [
  {
    id: 1, title: 'Prioridades de enero', category: 'Trabajo', isPinned: true, updatedAt: new Date(2026, 11, 30, 9, 15),
    content: '1. Cerrar la propuesta de Grupo Delta.\n2. Renovar las licencias de Estudio Norte.\n3. Publicar el informe anual.',
  },
  {
    id: 2, title: 'Reunión con Logística Sur', category: 'Reuniones', isPinned: false, updatedAt: new Date(2026, 11, 29, 16, 40),
    content: 'Piden soporte extendido durante la temporada alta. Enviar los costos antes del viernes y coordinar una demo con su equipo.',
  },
  {
    id: 3, title: 'Mejoras para el onboarding', category: 'Ideas', isPinned: false, updatedAt: new Date(2026, 11, 28, 11, 5),
    content: 'Una lista corta de tareas en el primer ingreso, con el progreso a la vista. Probarla primero con los clientes nuevos.',
  },
  {
    id: 4, title: 'Libros pendientes', category: 'Personal', isPinned: false, updatedAt: new Date(2026, 11, 26, 20, 30),
    content: 'Terminar el de diseño de interfaces y empezar el de negociación que recomendó Amy.',
  },
  {
    id: 5, title: 'Revisión trimestral', category: 'Reuniones', isPinned: false, updatedAt: new Date(2026, 11, 22, 10, 0),
    content: 'Las ventas crecieron en diciembre, pero bajó la conversión. Revisar la etapa de propuesta con Bernardo.',
  },
  {
    id: 6, title: 'Plantillas de propuestas', category: 'Ideas', isPinned: false, updatedAt: new Date(2026, 11, 18, 14, 20),
    content: 'Armar una plantilla por tipo de cliente para responder más rápido.',
  },
];
