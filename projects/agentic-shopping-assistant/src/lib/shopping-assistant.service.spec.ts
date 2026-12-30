import { TestBed } from '@angular/core/testing';
import { AuthService, BaseSiteService, CurrencyService, LanguageService, RoutingService } from '@spartacus/core';
import { BehaviorSubject, of } from 'rxjs';
import { AssistantActions } from './assistant-actions';
import { AssistantClient, AssistantMissing, AssistantRefused } from './assistant-client';
import { ShoppingAssistantConfig } from './shopping-assistant.config';
import { AssistantEvent, AssistantRequest } from './shopping-assistant.model';
import { ShoppingAssistantService } from './shopping-assistant.service';

const text = (t: string): AssistantEvent => ({ name: 'text', data: { text: t } });
const end = (conversation: string, waiting = false): AssistantEvent => ({ name: 'end', data: { conversation, waiting } });

describe('ShoppingAssistantService', () => {
  let answers: (AssistantEvent[] | Error)[];
  let asked: AssistantRequest[];
  let signedIn: BehaviorSubject<boolean>;
  let actions: jasmine.SpyObj<AssistantActions>;

  function create(site = 'shop'): ShoppingAssistantService {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: ShoppingAssistantConfig, useValue: { shoppingAssistant: { locales: { uk: { en: 'en-GB' }, india: { en: 'en-IN' } }, spoken: { india: ['en', 'hi'] } } } },
        {
          provide: AssistantClient,
          useValue: {
            find: async () => (site === 'other' ? undefined : 'Helper'),
            ask: async function* (body: AssistantRequest) {
              asked.push(structuredClone(body));
              const answer = answers.shift() ?? [];
              if (answer instanceof Error) {
                throw answer;
              }
              yield* answer;
            },
          },
        },
        { provide: AssistantActions, useValue: actions },
        { provide: RoutingService, useValue: { getRouterState: () => of({ state: { params: { productCode: '7' } } }) } },
        { provide: AuthService, useValue: { isUserLoggedIn: () => signedIn } },
        { provide: BaseSiteService, useValue: { getActive: () => of(site) } },
        { provide: LanguageService, useValue: { getActive: () => of('en') } },
        { provide: CurrencyService, useValue: { getActive: () => of('USD') } },
      ],
    });
    const service = TestBed.inject(ShoppingAssistantService);
    service.start();
    return service;
  }

  beforeEach(() => {
    sessionStorage.clear();
    answers = [];
    asked = [];
    signedIn = new BehaviorSubject(false);
    actions = jasmine.createSpyObj('AssistantActions', ['run']);
  });

  it('has no name where the site has no assistant', async () => {
    const service = create('other');
    await Promise.resolve();
    expect(service.name()).toBeUndefined();
  });

  it('knows the region of the page for the voice', () => {
    expect(create().locales()).toEqual(['en-US']);
    expect(create('uk').locales()).toEqual(['en-GB']);
  });

  it('starts at the microphone with the language of the page and goes round', () => {
    const service = create('india');
    expect(service.locales()).toEqual(['en-IN', 'hi-IN']);
    const heard = [service.spoken()];
    for (let i = 0; i < 2; i++) {
      service.speakNext();
      heard.push(service.spoken());
    }
    expect(heard).toEqual(['en-IN', 'hi-IN', 'en-IN']);
  });

  it('joins the pieces of an answer and sends the conversation next time', async () => {
    const service = create();
    answers = [[text('Hel'), text('lo'), end('c1')], [end('c2')]];
    await service.send(' Hi ');
    await service.send('More');
    expect(service.entries().slice(0, 2)).toEqual([
      { kind: 'customer', text: 'Hi' },
      { kind: 'assistant', text: 'Hello' },
    ]);
    expect(asked[0]).toEqual(jasmine.objectContaining({ message: 'Hi', place: jasmine.objectContaining({ sku: '7', signedIn: false }) }));
    expect(asked[1].conversation).toBe('c1');
  });

  it('does what the assistant asks for and tells it the result', async () => {
    const service = create();
    actions.run.and.resolveTo({ result: { ok: true, data: { added: 1 } }, entry: { kind: 'done', key: 'added' } });
    answers = [[{ name: 'action', data: { id: 'x', name: 'add_to_cart', arguments: { sku: '7' } } }, end('c1', true)], [text('Done'), end('c2')]];
    await service.send('Add it');
    expect(asked[1]).toEqual(jasmine.objectContaining({ conversation: 'c1', results: [{ id: 'x', ok: true, data: { added: 1 } }] }));
    expect(service.entries().map((e) => e.kind)).toEqual(['customer', 'done', 'assistant']);
  });

  it('leaves the storefront only after the answer', async () => {
    const service = create();
    const leave = jasmine.createSpy('leave').and.callFake(() => expect(asked.length).toBe(2));
    actions.run.and.resolveTo({ result: { ok: true, data: {} }, leave });
    answers = [[{ name: 'action', data: { id: 'x', name: 'open_page', arguments: {} } }, end('c1', true)], [end('c2')]];
    await service.send('Pay');
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it('never repeats an action after a lost answer, only the result', async () => {
    const service = create();
    actions.run.and.resolveTo({ result: { ok: true, data: {} } });
    answers = [
      [{ name: 'action', data: { id: 'x', name: 'add_to_cart', arguments: {} } }, end('c1', true)],
      [text('Half an ans')], // breaks off without an end
      [text('Whole answer'), end('c2')],
    ];
    await service.send('Add it');
    expect(service.problem()).toBe('');
    expect(service.canRetry()).toBeTrue();
    expect(service.entries().length).toBe(1);
    await service.retry();
    expect(actions.run).toHaveBeenCalledTimes(1);
    expect(asked[2]).toEqual(asked[1]);
    expect(service.entries().at(-1)).toEqual({ kind: 'assistant', text: 'Whole answer' });
    expect(service.problem()).toBeUndefined();
  });

  it('shows why the server refused', async () => {
    const service = create();
    answers = [new AssistantRefused('Too many questions')];
    await service.send('Hi');
    expect(service.problem()).toBe('Too many questions');
  });

  it('disappears when the assistant is taken away while the page is open', async () => {
    const service = create();
    await Promise.resolve();
    expect(service.name()).toBe('Helper');
    answers = [new AssistantMissing()];
    await service.send('Hi');
    expect(service.name()).toBeUndefined();
  });

  it('keeps the chat for the next page', async () => {
    answers = [[text('Hello'), end('c1')], [end('c2')]];
    await create().send('Hi');
    const next = create();
    expect(next.entries().length).toBe(2);
    await next.send('More');
    expect(asked[1].conversation).toBe('c1');
  });

  it('forgets the chat when the customer signs out, also over a new page', async () => {
    signedIn.next(true);
    answers = [[text('Your order'), end('c1')]];
    await create().send('Order?');
    signedIn = new BehaviorSubject(false);
    expect(create().entries()).toEqual([]);
    expect(Object.keys(sessionStorage).filter((k) => k.startsWith('shopping-assistant'))).toEqual([]);
  });
});
