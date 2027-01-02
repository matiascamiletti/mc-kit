/** Without accents or capital letters, so "reunion" finds "Reunión". */
export function normalize(text: string): string {
  return text.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}
