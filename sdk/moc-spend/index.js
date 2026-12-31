/**
 * Local accounting for fictional MOC. No signing, network requests or funds.
 * All times are integer seconds on a monotonic clock supplied by the host.
 */
export const version = "moc-spend/log@1";
export const groupVersion = "moc-spend/log@2";
export const maxLogBytes = 2 * 1024 * 1024;
const scale = 1000000n;
const maxAmount = 999999999999999999n;
const encoder = new TextEncoder();
const req = (value, why = "invalid_input") => {
  if (!value) throw new TypeError(why);
};
const token = (s) =>
  typeof s === "string" && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/.test(s);
const natural = (n, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && !Object.is(n, -0) && n >= 0 && n <= max;
const digest = (s) => typeof s === "string" && /^[a-f0-9]{64}$/.test(s);
const plain = (x) =>
  x !== null &&
  typeof x === "object" &&
  Object.getPrototypeOf(x) === Object.prototype;
const shape = (obj, names) => {
  const keys = names.split(" ");
  req(
    plain(obj) &&
      Reflect.ownKeys(obj).length === keys.length &&
      keys.every((k) => {
        const d = Object.getOwnPropertyDescriptor(obj, k);
        return d && d.enumerable && Object.hasOwn(d, "value");
      }),
    "unexpected_fields",
  );
};
function list(items, maximum, minimum = 1) {
  req(
    Array.isArray(items) &&
      items.length >= minimum &&
      items.length <= maximum &&
      Reflect.ownKeys(items).length === items.length + 1,
    "bad_list",
  );
  for (let i = 0; i < items.length; i++)
    req(
      Object.hasOwn(
        Object.getOwnPropertyDescriptor(items, String(i)) ?? {},
        "value",
      ),
      "bad_list",
    );
}
function copy(o) {
  return structuredClone(o);
}
function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}
// One micro-unit is a local precision choice, not a chain denomination.
export function parseMoc(s) {
  req(
    typeof s === "string" && /^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/.test(s),
    "moc_decimal_string",
  );
  const [whole, fraction = ""] = s.split(".");
  return BigInt(whole) * scale + BigInt(fraction.padEnd(6, "0"));
}
export function formatMoc(n) {
  req(typeof n === "bigint" && n >= 0n && n <= maxAmount, "moc_range");
  const frac = String(n % scale).padStart(6, "0");
  return (
    String(n / scale) +
    "." +
    frac.slice(0, 3) +
    frac.slice(3).replace(/0+$/, "")
  );
}
function positive(s) {
  const n = parseMoc(s);
  req(n > 0n, "zero_amount");
  return n;
}
function fixed(s) {
  return formatMoc(parseMoc(s));
}
export async function hashData(content) {
  req(
    typeof content === "string" || content instanceof Uint8Array,
    "data_bytes",
  );
  const b = typeof content === "string" ? encoder.encode(content) : content;
  req(b.byteLength > 0 && b.byteLength <= 16 * 1024 * 1024, "data_size");
  const hash = await globalThis.crypto.subtle.digest("SHA-256", b);
  return Array.from(new Uint8Array(hash), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
}
function jobPolicy(input) {
  shape(input, "id buyer seller item priceCeiling limit evidence");
  const { id, buyer, seller, item, priceCeiling, limit, evidence: p } = input;
  req(
    [id, buyer, seller, item].every(token) && buyer !== seller,
    "invalid_job",
  );
  positive(priceCeiling);
  positive(limit);
  let evidence;
  const kind = plain(p) && Object.getOwnPropertyDescriptor(p, "kind")?.value;
  if (kind === "data") {
    shape(p, "kind digest validFrom validUntil");
    req(
      digest(p.digest) &&
        natural(p.validFrom) &&
        natural(p.validUntil) &&
        p.validUntil > p.validFrom,
      "bad_data_policy",
    );
    evidence = {
      kind: "data",
      digest: p.digest,
      validFrom: p.validFrom,
      validUntil: p.validUntil,
    };
  } else {
    shape(p, "kind maxWh maxWatts maxGap");
    req(
      p.kind === "meter" &&
        natural(p.maxWh, 1e8) &&
        natural(p.maxWatts, 1e7) &&
        natural(p.maxGap, 86400) &&
        Math.min(p.maxWh, p.maxWatts, p.maxGap) > 0,
      "bad_meter_policy",
    );
    evidence = {
      kind: "meter",
      maxWh: p.maxWh,
      maxWatts: p.maxWatts,
      maxGap: p.maxGap,
    };
  }
  return {
    id,
    buyer,
    seller,
    item,
    priceCeiling: fixed(priceCeiling),
    limit: fixed(limit),
    evidence,
  };
}
// Each job belongs directly to one group. Its reservation also consumes
// room in every ancestor. Parents come first so cycles cannot be declared.
function defineGroups(input, policy) {
  list(input, 128);
  const available = new Set(policy.jobs.map((job) => job.id));
  const groups = [],
    seen = new Map();
  const budget = parseMoc(policy.budget);
  for (let i = 0; i < input.length; i++) {
    shape(input[i], "id parent limit jobs");
    const { id, parent, limit, jobs } = input[i];
    req(token(id) && !seen.has(id), "group_id");
    const root = parent === null;
    req(root || (token(parent) && seen.has(parent)), "group_parent");
    const upper = root ? null : seen.get(parent);
    const depth = upper ? upper.depth + 1 : 1;
    req(depth <= 8, "group_depth");
    const cap = positive(limit);
    req(cap <= (upper?.cap ?? budget), "group_budget");
    list(jobs, 64, 0);
    const members = [];
    for (let k = 0; k < jobs.length; k++) {
      const key = jobs[k];
      req(token(key) && available.delete(key), "group_job");
      members.push(key);
    }
    if (upper) upper.used = true;
    seen.set(id, { depth, cap, used: members.length > 0 });
    groups.push({ id, parent, limit: formatMoc(cap), jobs: members });
  }
  req(available.size === 0, "ungrouped_job");
  for (const row of seen.values()) req(row.used, "empty_branch");
  return groups;
}

export function definePolicy(input) {
  const grouped = plain(input) && Object.hasOwn(input, "groups");
  shape(input, "id budget start end jobs" + (grouped ? " groups" : ""));
  const { id, budget, start, end, jobs } = input;
  req(
    token(id) && natural(start) && natural(end) && end > start,
    "policy_window",
  );
  list(jobs, 64);
  const unique = [];
  for (let i = 0; i < jobs.length; i++) unique.push(jobPolicy(jobs[i]));
  req(new Set(unique.map((j) => j.id)).size === jobs.length, "duplicate_job");
  const policy = { id, budget: fixed(budget), start, end, jobs: unique };
  if (grouped) policy.groups = defineGroups(input.groups, policy);
  return policy;
}

// Reject missing, ambiguous and unrelated data before copying anything into a journal.
function normalize(c) {
  const base = "type id job at order seller";
  const extras = {
    reserve: "buyer item currency network units unitPrice expiresAt",
    deliver: "digest",
    meter: "record",
    confirm: "transaction amount currency network",
    decline: "",
    refund: "transaction credit amount currency network",
  };
  req(
    plain(c) &&
      typeof Object.getOwnPropertyDescriptor(c, "type")?.value === "string" &&
      Object.hasOwn(extras, c.type),
    "unknown_action",
  );
  const suffix = extras[c.type];
  const fields = base + (suffix ? " " + suffix : "");
  shape(c, fields);
  const command = {};
  for (const k of fields.split(" ")) {
    let v = c[k];
    if (k === "at" || k === "expiresAt") req(natural(v), "bad_time");
    else if (k === "units") req(natural(v, 1e8) && v > 0, "bad_quantity");
    else if (k === "unitPrice" || k === "amount") {
      positive(v);
      v = fixed(v);
    } else if (k === "digest") req(digest(v), "bad_digest");
    else if (k === "record") v = meterRecord(v);
    else req(token(v), "invalid_identifier");
    command[k] = v;
  }
  return command;
}
function meterRecord(r) {
  shape(r, "format station job samples claimedWh closed");
  req(
    r.format === "mossland/charge-meter@1" &&
      token(r.station) &&
      token(r.job) &&
      typeof r.closed === "boolean",
    "bad_record",
  );
  req(r.claimedWh === null || natural(r.claimedWh, 1e8), "bad_claim");
  list(r.samples, 256);
  const samples = r.samples.map((pair) => {
    list(pair, 2);
    req(
      pair.length === 2 && natural(pair[0], 31536000) && natural(pair[1], 1e8),
      "bad_reading",
    );
    return [pair[0], pair[1]];
  });
  return {
    format: r.format,
    station: r.station,
    job: r.job,
    samples,
    claimedWh: r.claimedWh,
    closed: r.closed,
  };
}
function measure(c, j, x) {
  const { record: r } = c;
  if (r.job !== j.id || r.station !== j.seller) return "meter_scope";
  if (r.samples[0][0] !== 0 || r.samples[0][1] !== 0) return "meter_origin";
  for (let i = 1; i < r.samples.length; i++) {
    const [t, wh] = r.samples[i],
      [t0, w0] = r.samples[i - 1];
    const seconds = t - t0;
    if (seconds <= 0 || wh < w0) return "meter_sequence";
    if (seconds > j.evidence.maxGap) return "meter_gap";
    if ((wh - w0) * 3600 > j.evidence.maxWatts * seconds) return "meter_power";
  }
  const [t, wh] = r.samples.at(-1);
  if (c.at - x.at < t) return "future_reading";
  if (wh > x.units) return "over_delivery";
  if (!r.closed || r.claimedWh === null) return "meter_pending";
  if (r.claimedWh !== wh) return "bill_mismatch";
  if (!wh || r.samples.length < 2) return "no_delivery";
  return wh;
}

// Parse a bounded JSON text with unique keys, integer counters and stable encoding.
// Insignificant whitespace is allowed, including inside indented sample files.
export function readRecord(text) {
  req(
    typeof text === "string" &&
      text.length <= maxLogBytes &&
      encoder.encode(text).length <= maxLogBytes,
    "record_size",
  );
  let depth = 0,
    inString = false,
    escaped = false;
  const parts = [];
  for (let i = 0, from = 0; i < text.length; i++) {
    const c = text[i];
    if (!inString && /[ \t\n\r]/.test(c)) {
      if (i > from) parts.push(text.slice(from, i));
      from = i + 1;
    } else {
      if (!inString && (c === "[" || c === "{"))
        req(++depth <= 16, "record_depth");
      if (!inString && (c === "]" || c === "}")) depth--;
      if (c === '"' && !escaped) inString = !inString;
      escaped = c === "\\" && !escaped;
      if (i === text.length - 1) parts.push(text.slice(from));
    }
  }
  const value = JSON.parse(text);
  req(JSON.stringify(value) === parts.join(""), "record_encoding");
  return value;
}

const lifecycle = (s) =>
  s.declined
    ? "declined"
    : s.charged > 0n
      ? s.refunded === s.charged
        ? "refunded"
        : "paid"
      : s.checked !== null
        ? "verified"
        : s.held > 0n
          ? "reserved"
          : "idle";
const approved = new Set([
  "reserved",
  "verified",
  "paid",
  "declined",
  "refunded",
  "duplicate",
]);
export function createBook(config) {
  const policy = definePolicy(config);
  const jobs = new Map(policy.jobs.map((j) => [j.id, j]));
  const budget = parseMoc(policy.budget);
  const actions = [],
    byId = new Map(),
    transactions = new Set(),
    orders = new Set();
  const slots = new Map(
    policy.jobs.map((j) => [
      j.id,
      {
        charged: 0n,
        held: 0n,
        refunded: 0n,
        declined: false,
        quote: null,
        observed: null,
        proof: null,
        checked: null,
        transaction: null,
      },
    ]),
  );
  // Compile the trusted tree once. Balances are always derived from slots:
  // a refund, partial delivery or decline never needs a separate counter.
  const grouped = Object.hasOwn(policy, "groups");
  const groups = new Map(),
    paths = new Map();
  if (grouped) {
    for (const group of policy.groups) {
      const row = { ...group, cap: parseMoc(group.limit), slots: [] };
      row.lineage = [row, ...(groups.get(row.parent)?.lineage ?? [])];
      groups.set(group.id, row);
      for (const key of group.jobs) {
        paths.set(key, row.lineage);
        for (const upper of row.lineage) upper.slots.push(slots.get(key));
      }
    }
  }
  function usage(group) {
    let held = 0n,
      spent = 0n;
    for (const slot of group.slots) {
      held += slot.held;
      spent += slot.charged - slot.refunded;
    }
    const room = group.cap - spent - held;
    req(room >= 0n, "overdrawn_group");
    return { held, spent, room };
  }
  function groupBalances(total) {
    const remainders = new Map([[null, parseMoc(total.available)]]);
    return Array.from(groups.values(), (group) => {
      const { held, spent, room } = usage(group);
      const ancestor = remainders.get(group.parent);
      const effective = room < ancestor ? room : ancestor;
      remainders.set(group.id, effective);
      return {
        id: group.id,
        parent: group.parent,
        limit: group.limit,
        held: formatMoc(held),
        spent: formatMoc(spent),
        remaining: formatMoc(room),
        available: formatMoc(effective),
      };
    });
  }
  let clock = 0;
  function balance() {
    let held = 0n,
      spent = 0n;
    for (const s of slots.values()) {
      spent += s.charged - s.refunded;
      held += s.held;
      req(
        s.refunded <= s.charged && s.held >= 0n && s.refunded >= 0n,
        "invalid_state",
      );
    }
    const available = budget - spent - held;
    req(spent >= 0n && available >= 0n, "overdrawn");
    return {
      spent: formatMoc(spent),
      held: formatMoc(held),
      available: formatMoc(available),
    };
  }
  function snapshot() {
    const total = balance();
    return {
      policy: policy.id,
      budget: policy.budget,
      ...total,
      ...(grouped ? { groups: groupBalances(total) } : {}),
      revision: actions.length,
      at: clock,
      jobs: Array.from(slots, ([id, s]) => ({
        id,
        status: lifecycle(s),
        order: s.quote?.order ?? null,
        charged: formatMoc(s.charged),
        refunded: formatMoc(s.refunded),
        held: formatMoc(s.held),
        due: s.checked === null ? null : formatMoc(s.checked),
        net: formatMoc(s.charged - s.refunded),
        transaction: s.transaction,
      })),
    };
  }
  function handle(c, j, s) {
    if (!j) return "job_scope";
    if (c.seller !== j.seller) return "seller";
    if (
      Object.hasOwn(c, "currency") &&
      (c.currency !== "MOC" || c.network !== "simulation")
    )
      return "asset";
    if (c.type === "reserve") {
      if (c.buyer !== j.buyer || c.item !== j.item) return "scope";
      if (s.quote) {
        const prior = { ...s.quote, id: c.id, at: c.at };
        return same(prior, c) ? "duplicate" : "order_conflict";
      }
      if (orders.has(c.order)) return "order_conflict";
      if (
        c.at < policy.start ||
        c.at >= policy.end ||
        c.expiresAt <= c.at ||
        c.expiresAt > policy.end
      )
        return "expired";
      const kind = j.evidence.kind;
      if (
        (kind === "data" && c.units !== 1) ||
        (kind === "meter" && c.units > j.evidence.maxWh)
      )
        return "quantity";
      const price = parseMoc(c.unitPrice);
      if (price > parseMoc(j.priceCeiling)) return "price";
      const value = price * BigInt(c.units);
      if (value > parseMoc(j.limit)) return "job_limit";
      if (value > parseMoc(balance().available)) return "budget";
      if (grouped && paths.get(j.id).some((group) => usage(group).room < value))
        return "group_limit";
      s.held = value;
      s.quote = c;
      orders.add(c.order);
      return "reserved";
    }
    if (!s.quote || s.quote.order !== c.order) return "no_reservation";
    if (c.type === "refund") {
      if (c.transaction !== s.transaction || !s.charged)
        return "unknown_payment";
      if (transactions.has(c.credit)) return "credit_conflict";
      const amt = parseMoc(c.amount);
      if (amt > s.charged - s.refunded) return "over_refund";
      s.refunded += amt;
      transactions.add(c.credit);
      return "refunded";
    }
    if (c.type === "decline") {
      if (s.charged > 0n) return "already_paid";
      if (s.declined) return "duplicate";
      // An explicit rejection can release an unused hold, not erase
      // delivery or a positive meter reading that still needs resolution.
      if (s.proof || s.observed?.samples.at(-1)[1] > 0)
        return "delivery_started";
      s.held = 0n;
      s.checked = null;
      s.declined = true;
      return "declined";
    }
    if (s.declined) return "closed";
    if (c.type === "confirm") {
      if (s.checked === null) return "unverified";
      if (parseMoc(c.amount) !== s.checked) return "amount";
      if (s.transaction)
        return s.transaction === c.transaction ? "duplicate" : "already_paid";
      if (transactions.has(c.transaction)) return "transaction_conflict";
      s.transaction = c.transaction;
      transactions.add(c.transaction);
      s.held = 0n;
      s.charged = s.checked;
      return "paid";
    }
    // Neither a late delivery nor silence releases a hold. A late reply
    // for a delivery checked on time still needs to be accounted for.
    if (s.proof) {
      const prior = { ...s.proof, id: c.id, at: c.at };
      return same(prior, c) ? "duplicate" : "proof_conflict";
    }
    if (c.at >= s.quote.expiresAt) return "expired";
    let units = 1;
    if (c.type === "deliver") {
      if (j.evidence.kind !== "data") return "wrong_evidence";
      if (c.at < j.evidence.validFrom || c.at >= j.evidence.validUntil)
        return "stale";
      if (c.digest !== j.evidence.digest) return "content";
    } else {
      if (j.evidence.kind !== "meter") return "wrong_evidence";
      units = measure(c, j, s.quote);
      if (
        typeof units !== "string" ||
        ["meter_pending", "bill_mismatch", "no_delivery"].includes(units)
      ) {
        // A correction may change the bill. It must preserve every valid
        // reading and may extend only a still-open meter trace.
        const prior = s.observed,
          record = c.record;
        if (
          prior &&
          ((prior.closed &&
            (!record.closed ||
              prior.samples.length !== record.samples.length)) ||
            !same(prior.samples, record.samples.slice(0, prior.samples.length)))
        )
          return "meter_conflict";
        s.observed = record;
      }
      if (typeof units === "string") return units;
    }
    s.proof = c;
    s.checked = BigInt(units) * parseMoc(s.quote.unitPrice);
    req(s.checked > 0n && s.checked <= s.held, "invalid_due");
    return "verified";
  }
  function submit(input) {
    const c = normalize(input);
    if (byId.has(c.id)) {
      const prior = byId.get(c.id);
      req(same(c, prior.command), "id_conflict");
      return { ...copy(prior.result), replayed: true, paymentRecorded: false };
    }
    req(actions.length < 192, "book_full");
    req(c.at >= clock, "clock_reversed");
    const current = slots.get(c.job);
    const code = handle(c, jobs.get(c.job), current);
    clock = c.at;
    const result = {
      revision: actions.length + 1,
      accepted: approved.has(code),
      code,
      status: current ? lifecycle(current) : "unknown",
      ...balance(),
    };
    const event = { command: c, result };
    actions.push(event);
    byId.set(c.id, event);
    return { ...result, replayed: false, paymentRecorded: code === "paid" };
  }
  function exportLog() {
    const record = {
      format: grouped ? groupVersion : version,
      simulation: true,
      policy,
      events: actions,
      final: snapshot(),
    };
    const out = JSON.stringify(record);
    req(encoder.encode(out).length <= maxLogBytes, "record_size");
    return out;
  }
  return Object.freeze({ submit, snapshot, exportLog });
}

// Always provide a policy obtained separately. The copy in a file alone
// cannot establish that the host authorized its limits or payees.
export function restore(config, text) {
  const manifest = definePolicy(config);
  const log = readRecord(text);
  req(
    log?.format ===
      (Object.hasOwn(manifest, "groups") ? groupVersion : version) &&
      log.simulation === true &&
      same(manifest, log.policy),
    "policy_mismatch",
  );
  req(Array.isArray(log.events) && log.events.length <= 192, "bad_history");
  const book = createBook(manifest);
  for (const e of log.events) book.submit(e.command);
  req(book.exportLog() === JSON.stringify(log), "different_replay");
  return book;
}
export function verify(config, text) {
  try {
    return { ok: true, snapshot: restore(config, text).snapshot() };
  } catch {
    return { ok: false, reason: "unverified_record" };
  }
}

// A lookup can have a new order ID and still ask for content already bought.
// This read-only check is for version-based subscriptions with reuse rights.
// It cannot authorize a charge or infer whether the reference itself is true.
export function inspectRefresh(config, journal, query) {
  shape(query, "job at");
  const { job, at } = query;
  req(token(job) && natural(at), "invalid_lookup");
  const policy = definePolicy(config);
  const snapshot = restore(policy, journal).snapshot();
  const index = policy.jobs.findIndex((x) => x.id === job);
  req(
    index >= 0 && policy.jobs[index].evidence.kind === "data",
    "unknown_lookup",
  );
  const target = policy.jobs[index];
  const active = (rule) => rule.validFrom <= at && at < rule.validUntil;
  const review = (reason) => ({ action: "review", reason });
  if (at < snapshot.at) return review("clock_reversed");
  if (at < policy.start || at >= policy.end || !active(target.evidence))
    return review("stale");
  if (snapshot.jobs[index].status !== "idle") return review("existing_order");
  const sameItem = policy.jobs
    .map((rule, i) => ({ rule, line: snapshot.jobs[i] }))
    .filter(
      ({ rule, line }) =>
        line.status !== "idle" &&
        rule.buyer === target.buyer &&
        rule.seller === target.seller &&
        rule.item === target.item &&
        rule.evidence.kind === "data",
    );
  const matches = sameItem.filter(
    ({ rule }) => rule.evidence.digest === target.evidence.digest,
  );
  if (
    matches.some(
      ({ line }) => line.status === "reserved" || line.status === "verified",
    )
  )
    return review("pending_order");
  if (matches.some(({ line }) => parseMoc(line.refunded) > 0n))
    return review("credited_order");
  const usable = matches.find(
    ({ rule, line }) => line.status === "paid" && active(rule.evidence),
  );
  if (usable) return { action: "reuse", source: usable.line.id };
  return {
    action: "request_quote",
    reason: matches.some(({ line }) => line.status === "paid")
      ? "expired_copy"
      : sameItem.some(({ line }) => line.status === "paid")
        ? "changed_version"
        : "first_version",
  };
}
