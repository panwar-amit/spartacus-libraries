import { inject, Injectable } from '@angular/core';
import { WindowRef } from '@spartacus/core';

/** Loads the script of a provider, once, and only on a page that needs it. */
@Injectable({ providedIn: 'root' })
export class ScriptLoader {
  private readonly window = inject(WindowRef);
  private readonly scripts = new Map<string, Promise<void>>();

  load(address: string): Promise<void> {
    const known = this.scripts.get(address);
    if (known) {
      return known;
    }
    const loading = new Promise<void>((done, failed) => {
      const script = this.window.document.createElement('script');
      script.src = address;
      script.onload = () => done();
      script.onerror = () => {
        this.scripts.delete(address); // so that the next page tries again
        script.remove();
        failed(new Error(`${address} did not load`));
      };
      this.window.document.head.appendChild(script);
    });
    this.scripts.set(address, loading);
    return loading;
  }
}
