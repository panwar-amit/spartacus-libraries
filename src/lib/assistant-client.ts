import { inject, Injectable } from '@angular/core';
import { OccEndpointsService } from '@spartacus/core';
import { AssistantEvent, AssistantRequest, SiteContext } from './shopping-assistant.model';

/** An answer that was refused before it began, with words for the customer. */
export class AssistantRefused extends Error {}

/** SAP Commerce has no assistant for this site, or not any more. */
export class AssistantMissing extends Error {}

/** The only place that calls the assistant's OCC services in SAP Commerce. Sends no cookie and no token: the assistant must not know who the customer is. */
@Injectable({ providedIn: 'root' })
export class AssistantClient {
  private readonly occ = inject(OccEndpointsService);

  /** The assistant's name, or undefined if SAP Commerce has none for the active site or does not answer. */
  async find(): Promise<string | undefined> {
    try {
      const answer = await fetch(this.occ.buildUrl('shoppingAssistant'), { credentials: 'omit' });
      return answer.ok ? (await answer.json()).name : undefined;
    } catch {
      return undefined;
    }
  }

  /** Sends a message or results, and gives the events while the answer is written. */
  async *ask(body: AssistantRequest, context: SiteContext, signal: AbortSignal): AsyncGenerator<AssistantEvent> {
    const queryParams = { lang: context.language, curr: context.currency };
    const answer = await fetch(this.occ.buildUrl('shoppingAssistantMessages', { queryParams }), {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
    if (answer.status === 404) {
      throw new AssistantMissing();
    }
    if (!answer.ok || !answer.body) {
      const problem = await answer.json().catch(() => ({}));
      throw new AssistantRefused(answer.status < 500 ? (problem.detail ?? '') : '');
    }
    const reader = answer.body.pipeThrough(new TextDecoderStream()).getReader();
    let rest = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        return;
      }
      const blocks = (rest + value).split('\n\n');
      rest = blocks.pop() ?? '';
      for (const block of blocks) {
        const event = readEvent(block);
        if (event) {
          yield event;
        }
      }
    }
  }
}

function readEvent(block: string): AssistantEvent | undefined {
  const lines = block.split('\n');
  const name = lines.find((l) => l.startsWith('event: '))?.slice(7);
  const data = lines.find((l) => l.startsWith('data: '))?.slice(6);
  return name && data ? ({ name, data: JSON.parse(data) } as AssistantEvent) : undefined;
}
