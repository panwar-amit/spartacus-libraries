import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { I18nTestingModule } from '@spartacus/core';
import { AssistantPanelComponent } from './assistant-panel.component';
import { AssistantVoiceService } from './assistant-voice.service';
import { ShoppingAssistantService } from './shopping-assistant.service';

describe('AssistantPanelComponent', () => {
  it('clears the field also after a very quick Enter', () => {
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
      locale: signal('en-US'),
    };
    const voice = { stop: () => {}, reads: signal(false), listening: signal(false), problem: signal(''), canRead: false, canListen: false };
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
    const field: HTMLTextAreaElement = fixture.nativeElement.querySelector('textarea');
    field.value = 'Hello';
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); // before the page is drawn again
    fixture.detectChanges();
    expect(send).toHaveBeenCalledOnceWith('Hello');
    expect(field.value).toBe('');
  });
});
