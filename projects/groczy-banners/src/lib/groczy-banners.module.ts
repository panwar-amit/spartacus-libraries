import { NgModule } from '@angular/core';
import { CmsConfig, provideConfig } from '@spartacus/core';
import { GroczyBannerComponent } from './groczy-banner.component';

/** What a shop imports. Takes over the responsive banners; the other banners stay as they are. */
@NgModule({
  imports: [GroczyBannerComponent],
  providers: [provideConfig(<CmsConfig>{ cmsComponents: { SimpleResponsiveBannerComponent: { component: GroczyBannerComponent } } })],
})
export class GroczyBannersModule {}
