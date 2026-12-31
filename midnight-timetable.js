import { $, restoreFocus, put, t, lang, announce } from "./world-ui.js";
import {
  atlas,
  byId,
  slots,
  when,
  stamp,
  plan,
  qualifies,
  utcLabel,
} from "./midnight-model.js";

function join(ids) {
  return new Intl.ListFormat(lang, {
    type: "conjunction",
    style: "short",
  }).format(ids.map((id) => byId(id)[lang]));
}
export function timetable(state, pause, move) {
  const dialog = $("timeline"),
    box = $("slotList");
  let source;
  const moment = (n, o = 0) => {
    const d = stamp(n, o, state.month);
    return d.day + " " + d.time;
  };
  function list(evt) {
    source = evt.currentTarget;
    pause();
    const mode = state.event,
      short = mode && source.id === "where";
    const data = plan(state.month, state.kind);
    const { full, assignments, missed } = data;
    const orders = mode
      ? short
        ? [
            {
              v: state.time,
              ids: atlas
                .filter((c) =>
                  qualifies(c, state.time, state.month, state.kind),
                )
                .map((c) => c.id),
            },
          ]
        : full.map((v, j) => ({ v, ids: assignments[j] }))
      : slots(state.month).map(({ time, list }) => ({
          v: time,
          ids: list.map((c) => c.id),
        }));
    const intro = t(
      "현지 자정이 되는 순서",
      "Order of local midnights",
      "午前0時を迎える順番",
    );
    const task = t(
      `200곳을 모두 포함하는 최소 ${full.length}회 일정`,
      `All cities in ${full.length} sessions`,
      `全都市に必要な最少${full.length}回の予定`,
    );
    const single = t(
      "이 시각에 참여 가능한 도시",
      "Available at this time",
      "この時刻に参加可能な都市",
    );
    put("timelineTitle", mode ? (short ? single : task) : intro);
    const cityNote = t(
      "UTC 기준으로 30분씩 진행합니다. 각 도시를 참여할 수 있는 첫 회차에 한 번만 배정했습니다. 회차를 누르면 해당 시각의 지도를 볼 수 있습니다.",
      "Each meeting runs 30 minutes. Assign each city to the first session it can attend. Choose a session to see that instant on the map.",
      "各回は30分。各都市は参加できる最初の回に一度だけ割り当てます。各回を選ぶと、その時刻を表示します。",
    );
    const timeNote = t(
      "시각을 선택하면 해당 지역으로 이동합니다. 서울은 시각을 비교하기 위한 기준입니다.",
      "Choose a time to centre the map. Seoul is a reference clock.",
      "時刻を選択すると、その地域を表示します。ソウルは比較用の時刻です。",
    );
    const exactNote = t(
      "현지에서 이 시작 시각부터 30분간 참여할 수 있는 곳입니다.",
      "These cities can join for all 30 minutes at this start time.",
      "この時刻から30分間参加できる都市です。",
    );
    put("timeHint", mode ? (short ? exactNote : cityNote) : timeNote);
    announce("closeTime", t("닫기", "Close", "閉じる"));
    $("exceptions").hidden = !mode || short;
    if (mode && !short) {
      put(
        "missedLabel",
        t(
          `두 번으로는 참여할 수 없는 ${missed.length}곳`,
          `${missed.length} cities outside the proposed pair`,
          `2回の案では参加できない${missed.length}都市`,
        ),
      );
      put("missed", join(missed));
    }
    box.replaceChildren();
    for (const [j, { v, ids }] of orders.entries()) {
      const item = document.createElement("button");
      item.dataset.slot = String(v);
      const pre = mode
        ? short
          ? ""
          : t(`${j + 1}회차`, `Session ${j + 1}`, `第${j + 1}回`)
        : utcLabel(-v);
      const k = t(
        ids.length + "곳",
        ids.length === 1 ? "1 city" : ids.length + " cities",
        ids.length + "都市",
      );
      const more = ids.length
        ? join(ids)
        : t(
            "해당 도시가 없습니다.",
            "No eligible cities.",
            "該当する都市はありません。",
          );
      const time = t("서울", "Seoul", "ソウル") + " " + moment(v, 540);
      item.innerHTML = `<span><b>${moment(v)} UTC</b><small>${time}</small></span><span><b>${pre}${pre ? " · " : ""}${k}</b><small>${more}</small></span>`;
      if (
        (!mode &&
          when(v, state.month).reached ===
            when(state.time, state.month).reached) ||
        (mode && v === state.time)
      )
        item.setAttribute("aria-current", "true");
      item.onclick = () => {
        dialog.close();
        move(v, ids[0] ? byId(ids[0]) : state.selected);
      };
      box.append(item);
    }
    dialog.showModal();
    dialog.scrollTop = 0;
    const current = dialog.querySelector("[aria-current=true]");
    if (current && !mode)
      dialog.scrollTop = Math.max(
        0,
        current.offsetTop - dialog.clientHeight * 0.44,
      );
  }
  $("where").onclick = list;
  $("everyone").onclick = list;
  $("closeTime").onclick = () => dialog.close();
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      dialog.close();
  });
  dialog.onclose = () => restoreFocus(dialog, source);
}
