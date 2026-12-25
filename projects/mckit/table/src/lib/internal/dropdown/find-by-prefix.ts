/** Index of the first label that starts with `prefix`, looking from `start` on and then from the beginning. */
export function findByPrefix(labels: readonly string[], prefix: string, start = 0): number {
  const wanted = prefix.toLocaleLowerCase();
  const matches = labels.map(label => label.toLocaleLowerCase().startsWith(wanted));
  const next = matches.indexOf(true, start);
  return next === -1 ? matches.indexOf(true) : next;
}
