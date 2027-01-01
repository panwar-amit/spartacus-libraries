import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActiveCartFacade, Cart } from '@spartacus/cart/base/root';
import { I18nModule, LanguageService } from '@spartacus/core';
import { catchError, filter, of, switchMap, take } from 'rxjs';
import { SlotTimePipe } from './slot-time.pipe';
import { SlotOffer, SlotsService } from './slots.service';

/** Below the kinds of delivery in the checkout: first the day, then the time */
@Component({
  selector: 'groczy-slot-picker',
  imports: [AsyncPipe, I18nModule, SlotTimePipe],
  template: `
    @if (offer(); as offer) {
      @if (offer.needed) {
        <h3 id="groczy-slot-title">{{ 'groczySlots.title' | cxTranslate }}</h3>
        @if (offer.days.length) {
          <div class="days" role="group" aria-labelledby="groczy-slot-title">
            @for (one of offer.days; track one.day) {
              <button type="button" class="day" [attr.aria-pressed]="one.day === day()" (click)="shownDay.set(one.day)">{{ one | groczySlotTime: (language$ | async) }}</button>
            }
          </div>
          <div class="times" role="group" [attr.aria-label]="'groczySlots.times' | cxTranslate">
            @for (window of windows(); track window.code) {
              <button type="button" class="time" [attr.aria-pressed]="isChosen(window.code)" [disabled]="busy() || (!window.available && !isChosen(window.code))" (click)="choose(window.code)">
                {{ window | groczySlotTime: (language$ | async) }}
                @if (!window.available && !isChosen(window.code)) {
                  <small>{{ 'groczySlots.full' | cxTranslate }}</small>
                }
              </button>
            }
          </div>
        } @else {
          <p>{{ 'groczySlots.none' | cxTranslate }}</p>
        }
        <p class="state" role="status" [class.problem]="problem()">
          @if (problem(); as problem) {
            {{ 'groczySlots.' + problem | cxTranslate }}
          } @else if (offer.selected) {
            {{ 'groczySlots.chosen' | cxTranslate: { time: (offer.selected | groczySlotTime: (language$ | async)) } }}
          } @else if (offer.days.length) {
            {{ 'groczySlots.choose' | cxTranslate }}
          }
        </p>
      }
    } @else if (problem()) {
      <p class="state problem" role="status">{{ 'groczySlots.error' | cxTranslate }}</p>
    }
  `,
  styles: `
    :host { display: block; margin-block: 16px; }
    h3 { font-size: 1.125rem; }
    .days, .times { display: flex; flex-wrap: wrap; gap: 8px; margin-block-end: 12px; }
    button { min-height: 44px; padding: 8px 16px; border: 1px solid var(--cx-color-medium, #d3d6db); border-radius: 8px; background: var(--cx-color-background, #fff); color: inherit; }
    button[aria-pressed='true'] { border-color: var(--cx-color-primary, #0070f2); box-shadow: inset 0 0 0 1px var(--cx-color-primary, #0070f2); font-weight: 600; }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    small { display: block; }
    .problem { color: var(--cx-color-danger, #d20a0a); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SlotPickerComponent {
  private readonly slots = inject(SlotsService);
  private readonly carts = inject(ActiveCartFacade);
  protected readonly language$ = inject(LanguageService).getActive();

  private readonly answer = signal<SlotOffer | undefined>(undefined);
  protected readonly offer = this.answer.asReadonly();
  protected readonly busy = signal(false);
  protected readonly problem = signal<'gone' | 'error' | undefined>(undefined);
  /** The day that the customer looks at. It is chosen only together with a time. */
  protected readonly shownDay = signal<string | undefined>(undefined);
  protected readonly day = computed(() => {
    const offer = this.offer();
    const days = offer?.days ?? [];
    return [this.shownDay(), offer?.selected?.day, days.find(({ windows }) => windows.some(({ available }) => available))?.day, days[0]?.day].find((day) =>
      days.some((one) => one.day === day),
    );
  });
  protected readonly windows = computed(() => this.offer()?.days.find(({ day }) => day === this.day())?.windows ?? []);

  /** Spartacus makes this component again after each change of the kind of delivery, so it asks only once. */
  private readonly cart = toSignal(this.carts.getActive().pipe(filter((cart) => !!cart?.code), take(1)));

  constructor() {
    this.carts
      .getActive()
      .pipe(
        filter((cart) => !!cart?.code),
        take(1),
        switchMap((cart) => this.slots.offer(cart)),
        catchError(() => of(undefined)),
        takeUntilDestroyed(),
      )
      .subscribe((offer) => {
        this.answer.set(offer);
        this.problem.set(offer ? undefined : 'error');
      });
  }

  protected isChosen(code: string): boolean {
    const selected = this.offer()?.selected;
    return !!selected && selected.code === code && selected.day === this.day();
  }

  protected choose(code: string): void {
    const day = this.day();
    if (!day || this.isChosen(code)) {
      return;
    }
    this.busy.set(true);
    this.shownDay.set(day);
    this.slots
      .choose(this.cart() as Cart, code, day)
      .pipe(catchError(() => of(undefined)))
      .subscribe((offer) => {
        this.busy.set(false);
        this.answer.update((old) => offer ?? old);
        this.problem.set(!offer ? 'error' : offer.result === 'held' ? undefined : 'gone');
      });
  }
}
