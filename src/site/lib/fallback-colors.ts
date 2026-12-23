/**
 * Les couleurs du site portent deux valeurs, réunies par « light-dark() ». Un navigateur d'avant 2024
 * ne connaît pas cette fonction et perdrait toutes les couleurs : on lui répète donc les mêmes autrement.
 * Il voit un plan toujours clair, et des parties sous tension toujours sombres.
 */
const COLOR = String.raw`(?:[^(),]|\([^()]*\))+`;
const TWO_SIDED = new RegExp(String.raw`(--[\w-]+):\s*light-dark\((${COLOR}),\s*(${COLOR})\);`, 'g');

const declare = (colors: ReadonlyMap<string, string>) =>
  [...colors].map(([name, color]) => `${name}: ${color};`).join(' ');

export function withFallbackColors(css: string): string {
  const plan = new Map<string, string>();
  const powered = new Map<string, string>();
  for (const [, name = '', light = '', dark = ''] of css.matchAll(TWO_SIDED)) {
    // La page déclare ses couleurs avant celles des parties sous tension, qui les précisent.
    if (!plan.has(name)) plan.set(name, light);
    powered.set(name, dark);
  }
  if (plan.size === 0) return css;
  return `${css}
@supports not (color: light-dark(#000, #fff)) {
  :root { color-scheme: light; ${declare(plan)} }
  .powered { ${declare(powered)} }
}
`;
}
