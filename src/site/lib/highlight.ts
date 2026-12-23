/** Colore un extrait de code à la construction du site : le visiteur ne reçoit que du HTML. */
import { escapeHtml } from '../../shared/html.ts';

export type Language = 'ts' | 'yaml';

const STRINGS = String.raw`(?<string>'[^'\n]*'|"[^"\n]*"|${'`[^`]*`'})`;

/** Dans cet ordre : un commentaire ou un mot du langage écrit dans un texte n'en est pas un. */
const TOKENS: Readonly<Record<Language, RegExp>> = {
  ts: new RegExp(
    String.raw`${STRINGS}|(?<comment>\/\/.*|\/\*[\s\S]*?\*\/)|\b(?<keyword>async|await|const|export|for|from|function|if|import|new|of|return)\b`,
    'g',
  ),
  yaml: new RegExp(String.raw`${STRINGS}|(?<comment>#.*)|(?<=^\s*(?:- )?)(?<keyword>[\w-]+)(?=:)`, 'gm'),
};

export function highlight(code: string, language: Language): string {
  let html = '';
  let end = 0;
  for (const token of code.matchAll(TOKENS[language])) {
    html += escapeHtml(code.slice(end, token.index)) + mark(token[0], token.groups);
    end = token.index + token[0].length;
  }
  return html + escapeHtml(code.slice(end));
}

function mark(text: string, kinds: Partial<Record<string, string>> = {}): string {
  if (kinds['keyword']) return `<b>${text}</b>`;
  return `<span class="${kinds['comment'] ? 'comment' : 'string'}">${escapeHtml(text)}</span>`;
}
