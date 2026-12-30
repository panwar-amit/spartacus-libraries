import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { HttpErrorHandler, Priority } from '@spartacus/core';

/** The payment page has its own, clearer texts for these answers. So Spartacus shows none of its own. */
@Injectable({ providedIn: 'root' })
export class PayErrorHandler extends HttpErrorHandler {
  override hasMatch({ url }: HttpErrorResponse): boolean {
    return /\/easy\/pay(\/result)?(\?|$)/.test(url ?? '');
  }

  override handleError(): void {
    // nothing
  }

  override getPriority(): Priority {
    return Priority.HIGH;
  }
}
