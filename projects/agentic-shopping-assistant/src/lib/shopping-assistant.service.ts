import { computed, inject, Injectable, signal } from '@angular/core';
import { AuthService, BaseSiteService, CurrencyService, LanguageService, RoutingService, WindowRef } from '@spartacus/core';
import { combineLatest, distinctUntilChanged, firstValueFrom } from 'rxjs';
import { AssistantActions } from './assistant-actions';
import { AssistantClient, AssistantMissing, AssistantRefused } from './assistant-client';
import { ShoppingAssistantConfig } from './shopping-assistant.config';
import { ActionResult, AssistantAction, AssistantProduct, ChatEntry, Place } from './shopping-assistant.model';

const STORE = 'shopping-assistant';
/** The region of a language where the shop says nothing else. */
const REGIONS: Record<string, string> = { en: 'en-US', de: 'de-DE', fr: 'fr-FR', ja: 'ja-JP', zh: 'zh-CN', hi: 'hi-IN' };
const OWNED = `${STORE}-of-customer`;

type Question = { message: string } | { results: (ActionResult & { id: string })[] };

/** The conversation: what is shown, what the server remembers in its sealed text, and the way back and forth. */
@Injectable({ providedIn: 'root' })
export class ShoppingAssistantService {
  private readonly config = inject(ShoppingAssistantConfig);
  private readonly client = inject(AssistantClient);
  private readonly actions = inject(AssistantActions);
  private readonly routing = inject(RoutingService);
  private readonly auth = inject(AuthService);
  private readonly sites = inject(BaseSiteService);
  private readonly languages = inject(LanguageService);
  private readonly currencies = inject(CurrencyService);
  private readonly window = inject(WindowRef);

  /** Undefined as long as there is no assistant for this shop. */
  readonly name = signal<string | undefined>(undefined);
  readonly opened = signal(false);
  readonly entries = signal<ChatEntry[]>([]);
  readonly busy = signal(false);
  /** What the assistant does just now, as a key of a text. */
  readonly doing = signal('');
  /** Set if the last question got no answer. An empty text means that nobody knows why. */
  readonly problem = signal<string | undefined>(undefined);
  /** Languages with their region, for listening and reading aloud. The first one is that of the page. */
  readonly locales = signal(['en-US']);
  /** What the customer speaks. The browser has to know it before it listens. */
  readonly spoken = signal('en-US');
  readonly place = signal<Place>({ signedIn: false });
  readonly canRetry = computed(() => this.problem() !== undefined && !!this.unanswered);

  private site = '';
  private conversation?: string;
  private unanswered?: Question;
  private running?: AbortController;
  private leave?: () => void;

  /** Finds the assistant of this shop. Only in the browser: the server that renders pages must not wait for it. */
  start(): void {
    this.sites
      .getActive()
      .pipe(distinctUntilChanged())
      .subscribe((site) => void this.enter(site));
    combineLatest([this.sites.getActive(), this.languages.getActive()]).subscribe(([site, language]) => {
      const { locales, spoken } = this.config.shoppingAssistant ?? {};
      const all = [language, ...(spoken?.[site] ?? [])].map((l) => locales?.[site]?.[l] ?? REGIONS[l] ?? l.replace('_', '-'));
      this.locales.set([...new Set(all)]);
      this.spoken.set(all[0]);
    });
    this.routing.getRouterState().subscribe((r) =>
      this.place.update((p) => ({ ...p, sku: r.state?.params?.['productCode'], query: r.state?.params?.['query'] })),
    );
    this.auth
      .isUserLoggedIn()
      .pipe(distinctUntilChanged())
      .subscribe((signedIn) => {
        this.place.update((p) => ({ ...p, signedIn }));
        this.forgetCustomer(signedIn);
      });
  }

  async send(text: string): Promise<void> {
    const message = text.trim();
    if (!message || this.busy()) {
      return;
    }
    this.show({ kind: 'customer', text: message });
    await this.ask({ message });
  }

  /** Asks the same again. What the storefront did already is not done twice, only told again. */
  async retry(): Promise<void> {
    if (this.unanswered && !this.busy()) {
      await this.ask(this.unanswered);
    }
  }

  /** The next language at the microphone. */
  speakNext(): void {
    const all = this.locales();
    this.spoken.set(all[(all.indexOf(this.spoken()) + 1) % all.length]);
  }

  /** The customer pressed the button of a product. */
  async add(product: AssistantProduct): Promise<boolean> {
    const { result, entry } = await this.actions.run({
      id: '',
      name: 'add_to_cart',
      arguments: { ...product, quantity: 1 },
    });
    if (entry) {
      this.show(entry);
    }
    return result.ok;
  }

  /** Forgets everything. The server has nothing to forget. */
  reset(): void {
    this.running?.abort();
    this.conversation = this.unanswered = this.leave = undefined;
    this.entries.set([]);
    this.problem.set(undefined);
    this.save();
  }

