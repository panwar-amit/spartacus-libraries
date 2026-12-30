import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The face of the assistant: a speech bubble with a spark. Drawn in the color of the text around it. */
@Component({
  selector: 'shopping-assistant-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path
        class="bubble"
        d="M24 7C13.5 7 5 14.2 5 23.2c0 4.9 2.5 9.2 6.5 12.2-.2 2.3-1.2 4.4-2.8 6.1-.5.6-.1 1.5.7 1.4 3.9-.3 7.2-1.7 9.7-3.9 1.6.300 3.2.500 4.9.500 10.5 0 19-7.3 19-16.300S34.5 7 24 7Z"
      />
      <path class="spark" d="M22.5 13.500c.9 5.7 3.2 8 8.9 8.9-5.7.9-8 3.2-8.9 8.9-.9-5.7-3.2-8-8.9-8.9 5.7-.9 8-3.2 8.9-8.900Z" />
      <path class="spark small" d="M33 12.500c.4 2.5 1.4 3.5 3.9 3.9-2.5.4-3.5 1.4-3.9 3.9-.4-2.5-1.4-3.5-3.9-3.9 2.5-.4 3.5-1.4 3.9-3.900Z" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      width: 1em;
      height: 1em;
    }
    svg {
      width: 100%;
      height: 100%;
    }
    .bubble {
      fill: currentcolor;
      fill-opacity: 0.18;
      stroke: currentcolor;
      stroke-width: 2.4;
      stroke-linejoin: round;
    }
    .spark {
      fill: currentcolor;
    }
    @media (prefers-reduced-motion: no-preference) {
      .spark {
        transform-box: fill-box;
        transform-origin: center;
        animation: twinkle 4s ease-in-out infinite;
      }
      .small {
        animation-delay: 0.7s;
      }
    }
    @keyframes twinkle {
      0%,
      80%,
      100% {
        transform: scale(1);
      }
      90% {
        transform: scale(0.55) rotate(45deg);
      }
    }
  `,
})
export class AssistantIconComponent {}
