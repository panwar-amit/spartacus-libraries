import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { HttpErrorHandler, Priority } from '@spartacus/core';

/** Keeps Spartacus from adding its own general message to a problem that this library explains. */
@Injectable({ providedIn: 'root' })
export class LoginErrorHandler extends HttpErrorHandler {
  override hasMatch(answer: HttpErrorResponse): boolean {
    return /\/easy\/logins(\/|$|\?)/.test(answer.url ?? '');
  }

  handleError(): void {
    // The login page shows the message, next to the buttons.
  }

  override getPriority(): Priority {
    return Priority.HIGH;
  }
}
