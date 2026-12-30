/** Something the assistant wants the storefront to do. The agentic commerce server checked it already. */
export interface AssistantAction {
  id: string;
  name: string;
  arguments: {
    sku?: string;
    name?: string;
    quantity?: number;
    code?: string;
    page?: string;
    query?: string | null;
    orderCode?: string | null;
  };
}

/** What came of it. The assistant reads the data before it says anything about it. */
export interface ActionResult {
  ok: boolean;
  data: unknown;
}

/** A product that the assistant recommends. Price, picture and stock come from the shop, never from the assistant. */
export interface AssistantProduct {
  sku: string;
  name: string;
}

export type AssistantEvent =
  | { name: 'text'; data: { text: string } }
  | { name: 'status'; data: { doing: string } }
  | { name: 'products'; data: { products: AssistantProduct[] } }
  | { name: 'action'; data: AssistantAction }
  | { name: 'end'; data: { conversation: string; waiting: boolean } }
  | { name: 'error'; data: { code: string; message: string } };

/** What the customer looks at now, so "this one" has a meaning. */
export interface Place {
  sku?: string;
  query?: string;
  signedIn: boolean;
}

export interface AssistantRequest {
  conversation?: string;
  message?: string;
  results?: (ActionResult & { id: string })[];
  place: Place;
}

/** Language and currency of the page, as OCC takes them. */
export interface SiteContext {
  language: string;
  currency: string;
}

/** One line of the chat, in the order in which it is shown. */
export type ChatEntry =
  | { kind: 'customer'; text: string }
  | { kind: 'assistant'; text: string }
  | { kind: 'products'; products: AssistantProduct[] }
  | { kind: 'done'; key: string; params?: Record<string, string | number>; route?: string };
