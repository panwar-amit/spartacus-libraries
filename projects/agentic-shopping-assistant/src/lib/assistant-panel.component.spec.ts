import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { I18nTestingModule } from '@spartacus/core';
import { AssistantPanelComponent } from './assistant-panel.component';
import { AssistantVoiceService } from './assistant-voice.service';
import { ShoppingAssistantService } from './shopping-assistant.service';

describe('AssistantPanelComponent', () => {
  function create(changes: object = {}, voiceChanges: object = {}) {
    const send = jasmine.createSpy('send').and.resolveTo();
    const assistant = {
      send,
      name: signal('Easy'),
      busy: signal(false),
      doing: signal(''),
      entries: signal([]),
      problem: signal(undefined),
      place: signal({ signedIn: false }),
      canRetry: signal(false),
      locales: signal(['en-US']),
      ...changes,
    };
    const voice = { stop: () => {}, reads: signal(false), listening: signal(false), problem: signal(''), canRead: false, canListen: false, ...voiceChanges };
    TestBed.configureTestingModule({
      imports: [I18nTestingModule],
      providers: [
        provideRouter([]),
        { provide: ShoppingAssistantService, useValue: assistant },
        { provide: AssistantVoiceService, useValue: voice },
      ],
    });
    const fixture = TestBed.createComponent(AssistantPanelComponent);
    fixture.detectChanges();
    return { fixture, send };
  }

  it('listens in the language of the page, and reads in that of the answer', () => {
    const listen = jasmine.createSpy('listen');
    const read = jasmine.createSpy('read');
    const busy = signal(true);
    const entries = signal([{ kind: 'customer', text: 'x' }, { kind: 'assistant', text: 'यह चावल है।' }]);
    const { fixture } = create({ busy, entries, locales: signal(['en-IN', 'hi-IN']) }, { listen, read, canListen: true, reads: signal(true) });
    busy.set(false);
    fixture.detectChanges();
    expect(read).toHaveBeenCalledOnceWith('यह चावल है।', 'hi-IN');
    fixture.nativeElement.querySelector('form .round').click();
    expect(listen.calls.mostRecent().args[0]).toBe('en-IN');
  });

  it('clears the field also after a very quick Enter', () => {
    const { fixture, send } = create();
    const field: HTMLTextAreaElement = fixture.nativeElement.querySelector('textarea');
    field.value = 'Hello';
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); // before the page is drawn again
    fixture.detectChanges();
    expect(send).toHaveBeenCalledOnceWith('Hello');
    expect(field.value).toBe('');
  });
});
