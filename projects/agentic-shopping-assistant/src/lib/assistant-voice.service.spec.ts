import { TestBed } from '@angular/core/testing';
import { WindowRef } from '@spartacus/core';
import { AssistantVoiceService } from './assistant-voice.service';

describe('AssistantVoiceService', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let microphone: any;
  let spoken: SpeechSynthesisUtterance[];
  let store: Record<string, string>;

  function create(withSpeech = true): AssistantVoiceService {
    const nativeWindow = {
      sessionStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => (store[k] = v) },
      ...(withSpeech && {
        webkitSpeechRecognition: function () {
          return (microphone = jasmine.createSpyObj('Recognition', ['start', 'stop', 'abort']));
        },
        speechSynthesis: { getVoices: () => [], speak: (u: SpeechSynthesisUtterance) => spoken.push(u), cancel: () => (spoken = []) },
      }),
    };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: WindowRef, useValue: { nativeWindow } }] });
    return TestBed.inject(AssistantVoiceService);
  }

  beforeEach(() => {
    spoken = [];
    store = {};
  });

  it('offers nothing that the browser cannot do', () => {
    const voice = create(false);
    expect([voice.canListen, voice.canRead, voice.reads()]).toEqual([false, false, false]);
  });

  it('gives the words while they are said and the sentence at the end', () => {
    const voice = create();
    const heard = jasmine.createSpy();
    const done = jasmine.createSpy();
    voice.listen('de-DE', heard, done);
    expect(microphone.lang).toBe('de-DE');
    microphone.onresult({ results: [[{ transcript: 'Zeig mir ' }], [{ transcript: 'Kameras' }]] });
    expect(heard).toHaveBeenCalledWith('Zeig mir Kameras');
    expect(done).not.toHaveBeenCalled();
    microphone.onend();
    expect(done).toHaveBeenCalledOnceWith('Zeig mir Kameras');
    expect(voice.listening()).toBeFalse();
  });

  it('sends nothing if the microphone is not allowed', () => {
    const voice = create();
    const done = jasmine.createSpy();
    voice.listen('en', () => undefined, done);
    microphone.onerror({ error: 'not-allowed' });
    microphone.onend();
    expect(voice.problem()).toBe('notAllowed');
    expect(done).not.toHaveBeenCalled();
  });

  it('throws away what was heard if the chat is closed', () => {
    const voice = create();
    voice.listen('en', () => undefined, fail);
    microphone.onresult({ results: [[{ transcript: 'Buy' }]] });
    voice.stop();
    expect(microphone.onend).toBeNull();
    expect(microphone.abort).toHaveBeenCalled();
  });

  it('reads sentence by sentence, without marks, and does not cut a price', () => {
    create().read('**Good** camera. It costs $114.12!\n- With flash', 'en-US');
    expect(spoken.map((s) => s.text)).toEqual(['Good camera.', 'It costs $114.12!', 'With flash']);
    expect(spoken[0].lang).toBe('en-US');
  });

  it('ends a sentence at the Hindi mark, and at the Japanese one without a space', () => {
    create().read('यह ₹58.50 का है। क्या मैं इसे डाल दूँ?', 'hi-IN');
    expect(spoken.map((s) => s.text)).toEqual(['यह ₹58.50 का है।', 'क्या मैं इसे डाल दूँ?']);
    create().read('はい。あります。', 'ja-JP');
    expect(spoken.map((s) => s.text)).toEqual(['はい。', 'あります。']);
  });

  it('reads aloud only if the customer wants it, and is quiet at once', () => {
    const voice = create();
    expect(voice.reads()).toBeFalse();
    voice.toggleReading();
    expect(create().reads()).toBeTrue();
    voice.read('Hello.', 'en');
    voice.toggleReading();
    expect(spoken).toEqual([]);
  });
});
