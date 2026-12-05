// The fit check (helpers.cjs textFit) measures what the browser draws. Dec 5, a new container (Chromium 158): the
// guess box's placeholder checks failed at 320, 390 and 1440 with nothing changed on the page. Chromium now reports a
// text input's clientWidth without its padding, and the checks took `clientWidth - padding`, counting it twice. A
// check measuring with canvas measureText left out letter-spacing, so "Dhaulagiri I" passed beside the roll box while
// it lost its last letter there. Here textFit is held to the browser's own overflow (the text, typed, scrolls the box)
// on the real guess box made 1px too narrow for a text and 1px wider than it: a real clip fails, a fit passes.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { chromium, open, textFit } = require("./helpers.cjs");

let browser;
before(async () => (browser = await chromium.launch()));
after(() => browser.close());

test("the fit check agrees with the browser: a box 1px too narrow for a text fails, 1px wider passes", async () => {
  for (const width of [320, 390, 1440]) {
    const phone = width < 700;
    const vp = { viewport: { width, height: phone ? 844 : 900 }, isMobile: phone, hasTouch: phone };
    const { ctx, page } = await open(browser, vp, "#p-mountains", undefined, { reducedMotion: "reduce" });
    const box = page.getByLabel("Your guess");
    await box.waitFor();
    const style = await box.getAttribute("style");
    // The placeholder, a typical long answer, and a longer one.
    for (const text of [null, "Dhaulagiri I", "Kangchenjunga"]) {
      const [t] = (await textFit(box, [text])).texts;
      for (const by of [-1, 1]) {
        const at = `${width}px, "${t.text}" (${t.width}px) in a box ${by < 0 ? "1px too narrow" : "1px wider"}`;
        // The box's room for text set to the text's width, less or more 1px; its padding and border stay as they are.
        // No transition (reduced motion leaves a 0.001s one on everything, which the page's frozen clock holds).
        await box.evaluate((el, room) => {
          const s = getComputedStyle(el);
          const inset = ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"].reduce((n, k) => n + parseFloat(s[k]), 0);
          Object.assign(el.style, { transition: "none", flex: "none", width: `${room + inset}px` });
        }, t.width + by);
        const { room, texts: [fit] } = await textFit(box, [text]);
        assert.ok(Math.abs(fit.width - t.width) < 0.01, `${at}: the text's width doesn't depend on the box`);
        // The browser's verdict: the same text typed in the box overflows it (and scrolls) or not.
        const overflows = await box.evaluate((el, text) => {
          const was = el.value;
          el.value = text;
          const over = el.scrollWidth > el.clientWidth;
          el.value = was;
          return over;
        }, t.text);
        assert.equal(overflows, by < 0, `${at}: the browser ${overflows ? "overflows" : "fits"} it`);
        assert.equal(fit.fits, by > 0, `${at}: textFit says it ${fit.fits ? "fits" : "doesn't fit"} (room ${room}px)`);
      }
      await box.evaluate((el, style) => (style == null ? el.removeAttribute("style") : el.setAttribute("style", style)), style);
    }
    await ctx.close();
  }
});
