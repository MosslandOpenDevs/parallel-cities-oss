import { $, t, put, saveFile } from "./world-ui.js";
import { receipt, inspect } from "./clock-ledger.js";
import { bookingText, ledgerCopy, steps } from "./clock-copy.js";
import { make } from "./clock-view.js";
import { plain, utcOffset } from "./clock-model.js";
let serial = 0;
export const invoice = async (s, cb) => {
  const id = ++serial;
  const ready = s.booking && s.config.show === "receipt";
  $("details").hidden = !ready;
  $("receiptPane").hidden = !ready;
  $("receiptPane").removeAttribute("data-result");
  $("actions").replaceChildren();
  $("download").disabled = $("openAudit").disabled = true;
  $("download").onclick = $("saved").onchange = null;
  put("auditText", "");
  if (!ready) return;
  const { item: r, config: c, booking: b } = s;
  const still = () => id === serial;
  const f = $("receiptPane");
  put("checkedTime", bookingText(r, b));
  put("feeStory", t("검산 중…", "Verifying…", "検算中…"));
  $("balance").replaceChildren();
  $("proof").replaceChildren();
  $("events").replaceChildren();
  f.setAttribute("aria-busy", "true");
  try {
    const book = await receipt(c);
    if (!still()) return;
    if (!book.ok) throw Error("unresolved");
    const { snapshot, request, packages, steps: history } = book;
    const labels = steps();
    const sums = [
      [t("보류", "On hold", "保留"), snapshot.held, "held"],
      [t("지급", "Paid", "支払済"), snapshot.spent, "spent"],
      [t("남은 한도", "Available", "残額"), snapshot.available, "available"],
    ];
    $("balance").replaceChildren(
      ...sums.map(([title, n, key]) => {
        const block = make("div", null, n === "0.000" ? "" : key);
        block.dataset.sum = key;
        block.append(make("small", title), make("b", n), make("small", "MOC"));
        return block;
      }),
    );
    const flow =
      c.bill === "quote"
        ? ["wrong", "sent"]
        : c.bill === "wrong"
          ? ["fixed"]
          : c.bill === "fixed"
            ? ["twice"]
            : c.bill === "sent"
              ? ["retry"]
              : ["quote"];
    const again = t(
      "같은 청구 한 번 더",
      "Repeat confirmation",
      "同じ請求をもう一度",
    );
    const words = {
      wrong: t("다른 시각의 기록 보내기", "Try a wrong time", "別の時刻で試す"),
      sent: t("맞는 기록 보내기", "Send correct record", "正しい記録を送る"),
      fixed: t(
        "맞는 자료로 다시 납품",
        "Send the correction",
        "正しい記録を再提出",
      ),
      twice: again,
      retry: again,
      quote: t("같은 주문 다시 해보기", "Restart this order", "注文を最初から"),
    };
    $("actions").replaceChildren(
      ...flow.map((k, i) => {
        const btn = make(
          "button",
          words[k],
          i === 0 && k !== "quote" ? "solid" : "",
        );
        btn.dataset.pay = k;
        btn.onclick = () => cb(k);
        return btn;
      }),
    );
    put("feeStory", ledgerCopy(c, r));
    const documents = [request.selected, ...packages];
    $("proof").replaceChildren(
      ...documents.map((v, i) => {
        const tag = make("div", null, "evidence");
        const match = v.utc === request.selected.utc;
        tag.dataset.event = v.utc;
        tag.dataset.match = i === 0 ? "expected" : match ? "yes" : "no";
        const name =
          i === 0
            ? t("주문", "Ordered", "注文")
            : i === 2
              ? t("정정본", "Corrected", "訂正")
              : t("수신", "Received", "受信");
        tag.append(
          make("b", name),
          make(
            "span",
            plain(v.source.local) + " · " + utcOffset(v.source.offset),
          ),
          make("span", plain(v.utc.slice(0, -1)) + " UTC"),
          make(
            "strong",
            i === 0
              ? request.choice === "second"
                ? "②"
                : request.choice === "first"
                  ? "①"
                  : ""
              : match
                ? "✓"
                : "×",
          ),
        );
        return tag;
      }),
    );
    $("events").replaceChildren(
      ...history.map((e, i) => {
        const box = make("div");
        box.dataset.state = e.code;
        box.append(
          make("small", String(i + 1).padStart(2, "0")),
          make("b", labels[e.code]),
          make("span", t("지급 ", "Paid ", "支払 ") + e.spent),
        );
        return box;
      }),
    );
    $("download").disabled = $("openAudit").disabled = false;
    $("download").onclick = () =>
      saveFile(
        ["two-clocks", r.city, c.pick, c.bill].join("-") + ".json",
        JSON.stringify(book.proof, null, 2),
        "application/json",
      );
    $("openAudit").onclick = () => {
      $("saved").value = "";
      $("saved").click();
    };
    $("saved").onchange = async () => {
      const file = $("saved").files[0];
      if (!file) return;
      let ok = false;
      try {
        if (file.size > 0 && file.size <= 128 * 1024)
          ok = (await inspect(c, await file.text())).ok;
      } catch {
        /* rejected */
      }
      if (!still()) return;
      $("auditText").dataset.checked = ok ? "ok" : "different";
      put(
        "auditText",
        ok
          ? t(
              "현재 주문과 검수 과정이 일치합니다.",
              "Matches the order and its checks.",
              "注文と検収手順が一致しました。",
            )
          : t(
              "현재 주문과 일치하지 않거나 파일을 읽을 수 없습니다.",
              "File unreadable or not a match for this order.",
              "ファイルを読めないか、この注文と一致しません。",
            ),
      );
    };
    $("auditText").removeAttribute("data-checked");
    f.dataset.result = c.bill;
  } catch (e) {
    if (still()) {
      f.dataset.result = "error";
      put(
        "feeStory",
        t(
          "검산이 끝나지 않아 내보내기를 중단했습니다.",
          "Verification failed. Exports are disabled.",
          "検証を完了できないため、保存を停止しました。",
        ),
      );
      console.warn(e);
    }
  } finally {
    if (still()) f.setAttribute("aria-busy", "false");
  }
};
