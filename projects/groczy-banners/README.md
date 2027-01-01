# Groczy Banners

Tiles and promotion banners with a headline that is text, not part of the picture. So it is sharp, can be translated and is read aloud. The browser loads only the picture that fits the screen.

## What you need

- Composable storefront 221121.21, Angular 21
- Banners of the type `SimpleResponsiveBannerComponent`, such as those of [groczycontent](https://github.com/panwar-amit/easy-grocery/blob/main/groczycontent/README.md) and [groczypromotions](https://github.com/panwar-amit/easy-grocery/blob/main/groczypromotions/README.md). The headline is the alternative text of the media.

> The library draws **all** banners of this type in your storefront. If some of yours have words in the picture already, they appear twice.

## Install

```bash
npm install @amitpanwar/groczy-banners-sap
```

```ts
import { GroczyBannersModule } from '@amitpanwar/groczy-banners-sap';

@NgModule({
  imports: [/* ... */ SpartacusModule, GroczyBannersModule],
})
export class AppModule {}
```

## Licence

[Apache 2.0](https://github.com/panwar-amit/spartacus-libraries/blob/main/LICENSE)