  /** The chat can hold orders, and the next person at this browser must not see them. The mark is kept in the tab, because signing out loads a new page. */
  private forgetCustomer(signedIn: boolean): void {
    const kept = this.window.sessionStorage;
    if (signedIn) {
      kept?.setItem(OWNED, 'yes');
    } else if (kept?.getItem(OWNED)) {
      this.reset();
      Object.keys(kept)
        .filter((key) => key.startsWith(STORE))
        .forEach((key) => kept.removeItem(key));
    }
  }

  private async enter(site: string): Promise<void> {
    this.running?.abort();
    this.site = site;
    this.name.set(undefined);
    this.load();
    const name = await this.client.find();
    if (this.site === site) {
      this.name.set(name);
    }
  }

  private async ask(first: Question): Promise<void> {
    const running = (this.running = new AbortController());
    this.busy.set(true);
    this.problem.set(undefined);
    let question: Question | undefined = first;
    try {
      while (question) {
        this.unanswered = question;
        const wanted: AssistantAction[] = await this.exchange(question, running.signal);
        this.unanswered = undefined;
        question = wanted.length ? { results: await this.perform(wanted, running.signal) } : undefined;
      }
    } catch (e) {
      if (e instanceof AssistantMissing) {
        this.name.set(undefined); // taken away while the page was open
      } else if (!running.signal.aborted) {
        this.problem.set(e instanceof AssistantRefused ? e.message : '');
      }
    } finally {
      if (this.running === running) {
        this.busy.set(false);
        this.doing.set('');
        this.save();
        this.leave?.();
        this.leave = undefined;
      }
    }
  }

  /** One question and its answer. Returns what the storefront has to do before the assistant can go on. */
  private async exchange(question: Question, signal: AbortSignal): Promise<AssistantAction[]> {
    this.doing.set('thinking');
    const [language, currency] = await Promise.all([
      firstValueFrom(this.languages.getActive()),
      firstValueFrom(this.currencies.getActive()),
    ]);
    const body = { conversation: this.conversation, ...question, place: this.place() };
    const wanted: AssistantAction[] = [];
    const before = this.entries();
    let ended = false;
    try {
      for await (const event of this.client.ask(body, { language, currency }, signal)) {
        signal.throwIfAborted();
        switch (event.name) {
          case 'text':
            this.doing.set('');
            this.write(event.data.text);
            break;
          case 'status':
            this.doing.set(event.data.doing);
            break;
          case 'products':
            this.show({ kind: 'products', products: event.data.products });
            break;
          case 'action':
            wanted.push(event.data);
            break;
          case 'error':
            throw new AssistantRefused(event.data.message);
          case 'end':
            this.conversation = event.data.conversation;
            ended = true;
        }
      }
      if (!ended) {
        throw new Error('The answer broke off');
      }
    } catch (e) {
      if (!signal.aborted) {
        this.entries.set(before); // half an answer would stand there twice after the next try
      }
      throw e;
    }
    return wanted;
  }

  /** One after the other: two changes of the cart at the same time could get into each other's way. */
  private async perform(wanted: AssistantAction[], signal: AbortSignal): Promise<(ActionResult & { id: string })[]> {
    const results = [];
    for (const action of wanted) {
      signal.throwIfAborted();
      this.doing.set(action.name);
      const { result, entry, leave } = await this.actions.run(action);
      signal.throwIfAborted();
      this.leave = leave ?? this.leave;
      if (entry) {
        this.show(entry);
      }
      results.push({ id: action.id, ...result });
    }
    return results;
  }

  private show(entry: ChatEntry): void {
    this.entries.update((all) => [...all, entry]);
    this.save();
  }

  /** Adds to the answer that is just being written. */
  private write(text: string): void {
    this.entries.update((all) => {
      const last = all.at(-1);
      return last?.kind === 'assistant'
        ? [...all.slice(0, -1), { kind: 'assistant', text: last.text + text }]
        : [...all, { kind: 'assistant', text: text.trimStart() }];
    });
  }

  /** For this tab only, so a new page does not end the conversation. */
  private save(): void {
    try {
      const all = JSON.stringify({ entries: this.entries(), conversation: this.conversation });
      this.window.sessionStorage?.setItem(`${STORE}:${this.site}`, all);
    } catch {
      // The browser keeps nothing, for example in a private window. The chat works without it.
    }
  }

  private load(): void {
    let kept: { entries?: ChatEntry[]; conversation?: string } = {};
    try {
      kept = JSON.parse(this.window.sessionStorage?.getItem(`${STORE}:${this.site}`) ?? '{}');
    } catch {
      // as if there was nothing
    }
    this.conversation = kept.conversation;
    this.unanswered = undefined;
    this.problem.set(undefined);
    this.entries.set(kept.entries ?? []);
  }
}
