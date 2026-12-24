// What every page must keep at every width and in every language.
import assert from "node:assert/strict";

/**
 * `labels` names the parts that are labels of a picture. They may be smaller
 * than the text to read, but never below 12 pixels. `bars` names charts whose
 * bars can be pressed.
 */
export async function layout(page, lang, label, { labels, type = 13, bars } = {}) {
  const check = ({ lang, labels, type, bars }) => {
    const problems = [],
      root = document.documentElement,
      edge = parseFloat(getComputedStyle(document.body).paddingRight),
      limit = root.clientWidth - edge;
    if (root.scrollWidth > root.clientWidth)
      problems.push(`page is ${root.scrollWidth}px wide`);
    const seen = (e) =>
      e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    const name = (e) =>
      `${e.tagName.toLowerCase()}${e.id && "#" + e.id} "${e.textContent.trim().slice(0, 24)}"`;
    for (const e of document.body.querySelectorAll("*")) {
      const style = getComputedStyle(e),
        { width, height, right } = e.getBoundingClientRect();
      if (!width || !height || !seen(e)) continue;
      if (e.closest("svg, script")) continue;
      // Half the handle of a slider may reach into the margin.
      if (e.type !== "range" && right > limit + 1.5)
        problems.push(`${name(e)} ends ${right - limit}px past the margin`);
      if (e.matches("a, button, select, input, summary") && !e.closest("p, td")) {
        // A box to tick is pressed anywhere on its label.
        const area = e.matches("[type=checkbox]") ? (e.closest("label") ?? e) : e,
          size = area.getBoundingClientRect();
        // The bars of a chart are narrow, but a slider beside it does the same.
        if ((size.width < 40 && !(bars && e.closest(bars))) || size.height < 40)
          problems.push(`${name(e)} is ${size.width}x${size.height}`);
      }
      if (e.matches("button:not(.pin)") && e.scrollWidth > e.clientWidth + 1)
        problems.push(
          `${name(e)} holds ${e.scrollWidth}px in ${e.clientWidth}px`,
        );
      const text = [...e.childNodes].some(
        (n) => n.nodeType === 3 && n.textContent.trim(),
      );
      const least = labels && e.closest(labels) ? 12 : type;
      if (text && parseFloat(style.fontSize) < least)
        problems.push(`${name(e)} has ${style.fontSize} type`);
    }
    // Words of another language, also those drawn on a canvas. The language
    // menu names itself in all three, and a part may state its own language.
    const words = [document.title, ...(window.drawn ?? [])];
    for (const e of document.querySelectorAll("body *")) {
      if (e.closest("script, style, #language option")) continue;
      if (e.closest("[lang]") !== root) continue;
      if (!seen(e) && !e.closest("details")) continue;
      for (const key of ["aria-label", "aria-valuetext", "title"])
        if (e.hasAttribute(key)) words.push(e.getAttribute(key));
      for (const n of e.childNodes)
        if (n.nodeType === 3) words.push(n.textContent);
    }
    const foreign = {
      ko: /[\u3040-\u30ff]/,
      en: /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/,
      ja: /[\uac00-\ud7af]/,
    }[lang];
    for (const text of words)
      if (foreign.test(text)) problems.push(`"${text.trim()}" is not ${lang}`);
    return problems;
  };
  const problems = await page.evaluate(check, { lang, labels, type, bars });
  assert.deepEqual([...new Set(problems)], [], label);
}

/**
 * Move a slider from its start to its end: every control and every picture
 * must stay where it is. Returns what moved, as "#time at 40%: #play by 0,54".
 * `ignore` names the parts that are meant to move, such as marks on a globe.
 */
export const steady = ({ slider, ignore }) => {
  const input = document.querySelector(slider),
    [low, high] = [Number(input.min || 0), Number(input.max || 100)];
  const parts = [
    ...document.querySelectorAll("button, select, input, canvas"),
  ].filter((e) => !ignore || !e.closest(ignore));
  // Some sliders are transparent and lie over a picture: they count as well.
  const place = (e) => {
    const { left, top, width, height } = e.getBoundingClientRect();
    return e.checkVisibility() && width && height
      ? [left + scrollX, top + scrollY, width, height]
      : null;
  };
  const go = (part) => {
    input.value = low + (high - low) * part;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const before = input.value,
    first = new Map(),
    moved = [];
  for (const part of [0, 0.05, 0.2, 0.4, 0.6, 0.8, 0.95, 1, 0]) {
    go(part);
    for (const e of parts) {
      const now = place(e),
        then = first.get(e);
      // A button may appear on the way, but from then on it stays.
      if (now && !then) first.set(e, now);
      const by = now && then && now.map((v, i) => Math.round(v - then[i]));
      if (by?.some((v) => Math.abs(v) > 1))
        moved.push(
          `${slider} at ${part * 100}%: ${e.tagName} ${e.id} by ${by}`,
        );
    }
  }
  input.value = before;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  return moved;
};

/** Keep what a page writes on its canvases, for the check of its language. */
export const canvasText = () => {
  window.drawn = new Set();
  const { fillText } = CanvasRenderingContext2D.prototype;
  CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) {
    window.drawn.add(String(text));
    return fillText.call(this, text, ...rest);
  };
};
