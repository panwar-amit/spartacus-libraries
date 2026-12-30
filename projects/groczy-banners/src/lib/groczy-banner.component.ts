import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CmsBannerComponent, CmsBannerComponentMedia, CmsResponsiveBannerComponentMedia } from '@spartacus/core';
import { CmsComponentData, GenericLinkComponent, MediaComponent, MediaContainer } from '@spartacus/storefront';

/** A banner whose words are text and not part of the picture: they can be translated, searched, enlarged and read aloud. */
@Component({
  selector: 'groczy-banner',
  imports: [AsyncPipe, GenericLinkComponent, MediaComponent],
  template: `
    @if (data$ | async; as data) {
      @let words = headline(data);
      @if (data.urlLink) {
        <cx-generic-link [url]="data.urlLink">
          <!-- The words stand next to it. With an alternative text, a screen reader would say them twice. -->
          <cx-media [container]="pictures(data)" elementType="picture" alt="" />
          <span class="words">{{ words }}</span>
        </cx-generic-link>
      } @else {
        <cx-media [container]="pictures(data)" elementType="picture" alt="" />
        <span class="words">{{ words }}</span>
      }
    }
  `,
  styles: `
    :host { display: block; position: relative; overflow: hidden; border-radius: 16px; }
    :host ::ng-deep a { display: block; color: inherit; text-decoration: none; }
    :host ::ng-deep img { display: block; width: 100%; height: auto; transition: transform 0.3s; }
    :host ::ng-deep a:hover img { transform: scale(1.03); }
    :host ::ng-deep a:hover .words { text-decoration: underline; }
    .words { position: absolute; inset-block-start: 8%; inset-inline-start: 6%; max-width: 62%; font-weight: 700; line-height: 1.25; }
    @media (prefers-reduced-motion: reduce) { :host ::ng-deep img { transition: none; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GroczyBannerComponent {
  protected readonly data$ = inject<CmsComponentData<CmsBannerComponent>>(CmsComponentData).data$;

  /** Spartacus knows the pictures for each screen by another type, with the same content. */
  protected pictures(data: CmsBannerComponent): MediaContainer | undefined {
    return data.media as MediaContainer | undefined;
  }

  /** The headline of the component, or else the alternative text of its pictures. The responsive banner has only that. */
  protected headline({ headline, media }: CmsBannerComponent): string {
    const pictures = media && 'url' in media ? [media as CmsBannerComponentMedia] : Object.values((media as CmsResponsiveBannerComponentMedia) ?? {});
    return headline ?? pictures.find((picture) => picture?.altText)?.altText ?? '';
  }
}
