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
    /**
     * The languages in which customers of a base site speak, for example 'india-spa': ['en', 'hi']. With two or more, a small
     * button at the microphone changes between them, and an answer in Hindi is read by a Hindi voice on English pages too.
     */
    spoken?: Record<string, string[]>;
  };
}

declare module '@spartacus/core' {
  interface Config extends ShoppingAssistantConfig {}
}
