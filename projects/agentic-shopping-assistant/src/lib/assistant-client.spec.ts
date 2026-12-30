import { TestBed } from '@angular/core/testing';
import { OccEndpointsService } from '@spartacus/core';
import { AssistantClient, AssistantMissing, AssistantRefused } from './assistant-client';
import { AssistantEvent, AssistantRequest } from './shopping-assistant.model';

const body: AssistantRequest = { message: 'Hi', place: { signedIn: false } };

async function all(events: AsyncGenerator<AssistantEvent>): Promise<AssistantEvent[]> {
  const list = [];
  for await (const event of events) {
    list.push(event);
  }
  return list;
}

describe('AssistantClient', () => {
  let client: AssistantClient;
  const ask = () => all(client.ask(body, { language: 'de', currency: 'USD' }, new AbortController().signal));

  beforeEach(() => {
    const occ: Pick<OccEndpointsService, 'buildUrl'> = {
      buildUrl: (endpoint, attributes) => `https://shop.example/${endpoint}?${new URLSearchParams(attributes?.queryParams as Record<string, string>)}`,
    };
    TestBed.configureTestingModule({ providers: [{ provide: OccEndpointsService, useValue: occ }] });
    client = TestBed.inject(AssistantClient);
  });

  it('reads events that arrive in pieces, also in the middle of a letter', async () => {
    const bytes = new TextEncoder().encode('event: text\ndata: {"text":"Grüße"}\n\n: still here\n\nevent: end\ndata: {"conversation":"c","waiting":false}\n\n');
    const stream = new ReadableStream({
      start(c) {
        bytes.forEach((b) => c.enqueue(new Uint8Array([b])));
        c.close();
      },
    });
    const call = spyOn(window, 'fetch').and.resolveTo(new Response(stream));
    expect(await ask()).toEqual([
      { name: 'text', data: { text: 'Grüße' } },
      { name: 'end', data: { conversation: 'c', waiting: false } },
    ]);
    const [address, options] = call.calls.mostRecent().args;
    expect(address).toBe('https://shop.example/shoppingAssistantMessages?lang=de&curr=USD');
    expect(options?.credentials).toBe('omit');
    expect(Object.keys(options?.headers ?? {})).toEqual(['Content-Type']); // no token of the customer
  });

  it('gives the reason of a refusal, but no inner details of a broken server', async () => {
    spyOn(window, 'fetch').and.returnValues(
      Promise.resolve(new Response('{"detail":"Slow down"}', { status: 429 })),
      Promise.resolve(new Response('{"detail":"secret"}', { status: 503 })),
    );
    await expectAsync(ask()).toBeRejectedWith(new AssistantRefused('Slow down'));
    await expectAsync(ask()).toBeRejectedWith(new AssistantRefused(''));
  });

  it('says that the assistant is gone, which is no refusal', async () => {
    spyOn(window, 'fetch').and.resolveTo(new Response('Service not found', { status: 404 }));
    await expectAsync(ask()).toBeRejectedWith(new AssistantMissing());
  });

  it('finds an assistant only where SAP Commerce offers one', async () => {
    const call = spyOn(window, 'fetch').and.returnValues(
      Promise.resolve(new Response('{"name":"Helper"}')),
      Promise.resolve(new Response('Service not found', { status: 404 })), // the easy extension is not installed
      Promise.reject(new TypeError('no network')),
    );
    expect(await client.find()).toBe('Helper');
    expect(await client.find()).toBeUndefined();
    expect(await client.find()).toBeUndefined();
    expect(call).toHaveBeenCalledTimes(3);
  });
});
