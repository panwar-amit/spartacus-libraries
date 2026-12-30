import { inject, Injectable, signal } from '@angular/core';
import { WindowRef } from '@spartacus/core';
import { pickVoice } from './assistant-voices';

/** The part of the browser's speech recognition that is used here. TypeScript does not know it yet. */
interface Recognition {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

/** A point inside of a price ends nothing. The marks of Hindi, Japanese and Chinese always end a sentence, also without a space after them. */
const SENTENCE = /[^.!?।॥。！？\n]+(?:[.!?](?!\s|$)[^.!?।॥。！？\n]+)*[.!?।॥。！？]*/g;
const READ = 'shopping-assistant-reads';

/** Listening and reading aloud with what the browser has. The agentic commerce server gets text only, never sound. */
@Injectable({ providedIn: 'root' })
export class AssistantVoiceService {
  private readonly window = inject(WindowRef).nativeWindow as
    | (Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition })
    | undefined;
  private recognition?: Recognition;

  readonly canListen = !!(this.window?.SpeechRecognition ?? this.window?.webkitSpeechRecognition);
  readonly canRead = !!this.window?.speechSynthesis;
  readonly listening = signal(false);
  /** Why nothing was heard, as a key of a text. */
  readonly problem = signal('');
  /** Read every answer aloud. Off until the customer wants it: others may hear it. */
  readonly reads = signal(this.canRead && this.window?.sessionStorage?.getItem(READ) === 'yes');

  constructor() {
    this.window?.speechSynthesis?.getVoices(); // the first call only makes the browser load them
  }

  /** Listens until the customer stops talking. Gives the words while they are said, and the whole sentence at the end. */
  listen(locale: string, heard: (words: string) => void, done: (words: string) => void): void {
    const Recognizer = this.window?.SpeechRecognition ?? this.window?.webkitSpeechRecognition;
    if (!Recognizer || this.listening()) {
      return;
    }
    this.quiet(); // or it would hear itself
    this.problem.set('');
    const recognition = (this.recognition = new Recognizer());
    let words = '';
    recognition.lang = locale;
    recognition.interimResults = true;
    recognition.onresult = (e) => {
      words = Array.from(e.results, (r) => r[0].transcript).join('');
      heard(words);
    };
    recognition.onerror = (e) => {
      if (e.error !== 'aborted') {
        this.problem.set(e.error === 'not-allowed' ? 'notAllowed' : e.error === 'no-speech' ? 'nothingHeard' : 'notPossible');
      }
    };
    recognition.onend = () => {
      this.listening.set(false);
      if (words.trim() && !this.problem()) {
        done(words);
      }
    };
    this.listening.set(true);
    try {
      recognition.start();
    } catch {
      this.listening.set(false);
      this.problem.set('notPossible');
    }
  }

  /** The customer has finished: what was heard so far counts. */
  finish(): void {
    this.recognition?.stop();
  }

  /** Stops listening and reading, for example because the chat is closed. What was heard is thrown away. */
  stop(): void {
    if (this.recognition) {
      this.recognition.onend = null;
      this.recognition.abort();
      this.recognition = undefined;
    }
    this.listening.set(false);
    this.quiet();
  }

  toggleReading(): void {
    this.reads.update((on) => !on);
    this.window?.sessionStorage?.setItem(READ, this.reads() ? 'yes' : 'no');
    if (!this.reads()) {
      this.quiet();
    }
  }

  /** Reads a text aloud, sentence by sentence: some browsers stop in the middle of a long text. */
  read(text: string, locale: string): void {
    this.quiet();
    const voice = pickVoice(this.window?.speechSynthesis?.getVoices() ?? [], locale);
    const plain = text.replace(/\*\*|^#+\s|^\s*[-*•]\s/gm, '');
    for (const sentence of plain.match(SENTENCE) ?? []) {
      if (sentence.trim()) {
        const spoken = new SpeechSynthesisUtterance(sentence.trim());
        spoken.lang = voice?.lang ?? locale;
        spoken.voice = voice ?? null;
        this.window?.speechSynthesis.speak(spoken);
      }
    }
  }

  quiet(): void {
    this.window?.speechSynthesis?.cancel();
  }
}
