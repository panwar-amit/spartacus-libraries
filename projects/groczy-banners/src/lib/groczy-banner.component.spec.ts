import { Component, Input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CmsComponentData, GenericLinkComponent, MediaComponent } from '@spartacus/storefront';
import { of } from 'rxjs';
import { GroczyBannerComponent } from './groczy-banner.component';

@Component({ selector: 'cx-generic-link', template: '<a [attr.href]="url"><ng-content /></a>' })
class LinkStub {
  @Input() url?: string;
}

@Component({ selector: 'cx-media', template: '<img [alt]="alt" />' })
class MediaStub {
  @Input() container?: object;
  @Input() elementType?: string;
  @Input() alt?: string;
}

describe('GroczyBannerComponent', () => {
  const picture = (altText?: string) => ({ url: '/p.webp', altText });

  function show(data: object): HTMLElement {
    TestBed.configureTestingModule({ providers: [{ provide: CmsComponentData, useValue: { data$: of(data) } }] });
    TestBed.overrideComponent(GroczyBannerComponent, {
      remove: { imports: [GenericLinkComponent, MediaComponent] },
      add: { imports: [LinkStub, MediaStub] },
    });
    const page = TestBed.createComponent(GroczyBannerComponent);
    page.detectChanges();
    return page.nativeElement;
  }

  it('shows the alternative text of the pictures as words, inside the link', () => {
    const banner = show({ urlLink: '/c/dal', media: { mobile: picture(), desktop: picture('चाय का समय') } });
    expect(banner.querySelector('a')?.getAttribute('href')).toBe('/c/dal');
    expect(banner.querySelector('a')?.textContent?.trim()).toBe('चाय का समय');
  });

  it('gives the picture an empty alternative text, so that nobody hears the words twice', () => {
    expect(show({ urlLink: '/', media: { mobile: picture('Tea') } }).querySelector('img')?.getAttribute('alt')).toBe('');
  });

  it('prefers a headline, and needs neither a link nor a picture', () => {
    const banner = show({ headline: 'Hello', media: picture('Tea') });
    expect(banner.textContent?.trim()).toBe('Hello');
    expect(banner.querySelector('a')).toBeNull();
    TestBed.resetTestingModule();
    expect(show({}).textContent?.trim()).toBe('');
  });
});
