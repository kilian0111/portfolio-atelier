/** Parcourt côte à côte deux listes de même longueur. */
export function zip<A, B>(first: readonly A[], second: readonly B[]): (readonly [A, B])[] {
  return first.map((value, index) => [value, second[index] as B] as const);
}
