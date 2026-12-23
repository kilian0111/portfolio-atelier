/** Une frise : des étapes posées à l'échelle du temps. Les pages construites et le serveur dessinent la même. */
import { escapeHtml } from './html.ts';

export interface Span {
  readonly name: string;
  /** Une étape qui n'a jamais commencé n'a ni début ni durée. */
  readonly start?: number;
  readonly duration?: number;
  /** La durée, telle qu'elle s'écrit au bout de la ligne. */
  readonly text: string;
  /** Comment l'étape a fini : ce signe se dessine au bout de sa barre. */
  readonly end?: 'done' | 'failed';
}

/** En pour cent de la largeur : en dessous, une étape ne se verrait plus. */
const SMALLEST_VISIBLE = 0.6;

/** Une coche dans la barre, une croix juste après. */
const SIGNS = { done: 'M-12 6l3 3 5-6', failed: 'M5 2l8 8m0-8l-8 8' } as const;

export const lengthOf = (spans: readonly Span[]) =>
  Math.max(...spans.map(({ start = 0, duration = 0 }) => start + duration));

/** Les lignes d'une liste. Leur apparence est dans « styles/timeline.css ». */
export function renderTimeline(spans: readonly Span[], total = lengthOf(spans)): string {
  return spans
    .map((span) => {
      const bar = span.duration === undefined ? '' : drawBar(span, total);
      return (
        `<li><span>${escapeHtml(span.name)}</span><svg height="12" aria-hidden="true" focusable="false">` +
        `<line class="track" x2="100%" y1="6" y2="6"/>${bar}</svg>` +
        `<span class="time">${escapeHtml(span.text)}</span></li>`
      );
    })
    .join('');
}

function drawBar({ start = 0, duration = 0, end }: Span, total: number): string {
  const percent = (time: number) => (total === 0 ? 0 : (time / total) * 100);
  const width = Math.max(percent(duration), SMALLEST_VISIBLE);
  const x = Math.min(percent(start), 100 - width);
  const sign = end
    ? `<svg class="${end}" x="${round(x + width)}%" overflow="visible"><path d="${SIGNS[end]}"/></svg>`
    : '';
  return `<rect x="${round(x)}%" width="${round(width)}%" height="12"/>${sign}`;
}

const round = (percent: number) => Number(percent.toFixed(2));
