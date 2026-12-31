/** MOC in this simulation is entered as decimal text with at most six decimal places. */
export type Amount = string;
export type Clock = number;
export type Rule =
  | { kind: "data"; digest: string; validFrom: Clock; validUntil: Clock }
  | { kind: "meter"; maxWh: number; maxWatts: number; maxGap: number };
export interface Job {
  id: string;
  buyer: string;
  seller: string;
  item: string;
  priceCeiling: Amount;
  limit: Amount;
  evidence: Rule;
}
export interface SpendingGroup {
  id: string;
  /** Parent groups must come before children. Use null for a root. */
  parent: string | null;
  limit: Amount;
  /** Direct members only. Each policy job must appear exactly once. */
  jobs: string[];
}
export interface Policy {
  id: string;
  budget: Amount;
  start: Clock;
  end: Clock;
  jobs: Job[];
  groups?: SpendingGroup[];
}
export interface MeterRecord {
  format: "mossland/charge-meter@1";
  station: string;
  job: string;
  samples: [number, number][];
  claimedWh: number | null;
  closed: boolean;
}
export interface Identity {
  id: string;
  job: string;
  order: string;
  seller: string;
  at: Clock;
}
export interface Currency {
  currency: "MOC";
  network: "simulation";
}
export type Reserve = Identity &
  Currency & {
    type: "reserve";
    buyer: string;
    item: string;
    units: number;
    unitPrice: Amount;
    expiresAt: Clock;
  };
export type Delivery = Identity & { type: "deliver"; digest: string };
export type Meter = Identity & { type: "meter"; record: MeterRecord };
export type Confirmation = Identity &
  Currency & { type: "confirm"; transaction: string; amount: Amount };
export type Refund = Identity &
  Currency & {
    type: "refund";
    transaction: string;
    credit: string;
    amount: Amount;
  };
export type Decline = Identity & { type: "decline" };
export type Command =
  | Reserve
  | Delivery
  | Meter
  | Confirmation
  | Refund
  | Decline;
export type Status =
  | "idle"
  | "reserved"
  | "verified"
  | "paid"
  | "declined"
  | "refunded";
export type Reason =
  | "reserved"
  | "verified"
  | "paid"
  | "declined"
  | "refunded"
  | "duplicate"
  | "job_scope"
  | "seller"
  | "asset"
  | "scope"
  | "order_conflict"
  | "expired"
  | "quantity"
  | "price"
  | "job_limit"
  | "budget"
  | "group_limit"
  | "no_reservation"
  | "unknown_payment"
  | "credit_conflict"
  | "over_refund"
  | "already_paid"
  | "closed"
  | "unverified"
  | "amount"
  | "transaction_conflict"
  | "proof_conflict"
  | "wrong_evidence"
  | "stale"
  | "content"
  | "delivery_started"
  | "meter_conflict"
  | "meter_scope"
  | "meter_origin"
  | "meter_sequence"
  | "meter_gap"
  | "meter_power"
  | "future_reading"
  | "over_delivery"
  | "meter_pending"
  | "bill_mismatch"
  | "no_delivery";
export interface Balance {
  held: Amount;
  spent: Amount;
  available: Amount;
}
export interface Result extends Balance {
  revision: number;
  accepted: boolean;
  code: Reason;
  status: Status | "unknown";
  replayed: boolean;
  /** True only for the submit call that records a new simulated charge. */
  paymentRecorded: boolean;
}
export interface Line {
  id: string;
  status: Status;
  order: string | null;
  charged: Amount;
  refunded: Amount;
  held: Amount;
  due: Amount | null;
  net: Amount;
  transaction: string | null;
}
export interface GroupBalance extends Balance {
  id: string;
  parent: string | null;
  limit: Amount;
  /** Local headroom. Available is also clipped by every ancestor and the policy. */
  remaining: Amount;
}
export interface Snapshot extends Balance {
  policy: string;
  budget: Amount;
  revision: number;
  at: Clock;
  jobs: Line[];
  groups?: GroupBalance[];
}
export interface Book {
  submit(command: Command): Result;
  snapshot(): Snapshot;
  exportLog(): string;
}
export type Verification =
  | { ok: true; snapshot: Snapshot }
  | { ok: false; reason: "unverified_record" };
export const version: "moc-spend/log@1";
export const groupVersion: "moc-spend/log@2";
export const maxLogBytes: number;
export function definePolicy(input: Policy): Policy;
export function formatMoc(units: bigint): Amount;
export function parseMoc(value: Amount): bigint;
export function readRecord(text: string): unknown;
export function hashData(content: string | Uint8Array): Promise<string>;
export function createBook(config: Policy): Book;
export function restore(config: Policy, text: string): Book;
export function verify(config: Policy, text: string): Verification;

/** A preflight hint for reusable data subscriptions. Never initiates a purchase. */
export type RefreshAdvice =
  | {
      action: "review";
      reason:
        | "clock_reversed"
        | "stale"
        | "existing_order"
        | "pending_order"
        | "credited_order";
    }
  | { action: "reuse"; source: string }
  | {
      action: "request_quote";
      reason: "expired_copy" | "changed_version" | "first_version";
    };
export function inspectRefresh(
  config: Policy,
  journal: string,
  query: { job: string; at: Clock },
): RefreshAdvice;
