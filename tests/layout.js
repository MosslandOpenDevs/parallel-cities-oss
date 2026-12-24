// What every page must keep at every width and in every language.
import assert from "node:assert/strict";

/**
 * `labels` names the parts that are labels of a picture. They may be smaller
 * than the text to read, but never below 12 pixels.
 */
export async function layout(page, lang, label, { labels, type = 13 } = {}) {
  const check = ({ lang, labels, type }) => {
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
      if (e.matches("a, button, select, input, summary") && !e.closest("p, td"))
        if (width < 40 || height < 40)
          problems.push(`${name(e)} is ${width}x${height}`);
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
  const problems = await page.evaluate(check, { lang, labels, type });
  assert.deepEqual([...new Set(problems)], [], label);
}

/** Keep what a page writes on its canvases, for the check of its language. */
export const canvasText = () => {
  window.drawn = new Set();
  const { fillText } = CanvasRenderingContext2D.prototype;
  CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) {
    window.drawn.add(String(text));
    return fillText.call(this, text, ...rest);
  };
};
