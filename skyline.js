import { mass } from "./skyline-model.js";
import { crossings as sites } from "./portal-model.js";
import { number, seconds, titled, tr } from "./site.js";
import { crossings } from "./words.js";

const $ = id => document.getElementById(id);
export function skyline(nodes, original) {
  const reference = mass(original);
  const district = {x:147,z:1496,radius:600};
  let ratio = 1, worker, serial = 0, result;
  let state = () => "";
  const say = (text) => {
    state = text;
    $("effect").textContent = text();
  };
  const cars = (n) => tr(number(n) + "대", number(n) + " cars", number(n) + "台");
  const arrow = (a, b) => a + " → " + b;
  function render(r) {
    result = r;
    const a = r.base, b = r.changed;
    const delta = b.wait-a.wait;
    say(() => {
      const change = (delta > 0 ? "+" : "") + seconds(delta, 1);
      return tr("차 한 대의 대기 ", "Wait per car ", "車一台の待ち時間 ") + change;
    });
    $("metrics").replaceChildren(...[
      [tr("잠실 도착", "Cars to Jamsil", "蚕室に着く車"), arrow(number(r.original), cars(r.target))],
      [tr("전체 통행", "All cars", "すべての車"), arrow(number(a.vehicles), cars(b.vehicles))],
      [tr("평균 대기", "Mean wait", "平均の待ち時間"), arrow(number(a.wait, 1), seconds(b.wait, 1))],
      [tr("동시에 기다린 차, 최대", "Most cars waiting at once", "同時に待つ車の最多"), arrow(number(a.peak), cars(b.peak))],
    ].map(([label, value]) => {
      const row = document.createElement("div"),
        term = document.createElement("dt"),
        amount = document.createElement("dd");
      term.textContent = label;
      amount.textContent = value;
      row.append(term, amount);
      return row;
    }));
    const max = Math.max(...[...a.bridges,...b.bridges].map(q=>q.count));
    const delay = q => q.count ? seconds(q.delay/q.count, 1) : "—";
    $("crossings").replaceChildren(...crossings.map((name,i)=>{
      const u = a.bridges[i], v = b.bridges[i];
      const row = document.createElement("tr"),
        title = document.createElement("th"),
        bars = document.createElement("td");
      title.scope = "row";
      title.textContent = titled(name);
      for (const { count } of [u, v]) {
        const bar = document.createElement("i");
        bar.style.width = 100*count/max + "%";
        bars.append(bar);
      }
      row.append(title, bars, ...[
        arrow(number(u.count), number(v.count)),
        arrow(delay(u), delay(v)),
      ].map((text) => {
        const cell = document.createElement("td");
        cell.textContent = text;
        return cell;
      }));
      return row;
    }));
    const size = number(100*r.ratio, 1) + "%", share = number(100*r.factor, 1) + "%";
    $("ratio").textContent = tr(
      `건물 규모 ${size}, 잠실로 가는 차 ${share}`,
      `Building volume ${size}, cars to Jamsil ${share}`,
      `建物の規模${size}、蚕室に向かう車${share}`,
    ) + (r.capped ? tr(" (상한)", " (limit)", "(上限)") : "");
    $("outcome").hidden = false;
  }
  function update() {
    if (!$("demandLab").open) return;
    const request = {id:++serial, ratio, sensitivity:Number($("response").value),closed:$("closure").checked?0:-1};
    $("outcome").hidden = true;
    result = null;
    say(() => tr("두 도시의 통행을 계산 중…", "Working out both cities…", "二つの街を計算中…"));
    if (!worker) {
      worker = new Worker("./skyline-worker.js",{type:"module"});
      worker.onmessage = ({data})=>{if(data.id===serial) render(data.result);};
      worker.onerror = ()=>{
        say(() => tr(
          "계산을 마치지 못했습니다. 조건을 다시 고르세요.",
          "The calculation did not finish. Choose the settings again.",
          "計算が終わりませんでした。条件を選び直してください。",
        ));
        worker.terminate();
        worker = null;
      };
      Object.assign(request,{nodes,district});
    }
    worker.postMessage(request);
  }
  $("response").onchange = $("closure").onchange = $("demandLab").ontoggle = update;
  $("saveDemand").onclick = ()=>{
    const link = document.createElement("a");
    link.download = "jamsil-demand.json";
    link.href = URL.createObjectURL(new Blob([JSON.stringify({
      synthetic:true,district,crossings:sites, delayUnit:"total seconds",...result
    },null,2)],{type:"application/json"}));
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  return {
    /** Calculate again for other buildings. */
    layer(rows) {
      ratio = mass(rows)/reference;
      update();
    },
    /** Write the result again in the language of the page. */
    words() {
      if (result) render(result);
      else $("effect").textContent = state();
    },
  };
}
