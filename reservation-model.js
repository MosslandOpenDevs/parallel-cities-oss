// All timestamps are synthetic integer milliseconds. One charge is one test credit.
export function simulate(input, guarded) {
  const { a, b, tie, delay, notice, retry, separate = false } = input;
  if (
    ![a, b, delay].every((n) => Number.isInteger(n) && n >= 0 && n <= 3000) ||
    !["A", "B"].includes(tie) ||
    !["ok", "duplicate", "failed", "mismatch"].includes(notice) ||
    typeof separate !== "boolean" ||
    typeof retry !== "boolean" ||
    typeof guarded !== "boolean"
  )
    throw new TypeError("Invalid scenario");
  const queue = [],
    history = [],
    agents = { A: {}, B: {} },
    ports = [null, null],
    seen = new Set();
  const add = (time, id, type, port = 0) =>
    queue.push({ time, id, type, port, order: queue.length });
  const record = (event, state) => {
    history.push({
      ...event,
      state,
      ports: [...ports],
      agents: structuredClone(agents),
    });
  };
  for (const id of [tie, tie === "A" ? "B" : "A"]) {
    agents[id] = { paid: 0, refunded: 0, ticket: null, hold: null };
    add(id === "A" ? a : b, id, "request", separate && id === "B" ? 1 : 0);
  }
  const priority = {
    expire: 0,
    notice: 1,
    repeat: 1,
    request: 2,
    commit: 3,
    refund: 4,
  };
  while (queue.length) {
    queue.sort(
      (x, y) =>
        x.time - y.time ||
        priority[x.type] - priority[y.type] ||
        x.order - y.order,
    );
    const e = queue.shift(),
      { time, id, type, port } = e,
      s = agents[id];
    function lose() {
      record(e, "busy");
      if (retry && port === 0) add(time + 200, id, "request", 1);
    }
    if (type === "request") {
      record(e, port && !separate ? "retry" : "request");
      if (ports[port]) {
        lose();
        continue;
      }
      if (!guarded) {
        add(time + 120, id, "commit", port);
        continue;
      }
    }
    if (type === "commit" || type === "request") {
      // Optimistic clients pay before the exclusive write. The final gate is mandatory.
      if (notice !== "failed") s.paid++;
      if (ports[port]) {
        if (s.paid > s.refunded) add(time + 80, id, "refund", port);
        lose();
        continue;
      }
      ports[port] = id;
      s.hold = port;
      record(e, "hold");
      add(time + 1000, id, "expire", port);
      add(time + delay, id, "notice", port);
      if (notice === "duplicate") add(time + delay + 50, id, "repeat", port);
    } else if (type === "expire") {
      if (s.hold !== port) continue;
      ports[port] = null;
      s.hold = null;
      record(e, "expired");
      if (guarded && s.paid > s.refunded) add(time + 80, id, "refund", port);
    } else if (type === "refund") {
      s.refunded++;
      record(e, "refund");
    } else {
      e.destination = notice === "mismatch" ? 1 - port : port;
      const key = id + ":" + port;
      if (seen.has(key)) {
        if (!guarded) {
          s.paid++;
          record(e, "extra");
          add(time + 80, id, "refund", port);
        } else record(e, "ignored");
        continue;
      }
      seen.add(key);
      if (s.hold !== port || ports[port] !== id) {
        record(e, notice === "failed" ? "failed" : "late");
        if (!guarded && s.paid > s.refunded) add(time + 80, id, "refund", port);
      } else if (notice === "failed") {
        ports[port] = null;
        s.hold = null;
        record(e, "failed");
      } else if (e.destination !== port) {
        ports[port] = null;
        s.hold = null;
        record(e, "mismatch");
        add(time + 80, id, "refund", port);
      } else {
        record(e, "verified");
        s.ticket = port;
        s.hold = null;
        record(e, "issued");
      }
    }
  }
  return history;
}

// Independent oracle for the two-agent, two-slot case. Each slot has a local
// calendar. No global queue, event snapshots or payment journal are consulted.
export function byResource(input, guarded) {
  const { a, b, tie, retry, separate, delay, notice } = input;
  const lanes = [[{ id: "A", at: a }], []];
  lanes[separate ? 1 : 0].push({ id: "B", at: b });
  const tickets = { A: null, B: null };
  const eligible = delay < 1000 && notice !== "failed" && notice !== "mismatch";
  for (const [port, lane] of lanes.entries()) {
    lane.sort((x, y) => x.at - y.at || (x.id === tie ? -1 : 1));
    let start = Infinity,
      end = -Infinity;
    for (const { id, at } of lane) {
      const claim = at + (guarded ? 0 : 120);
      const busyAtRead = start <= at && at < end;
      if (busyAtRead || claim < end) {
        if (port === 0 && retry)
          lanes[1].push({ id, at: (busyAtRead ? at : claim) + 200 });
        continue;
      }
      start = claim;
      end = eligible ? Infinity : start + Math.min(1000, delay);
      if (eligible) tickets[id] = port;
    }
  }
  return tickets;
}

// Wait ends when the attempt is issued, refused or expires, not at refund.
// A later notification never lengthens a resolved attempt.
export function schedule(events) {
  const rows = [];
  for (const e of events) {
    if (["request", "retry"].includes(e.state)) {
      rows.push({ id: e.id, port: e.port, start: e.time, refunds: 0 });
    }
    const row = rows.find((r) => r.id === e.id && r.port === e.port);
    if (e.state === "refund") row.refunds++;
    if (
      row.end === undefined &&
      ["busy", "issued", "expired", "failed", "mismatch"].includes(e.state)
    ) {
      row.end = e.time;
      row.state = e.state;
    }
  }
  return rows;
}

export function snapshot(config) {
  return {
    simulation: true,
    unit: "ms",
    config,
    payFirst: simulate(config, false),
    holdFirst: simulate(config, true),
  };
}

export function restore(raw) {
  if (typeof raw !== "string" || raw.length > 131072) throw Error("Size");
  const file = JSON.parse(raw),
    c = file.config;
  // Canonical generated tokens contain no spaces. Reject duplicate keys,
  // ambiguous numbers and alternate escapes before reconstructing the trace.
  if (JSON.stringify(file) !== raw.replace(/[ \r\n\t]/g, ""))
    throw Error("Ambiguous trace");
  const allowed = ["a", "b", "tie", "delay", "notice", "retry", "separate"];
  if (
    !c ||
    Object.keys(c).some((k) => !allowed.includes(k)) ||
    ![c.a, c.b, c.delay].every((v) => Number.isInteger(v) && v % 10 === 0) ||
    c.a > 600 ||
    c.b > 600 ||
    c.delay > 2000
  )
    throw Error("Inputs");
  const fresh = snapshot(c);
  if (JSON.stringify(file) !== JSON.stringify(fresh))
    throw Error("Trace mismatch");
  return { ...c, separate: c.separate ?? false };
}

// Transfer only the two possible action sequences. No actor, port, timing,
// notice, purchase record or wallet identifier goes to the receiving page.
export function rewardLog(config) {
  const ticket = simulate(config, true).at(-1).agents.A.ticket;
  return ticket === null ? ["show"] : ["issue", "show"];
}
