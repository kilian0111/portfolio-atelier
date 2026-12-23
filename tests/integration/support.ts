import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import worker from '../../src/worker/index.ts';
import contactPage from './fixtures/contact.html?raw';
import neuronsPage from './fixtures/neurones.html?raw';
import offerPage from './fixtures/offre.html?raw';
import qubitPage from './fixtures/qubit.html?raw';
import requestPage from './fixtures/requete.html?raw';

export const ORIGIN = 'https://portfolio.example';

export const validForm = {
  name: 'Ada Lovelace',
  email: 'ada@example.org',
  message: 'Bonjour, votre plateforme de travaux pratiques m’intéresse.',
  website: '',
};

/** Les pages sont construites par Astro ; ici, seule compte la structure de leur formulaire. */
const PAGES: Partial<Record<string, string>> = {
  '/contact': contactPage,
  '/experiences/neurones': neuronsPage,
  '/experiences/qubit': qubitPage,
  '/experiences/requete': requestPage,
  '/offre': offerPage,
};

const assets: Fetcher = {
  fetch: (page) => {
    const { pathname } = new URL(page instanceof Request ? page.url : page);
    const html = PAGES[pathname];
    const headers = { 'Content-Type': 'text/html' };
    return Promise.resolve(new Response(html ?? 'Page introuvable', { status: html ? 200 : 404, headers }));
  },
  connect: () => {
    throw new Error('non utilisé');
  },
};

export async function send(request: Request, overrides: Partial<Env> = {}): Promise<Response> {
  const context = createExecutionContext();
  const response = await worker.fetch(request, { ...env, ASSETS: assets, ...overrides }, context);
  await waitOnExecutionContext(context);
  return response;
}

let lastVisitor = 0;

/** Un abonné différent (bloc /64) à chaque envoi : la limite de débit est par abonné. */
export function contactRequest(form: Record<string, string>, headers: Record<string, string> = {}): Request {
  lastVisitor += 1;
  return new Request(`${ORIGIN}/api/contact`, {
    method: 'POST',
    redirect: 'manual',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'CF-Connecting-IP': `2001:db8:0:${lastVisitor.toString(16)}::1`,
      Origin: ORIGIN,
      ...headers,
    },
    body: new URLSearchParams(form).toString(),
  });
}

export async function storedMessages(): Promise<Record<string, unknown>[]> {
  const { results } = await env.DB.prepare('SELECT * FROM contact_messages ORDER BY received_at').all();
  return results;
}

export async function clearMessages(): Promise<void> {
  await env.DB.prepare('DELETE FROM contact_messages').run();
}

export async function storeMessages(count: number, receivedAt: number): Promise<void> {
  const insert = env.DB.prepare(
    "INSERT INTO contact_messages VALUES (?1, 'Ada Lovelace', 'ada@example.org', 'Un message déjà reçu.', ?2)",
  );
  const date = new Date(receivedAt).toISOString();
  await env.DB.batch(Array.from({ length: count }, () => insert.bind(crypto.randomUUID(), date)));
}
