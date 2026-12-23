/** Sous ce seuil, une barre ne se verrait plus. */
const SMALLEST_VISIBLE_PERCENT = 0.5;

/** Largeurs des barres d'un graphique, toutes à la même échelle depuis zéro. */
export function barWidths(values: readonly number[]): string[] {
  const largest = Math.max(...values);
  return values.map((value) => {
    const percent = Math.max((value / largest) * 100, SMALLEST_VISIBLE_PERCENT);
    return `${Number(percent.toFixed(2))}%`;
  });
}
