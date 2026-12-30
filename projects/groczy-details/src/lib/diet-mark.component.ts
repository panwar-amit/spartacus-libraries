import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { I18nModule } from '@spartacus/core';

/** The marks that Indian law asks for on food: a green dot for vegetarian, a brown triangle for the rest */
@Component({
  selector: 'groczy-diet-mark',
  imports: [I18nModule],
  template: `
    @if (known) {
      <svg viewBox="0 0 20 20" role="img" [attr.aria-label]="'groczyDetails.diet.' + diet | cxTranslate" [style.color]="diet === 'nonveg' ? '#7a3b12' : '#0a7a2f'">
        <title>{{ 'groczyDetails.diet.' + diet | cxTranslate }}</title>
        <rect x="1" y="1" width="18" height="18" fill="#fff" stroke="currentColor" stroke-width="2" />
        @if (diet === 'nonveg') {
          <path d="M10 5 15.5 15h-11z" fill="currentColor" />
        } @else {
          <circle cx="10" cy="10" r="5" fill="currentColor" />
        }
      </svg>
    }
  `,
  styles: `
    :host { display: inline-flex; vertical-align: middle; }
    svg { width: 1.125rem; height: 1.125rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DietMarkComponent {
  @Input() diet?: string;

  protected get known(): boolean {
    return ['veg', 'nonveg', 'vegan'].includes(this.diet ?? '');
  }
}
