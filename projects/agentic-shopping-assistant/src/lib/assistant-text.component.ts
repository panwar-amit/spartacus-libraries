import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

interface Piece {
  text: string;
  bold: boolean;
}

/** Text of the assistant. Knows paragraphs, simple lists and bold, and nothing else: a model must not be able to write HTML or links into the shop. */
@Component({
  selector: 'shopping-assistant-text',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (line of lines(); track $index) {
      <p [class.point]="line.point">
        @for (piece of line.pieces; track $index) {
          @if (piece.bold) {
            <strong>{{ piece.text }}</strong>
          } @else {
            {{ piece.text }}
          }
        }
      </p>
    }
  `,
  styles: `
    p {
      margin: 0 0 0.35rem;
      overflow-wrap: anywhere;
    }
    p:last-child {
      margin: 0;
    }
    .point {
      display: list-item;
      list-style: disc inside;
    }
  `,
})
export class AssistantTextComponent {
  readonly text = input.required<string>();

  protected readonly lines = computed(() =>
    this.text()
      .split('\n')
      .filter((line) => line.trim())
      .map((line) => ({
        point: /^\s*([-*•]|\d+\.)\s/.test(line),
        pieces: pieces(line.replace(/^\s*([-*•]|\d+\.|#+)\s+/, '')),
      })),
  );
}

function pieces(line: string): Piece[] {
  return line
    .split(/\*\*(.+?)\*\*/)
    .map((text, i) => ({ text, bold: i % 2 === 1 }))
    .filter((p) => p.text);
}
