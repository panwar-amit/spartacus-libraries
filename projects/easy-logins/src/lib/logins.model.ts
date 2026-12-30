import { InjectionToken, Type } from '@angular/core';

/** What a provider gives back after the customer has logged in there. */
export interface LoginAnswer {
  idToken: string;
  /** Apple gives the name only here, and only the first time. */
  firstName?: string;
  lastName?: string;
}

/** What a button needs to know. */
export interface LoginDrawing {
  clientId: string;
  /** Goes into the ID token, so that it works only for this browser. */
  nonce: string;
  /** For example en or de. */
  language: string;
  done(answer: LoginAnswer): void;
  failed(): void;
}

/** Draws the button of a provider. Google and Apple want their own buttons, drawn by their own scripts. */
export abstract class LoginButton {
  abstract draw(place: HTMLElement, drawing: LoginDrawing): Promise<void>;
}

/** One way to log in. Each comes from a library of its own. */
export interface LoginWay {
  /** As the extension in SAP Commerce calls it. */
  id: string;
  button: Type<LoginButton>;
}

export const LOGIN_WAYS = new InjectionToken<LoginWay[]>('LoginWays');

/** What the shop offers. */
export interface LoginOffer {
  id: string;
  name: string;
  clientId: string;
}

export type LoginResult = { status: 'OK'; tokenId: string; tokenCode: string } | { status: 'CONNECT'; email: string };

/** A login that did not work, with the code of the shop. */
export class LoginProblem extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}
