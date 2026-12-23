import type { Span } from '../../shared/timeline.ts';

interface Step {
  readonly name: string;
  readonly seconds: number;
}

/** Durées relevées sur la chaîne de livraison de Scrolly, vers la préproduction. */
export const SCROLLY_PIPELINE = [
  { name: 'pull', seconds: 37 },
  { name: 'build', seconds: 132 },
  { name: 'test', seconds: 30 },
  { name: 'lint', seconds: 24 },
  { name: 'migration', seconds: 23 },
  { name: 'deploy', seconds: 18 },
] as const satisfies readonly Step[];

/** Le test de charge de son API : des visiteurs de plus en plus nombreux, pendant une minute. */
export const SCROLLY_LOAD_TEST = { from: 5, to: 30, seconds: 60, requests: 1050 } as const;

/** La même livraison, deux fois : quand tout passe, puis quand un test échoue et arrête tout. */
export function replayPipeline(steps: readonly Step[]): readonly [passed: Span[], failed: Span[]] {
  const passed = steps.map(({ name, seconds }, index): Span => ({
    name,
    start: steps.slice(0, index).reduce((sum, step) => sum + step.seconds, 0),
    duration: seconds,
    text: describeDuration(seconds),
    end: 'done',
  }));
  const failure = steps.findIndex(({ name }) => name === 'test');
  const failed = passed.map((span, index): Span => {
    if (index > failure) return { name: span.name, text: 'non lancée' };
    return index === failure ? { ...span, end: 'failed' } : span;
  });
  return [passed, failed];
}

export function describeDuration(seconds: number): string {
  return seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60}`;
}
