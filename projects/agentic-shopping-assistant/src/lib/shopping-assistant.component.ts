import { afterNextRender, ChangeDetectionStrategy, Component, effect, ElementRef, inject, viewChild } from '@angular/core';
import { AssistantIconComponent } from './assistant-icon.component';
import { AssistantPanelComponent } from './assistant-panel.component';
import { ShoppingAssistantService } from './shopping-assistant.service';

/** The button that opens the chat. Shows nothing if this shop has no assistant, and nothing in pages that are rendered on the server. */
@Component({
  selector: 'shopping-assistant',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AssistantIconComponent, AssistantPanelComponent],
  template: `
    @if (assistant.name(); as name) {
      @if (!assistant.opened()) {
        <button #launcher type="button" [attr.aria-label]="name" [title]="name" (click)="assistant.opened.set(true)">
          <shopping-assistant-icon />
        </button>
      }
      @defer (when assistant.opened()) {
        @if (assistant.opened()) {
          <shopping-assistant-panel />
        }
      }
    }
  `,
  styles: `
    button {
      position: fixed;
      z-index: 990; /* under the consent banner (1000), so its buttons stay free */
      right: 1.5rem;
      bottom: 1.5rem;
      display: grid;
      place-items: center;
      width: 4rem;
      height: 4rem;
      padding: 0;
      font-size: 2.5rem;
      color: #fff;
      background: linear-gradient(135deg, var(--cx-color-primary, #0070f2), var(--shopping-assistant-second-color, #6b2fd6));
      border: 0;
      border-radius: 50%;
      box-shadow: 0 0.35rem 1.25rem rgb(60 40 160 / 45%);
      transition: transform 0.2s, box-shadow 0.2s;
    }
    button:hover {
      box-shadow: 0 0.5rem 1.75rem rgb(60 40 160 / 60%);
      transform: scale(1.07);
    }
    :host-context(.cx-theme-high-contrast-dark) button {
      color: #000;
      background: var(--cx-color-primary);
    }
    @media (prefers-reduced-motion: reduce) {
      button {
        transition: none;
      }
    }
  `,
})
export class ShoppingAssistantComponent {
  protected readonly assistant = inject(ShoppingAssistantService);
  private readonly launcher = viewChild<ElementRef<HTMLButtonElement>>('launcher');

  constructor() {
    afterNextRender(() => this.assistant.start());
    let before = false;
    effect(() => {
      const opened = this.assistant.opened();
      if (before && !opened) {
        this.launcher()?.nativeElement.focus(); // back to where the customer was before the chat
      }
      if (this.launcher() || opened) {
        before = opened;
      }
    });
  }
}
