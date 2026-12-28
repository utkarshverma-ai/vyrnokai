// Run outside the served directory. See README for the local test command.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, firefox } = require("playwright");

const root = path.resolve(__dirname, "..");
const url = new URL(process.argv[2] || "http://127.0.0.1:8017/");
assert.equal(url.hostname, "127.0.0.1", "Use a loopback preview");
const scripts = ["examples.js", "site.js", "vyrnok-email.mjs"];

async function verifyFiles() {
  const files = [
    "index.html",
    "style.css",
    ...scripts,
    "assets/icon.svg",
    "assets/logo.svg",
    "assets/logo-light-surface.svg",
    "assets/manrope.woff2",
    "assets/Inter_400Regular.woff",
    "assets/Inter_700Bold.woff",
  ];
  for (const file of files) {
    const response = await fetch(new URL(file, url), { redirect: "error" });
    assert.equal(response.status, 200, file);
    assert(
      Buffer.from(await response.arrayBuffer()).equals(fs.readFileSync(path.join(root, file))),
      file,
    );
    if (scripts.includes(file)) {
      assert.match(response.headers.get("content-type"), /^(application|text)\/javascript\b/i, file);
    }
  }
  console.log(
    "Served site matches checkout. All runtime files returned 200 with valid script MIME types.",
  );
}

async function check(browser, width) {
  const context = await browser.newContext({
    viewport: { width, height: width === 390 ? 844 : 900 },
    reducedMotion: "reduce",
  });
  if (browser.browserType().name() === "chromium") {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: url.origin });
  }
  const page = await context.newPage();
  const errors = [];
  const requested = new Set();
  page.setDefaultTimeout(4000);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("request", (request) => {
    requested.add(request.url());
    if (request.method() !== "GET" || !request.url().startsWith(url.href)) errors.push(request.url());
  });
  page.on("requestfailed", (request) => errors.push(request.url()));
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });

  const find = (selector) => page.locator(selector);
  const click = (selector) => find(selector).click();
  async function verifyInitial() {
    await find("#email-draft a").waitFor({ state: "attached" });
    assert.equal(await find("meta[name=robots]").getAttribute("content"), "noindex,nofollow");
    const record = await find(".frame:not([inert])").innerText();
    assert(record.includes("Sample CRM record") && record.includes("Northline Studio"));
    assert(record.includes(await find("#enquiry").innerText()));
    assert.equal(await find("#advance").innerText(), "View meeting");
    assert.deepEqual(await find("#featured-industries h3").allInnerTexts(), [
      "Real estate",
      "Professional services",
      "Education",
    ]);
    assert.equal((await find(".outcomes small").allTextContents()).filter(Boolean).length, 3);
    for (const file of scripts) assert(requested.has(new URL(file, url).href), file);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.deepEqual(errors, []);
  }
  await page.goto(url.href);
  await verifyInitial();
  requested.clear();
  await page.setExtraHTTPHeaders({ "Cache-Control": "no-cache", Pragma: "no-cache" });
  await page.reload();
  await verifyInitial();
  await click(".intro a");
  await click("#advance");
  assert.match(await find(".frame:not([inert])").innerText(), /Thursday/);
  await click("#reset");

  const actions = ["header [data-plan]", ".intro button", "#contact button"];
  for (const selector of actions) {
    if (width === 390 && selector.startsWith("header")) await click("#menu");
    await click(selector);
    assert(await find("#planner").isVisible());
    await page.keyboard.press("Escape");
    await find("dialog").waitFor({ state: "hidden" });
  }
  for (const choice of await find("#services button").all()) {
    await choice.click();
    await click("#service-plan");
    const name = await choice.innerText();
    assert.equal(await find("#service").inputValue(), name);
    await find("#industry").selectOption({ index: 1 });
    await find("#goal").fill("Prepare a summary for review.");
    await click("#planner button");
    const draft = find("#draft");
    const link = find("#email-draft a");
    const verifyLink = async (text) => {
      assert.equal(await link.count(), 1);
      const href = new URL(await link.getAttribute("href"));
      assert.equal(href.protocol, "mailto:");
      assert.equal(href.pathname, "vyrnokai@gmail.com");
      assert.equal(href.searchParams.get("subject"), "VYRNOK project enquiry");
      assert.equal(href.searchParams.get("body"), text.replace(/\n/g, "\r\n"));
    };
    const brief = await draft.inputValue();
    assert(brief.includes(name));
    await verifyLink(brief);
    const revised = brief + "\nReview & approve";
    await draft.fill(revised);
    await verifyLink(revised);
    await click("#copy");
    await page.waitForFunction(() => document.querySelector("#status").innerText.length > 0);
    assert.match(await find("#status").innerText(), /copied/i);
    if (browser.browserType().name() === "chromium") {
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), revised);
    } else {
      await draft.fill("");
      await draft.press("Control+v");
      await page.waitForFunction(() => document.querySelector("#draft").value.length > 0);
      assert.equal(await draft.inputValue(), revised);
    }
    assert(await find("#notice").isVisible());
    await page.keyboard.press("Escape");
    await find("dialog").waitFor({ state: "hidden" });
  }
  assert.deepEqual(errors, []);
  await context.close();
  console.log(
    browser.browserType().name(),
    width,
    "passed: fresh load, reload, demo, industries, planner, clipboard and mailto",
  );
}

(async () => {
  await verifyFiles();
  for (const engine of [chromium, firefox]) {
    const browser = await engine.launch({
      executablePath: process.env[engine.name().toUpperCase() + "_PATH"],
    });
    try {
      for (const width of [1440, 390]) await check(browser, width);
    } finally {
      await browser.close();
    }
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
