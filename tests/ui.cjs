const { chromium } = require(
    process.env.PLAYWRIGHT_MODULE || "playwright-core",
  ),
  assert = require("node:assert");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ["--disable-extensions"],
  });
  try {
    const page = await b.newPage({ viewport: { width: 1140, height: 772 } });
    page.setDefaultTimeout(2500);
    page.on("pageerror", console.error);
    await page.addInitScript(() => {
      window.__TAURI__ = {
        core: {
          invoke: async (cmd, p) => {
            if (cmd === "status")
              return { key: "CommandOrControl+Shift+Space" };
            if (cmd === "save_data") localStorage.data = JSON.stringify(p.data);
            if (cmd === "read_data")
              return JSON.parse(localStorage.data || "null");
            if (cmd === "put") window.got = p;
          },
        },
        event: { listen: async () => {} },
      };
    });
    const url =
      require("node:url").pathToFileURL(
        require("node:path").resolve(__dirname, "../web"),
      ).href + "/";
    if (process.env.PREVIEW) {
      await page.setViewportSize({ width: 1140, height: 910 });
    }
    await page.goto(url + "index.html");
    await page.waitForSelector("article");

    if (process.env.PREVIEW) {
      for (const colorScheme of ["light", "dark"]) {
        await page.emulateMedia({ colorScheme });
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: process.env.PREVIEW + colorScheme + ".png",
        });
      }
    }
    await page.setViewportSize({ width: 1140, height: 772 });
    assert.equal(await page.locator("article").count(), 9);
    if (process.env.PREVIEW) {
      await page.setViewportSize({ width: 620, height: 388 });
      await page.goto(url + "quick.html");
      await page.waitForSelector("#results button");
      await page.fill("#query", "re");
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: process.env.PREVIEW + "quick.png" });
      await page.setViewportSize({ width: 1140, height: 772 });
      await page.goto(url + "index.html");
    }
    const click = (x) => page.locator(x).first().click();
    await click("[data-act=new]");
    await page.fill("[name=title]", "A test");
    await page.fill("[name=key]", "reel");
    await page.fill("textarea", "Test + è <script>\n");
    await click("[type=submit]");
    assert.match(await page.innerText("#error"), /in use/);
    await page.fill("[name=key]", "re");
    await click("[type=submit]");
    await page.reload();
    await page.waitForSelector("article");
    assert.equal(await page.locator("article").count(), 10);
    await page.fill("#search", "/re");
    assert.equal(await page.innerText(".title >> nth=0"), "A test");
    await click("[data-act=copy]");
    assert.equal(await page.evaluate(() => got.text), "Test + è <script>\n");
    await click("[data-act=category]");
    await page.fill("[name=name]", "Test");
    await click("[type=submit]");
    await click("#rename");
    await click("[data-act=removeCat]");
    await click("[type=submit]");
    await click("[data-act=list]");
    assert.equal(await page.locator(".list article").count(), 10);
    await click("[data-act=star]");
    await click("[data-id=star]");
    assert.equal(await page.locator("article").count(), 3);
    await click("[data-act=settings]");
    await page.selectOption("#key", { index: 2 });
    await click("[type=submit]");
    await page.setViewportSize({ width: 840, height: 550 });
    await click("[data-act=new]");
    assert.equal(
      await page.evaluate(
        () =>
          document.querySelector("dialog").scrollWidth <=
          document.querySelector("dialog").clientWidth,
      ),
      true,
    );
    await page.keyboard.press("Escape");
    await page.goto(url + "quick.html");
    await page.fill("input", "reel");
    await page.keyboard.press("Enter");
    assert.equal(
      await page.evaluate(() => got.text.startsWith("Suggest")),
      true,
    );
    assert.deepEqual(await page.evaluate(() => Object.keys(got).sort()), [
      "id",
      "quick",
      "text",
    ]);
    assert.equal(await page.evaluate(() => got.quick), true);
    assert.equal((await page.innerText("#go")).trim(), "Copy");
    console.log("OK");
  } finally {
    await b.close();
  }
})();
