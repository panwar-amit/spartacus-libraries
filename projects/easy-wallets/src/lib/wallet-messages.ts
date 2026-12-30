import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { GlobalMessageService, GlobalMessageType, HttpErrorHandler, Priority } from '@spartacus/core';
import { WalletProblem } from './wallets.model';
import { problemTexts } from './wallets.translations';

/** Tells the customer what went wrong, with a text for each problem that they can do something about. */
@Injectable({ providedIn: 'root' })
export class WalletMessages {
  private readonly messages = inject(GlobalMessageService);

  show(problem: unknown): void {
    const code = problem instanceof WalletProblem ? problem.code : 'REFUSED';
    this.messages.add({ key: `easyWallets.problem.${code in problemTexts ? code : 'REFUSED'}` }, GlobalMessageType.MSG_TYPE_ERROR);
  }
}

/** Keeps Spartacus from adding its own general message, such as "Already exists", to a problem that this library explains. */
@Injectable({ providedIn: 'root' })
export class WalletErrorHandler extends HttpErrorHandler {
  override hasMatch(answer: HttpErrorResponse): boolean {
    return /\/easy\/wallets(\/|$|\?)/.test(answer.url ?? '') || answer.error?.errors?.[0]?.type === 'WalletProblem';
  }

  handleError(): void {
    // The place that asked shows the message.
  }

  override getPriority(): Priority {
    return Priority.HIGH;
  }
}
