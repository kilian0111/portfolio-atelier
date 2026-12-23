/** Une coordonnée courte : au centième, un écart ne se voit plus. */
export function round(value: number): number {
  return Math.round(value * 100) / 100;
}
