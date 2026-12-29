const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE || "playwright-core",
);
const { readFileSync } = require("node:fs"),
  http = require("node:http"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const site = path.resolve(__dirname, "../dist/site");
const srv = http.createServer((req, res) => {
  let name =
    new URL(req.url, "http://localhost").pathname.replace(
      /^\/Promptly\//,
      "",
    ) || "index.html";
  const file = path.resolve(site, name);
  try {
    if (!file.startsWith(site + path.sep)) throw Error();
    const data = readFileSync(file);
    res.setHeader(
      "Content-Type",
      {
        ".html": "text/html; charset=utf-8",
        ".js": "application/javascript",
        ".webmanifest": "application/manifest+json",
        ".css": "text/css",
        ".woff2": "font/woff2",
        ".png": "image/png",
      }[path.extname(file)] || "application/octet-stream",
    );
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
(async () => {
  await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
  const url =
    process.env.PWA_URL ||
    "http://127.0.0.1:" + srv.address().port + "/Promptly/";
  const b = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    const c = await b.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    });
    c.setDefaultTimeout(7500);
    const errors = [];
    c.on("page", (p) => {
      p.on("pageerror", (e) => {
        errors.push(e.message);
        console.error(e.message);
      });
      p.on("console", (m) => {
        if (m.type() === "error") console.error(m.text().slice(0, 200));
      });
    });
    await c.addInitScript(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text) => {
            localStorage.testCopy = text;
          },
        },
      }),
    );
    const p = await c.newPage();
    const click = (s) => p.locator(s).first().click();
    await p.goto(url);
    // An explicit relative manifest id resolves against the origin root.
    // Let Chrome use the full start URL so sibling Pages apps stay separate.
    const session = await c.newCDPSession(p);
    const { appId } = await session.send("Page.getAppId");
    assert.equal(appId, url, "PWA identity must include the project path");
    await session.detach();
    await p.waitForSelector("article");
    assert.equal(await p.locator("article").count(), 9);
    await p.evaluate(async () => {
      const sw = navigator.serviceWorker;
      await Promise.race([
        new Promise((resolve) => {
          if (sw.controller) resolve();
          else sw.addEventListener("controllerchange", resolve, { once: true });
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Offline cache failed")), 15000),
        ),
      ]);
    });
    console.log("Offline cache active");
    if (process.env.PREVIEW)
      await p.screenshot({ path: process.env.PREVIEW + "phone.png" });
    await click("#drawer");
    await click('[data-id="star"]');
    assert.equal(await p.locator("article").count(), 2);
    await click("#drawer");
    await click('[data-id="all"]');
    await click('.bar [data-act="new"]');
    await p.fill("[name=title]", "Mobile test");
    await p.fill("[name=key]", "localtest");
    await p.fill("textarea", "Unicode — 📝 <b>private</b>");
    await click("button[type=submit]");
    await p.waitForSelector("dialog:not([open])", { state: "attached" });
    const peer = await c.newPage();
    await peer.goto(url);
    await peer.waitForSelector("article:nth-child(10)");
    await peer.locator("[data-act=star]").first().click();
    await p.waitForSelector("article:first-child .fav");
    await peer.close();
    await c.setOffline(true);
    await p.reload();
    await p.waitForSelector("article:nth-child(10)");
    await click(".mobile-header [data-act=quick]");
    const q = p.frameLocator("iframe");
    await q.locator("input").fill("localtest");
    await q.locator("#results button").first().waitFor();
    if (process.env.PREVIEW)
      await p.screenshot({ path: process.env.PREVIEW + "picker.png" });
    await q.locator("input").press("Enter");
    await p.waitForSelector("iframe", { state: "detached" });
    assert.equal(
      await p.evaluate(() => localStorage.testCopy),
      "Unicode — 📝 <b>private</b>",
    );
    await click(".mobile-header [data-act=settings]");
    if (process.env.PREVIEW)
      await p.screenshot({ path: process.env.PREVIEW + "settings.png" });
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      click("[data-act=export]"),
    ]);
    const data = JSON.parse(readFileSync(await download.path(), "utf8"));
    assert.equal(data.items[0].hits, 1);
    data.items[0].key = "added";
    const load = async () => {
      await click(".mobile-header [data-act=settings]");
      const [f] = await Promise.all([
        p.waitForEvent("filechooser"),
        click("[data-act=import]"),
      ]);
      await f.setFiles({
        name: "sample.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(data)),
      });
      await p.waitForSelector("[name=mode]");
    };
    await load();
    await click("[type=submit]");
    await p.waitForSelector("article:nth-child(11)");
    await load();
    await click("[value=replace]");
    p.once("dialog", (d) => d.accept());
    await click("[type=submit]");
    await p.waitForSelector("article:nth-child(11)", { state: "detached" });
    for (const width of [320, 390, 768, 820, 1100]) {
      await p.setViewportSize({ width, height: 740 });
      assert.equal(
        await p.evaluate(
          () =>
            document.querySelector("#cards").scrollWidth <=
            document.querySelector("#cards").clientWidth,
        ),
        true,
      );
    }
    await p.goto(url + "quick.html?popup=1");
    await p.waitForSelector("#results button");
    assert.deepEqual(errors, []);
    console.log(
      "Passed: shared storage, mobile, offline reload, Quick Copy, clipboard request, import, merge, restore and layout",
    );
  } finally {
    await b.close();
  }
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => srv.close());
