import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nModule, UrlModule } from '@spartacus/core';
import { AssistantIconComponent } from './assistant-icon.component';
import { AssistantProductComponent } from './assistant-product.component';
import { AssistantTextComponent } from './assistant-text.component';
import { AssistantVoiceService } from './assistant-voice.service';
import { localeOf } from './assistant-voices';
import { ShoppingAssistantService } from './shopping-assistant.service';

/** The open chat. Loaded when the customer opens it for the first time. */
@Component({
  selector: 'shopping-assistant-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AssistantIconComponent, AssistantProductComponent, AssistantTextComponent, I18nModule, RouterLink, UrlModule],
  templateUrl: './assistant-panel.component.html',
  styleUrl: './assistant-panel.component.css',
  host: { '(keydown.escape)': 'close()' },
})
export class AssistantPanelComponent {
  protected readonly assistant = inject(ShoppingAssistantService);
  protected readonly voice = inject(AssistantVoiceService);
  protected readonly draft = signal('');
  protected readonly starters = computed(() => {
    const { sku, signedIn } = this.assistant.place();
    return [sku ? 'aboutThis' : 'find', 'cart', signedIn ? 'order' : 'present'];
  });

  /** The language at the microphone in its own words, for example हिन्दी. Undefined if there is nothing to choose. */
  protected readonly spoken = computed(() => {
    const [language] = this.assistant.spoken().split('-');
    return this.assistant.locales().length > 1 ? (new Intl.DisplayNames([language], { type: 'language' }).of(language) ?? language) : undefined;
  });

  private readonly field = viewChild.required<ElementRef<HTMLTextAreaElement>>('field');
  private readonly log = viewChild.required<ElementRef<HTMLElement>>('log');

  constructor() {
    inject(DestroyRef).onDestroy(() => this.voice.stop());
    let waited = false;
    effect(() => {
      const busy = this.assistant.busy();
      if (waited && !busy) {
        untracked(() => this.readAnswer());
      }
      waited = busy;
    });
    afterNextRender(() => this.field().nativeElement.focus());
    afterRenderEffect(() => {
      const last = this.assistant.entries().at(-1);
      const busy = this.assistant.busy();
      this.assistant.doing();
      this.assistant.problem();
      const log = this.log().nativeElement;
      // An answer is read from its beginning, so the question goes to the top. After a click on a card the news is at the end.
      const question = Array.from(log.querySelectorAll<HTMLElement>('.customer')).at(-1);
      log.scrollTop = question && (busy || last?.kind !== 'done') ? question.offsetTop - log.offsetTop - 8 : log.scrollHeight;
    });
  }

  protected send(text = this.draft()): void {
    if (!this.assistant.busy() && text.trim()) {
      this.voice.stop();
      this.draft.set('');
      this.field().nativeElement.value = ''; // after a quick Enter, the page has not seen the text yet and would not clear it
      void this.assistant.send(text);
      this.field().nativeElement.focus();
    }
  }

  protected enter(event: Event): void {
    // While a Japanese or Chinese word is being written, Enter only ends the word.
    if (!(event as KeyboardEvent).isComposing) {
      event.preventDefault();
      this.send();
    }
  }

  protected talk(): void {
    if (this.voice.listening()) {
      this.voice.finish();
    } else {
      this.voice.listen(
        this.assistant.spoken(),
        (words) => this.draft.set(words),
        (words) => this.send(words),
      );
    }
  }

  private readAnswer(): void {
    const all = this.assistant.entries();
    const answer = all.slice(all.map((e) => e.kind).lastIndexOf('customer') + 1);
    if (this.voice.reads()) {
      const text = answer.map((e) => (e.kind === 'assistant' ? e.text : '')).join('\n');
      this.voice.read(text, localeOf(text, this.assistant.locales()));
    }
  }

  protected restart(): void {
    this.voice.stop();
    this.assistant.reset();
    this.field().nativeElement.focus();
  }

  protected close(): void {
    this.assistant.opened.set(false);
  }
}
