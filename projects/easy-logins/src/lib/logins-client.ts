import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { OccEndpointsService } from '@spartacus/core';
import { firstValueFrom, Observable } from 'rxjs';
import { LoginAnswer, LoginOffer, LoginProblem, LoginResult } from './logins.model';

/** The OCC services of the extension easysociallogin. */
@Injectable({ providedIn: 'root' })
export class LoginsClient {
  private readonly http = inject(HttpClient);
  private readonly endpoints = inject(OccEndpointsService);

  async offers(): Promise<LoginOffer[]> {
    return (await this.ask(this.http.get<{ logins: LoginOffer[] }>(this.endpoints.buildUrl('easyLogins')))).logins;
  }

  /** @param secret whose hash is in the ID token. Only this browser knows it. */
  token(provider: string, answer: LoginAnswer, secret: string, password?: string): Promise<LoginResult> {
    return this.ask(this.http.post<LoginResult>(this.endpoints.buildUrl('easyLoginToken'), { provider, ...answer, secret, password }));
  }

  private async ask<T>(answer: Observable<T>): Promise<T> {
    try {
      return await firstValueFrom(answer);
    } catch (e) {
      throw new LoginProblem((e as HttpErrorResponse).error?.code ?? 'NOT_AVAILABLE');
    }
  }
}
