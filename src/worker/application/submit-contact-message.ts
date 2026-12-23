import { validateContactDraft, type ContactDraft, type FieldErrors } from '../domain/contact-message.ts';
import { inboxLimit } from '../domain/inbox-limit.ts';
import type { MessageRepository, Notifier } from './ports.ts';

export interface ContactSubmission extends ContactDraft {
  /** Contenu du champ piège, vide pour un humain. */
  readonly trap: string;
}

export type SubmissionOutcome =
  | { readonly status: 'accepted' }
  | { readonly status: 'trapped' }
  | { readonly status: 'full' }
  | { readonly status: 'rejected'; readonly errors: FieldErrors };

interface Dependencies {
  readonly messages: MessageRepository;
  readonly notifier: Notifier;
  readonly now: () => Date;
  readonly newId: () => string;
}

export async function submitContactMessage(
  { messages, notifier, now, newId }: Dependencies,
  submission: ContactSubmission,
): Promise<SubmissionOutcome> {
  // Signalé, et non ignoré : si un navigateur a rempli le piège tout seul, le visiteur doit le savoir.
  if (submission.trap !== '') return { status: 'trapped' };

  const validation = validateContactDraft(submission);
  if (!validation.ok) return { status: 'rejected', errors: validation.errors };

  const receivedAt = now();
  const saved = await messages.save({ ...validation.value, id: newId(), receivedAt }, inboxLimit(receivedAt));
  if (!saved) return { status: 'full' };

  notifier.messageReceived();
  return { status: 'accepted' };
}
