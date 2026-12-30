import { Injectable } from '@angular/core';
import { Config } from '@spartacus/core';

/**
 * What a shop can set. There is no address, no key and no model here: the storefront only asks SAP Commerce,
 * and the assistant shows itself where SAP Commerce offers one.
 */
@Injectable({ providedIn: 'root', useExisting: Config })
export abstract class ShoppingAssistantConfig {
  shoppingAssistant?: {
    /** The region of a language in a base site, for the voice. For example 'apparel-uk-spa': { en: 'en-GB' }. Without it, English is en-US. */
    locales?: Record<string, Record<string, string>>;
  };
}

declare module '@spartacus/core' {
  interface Config extends ShoppingAssistantConfig {}
}
