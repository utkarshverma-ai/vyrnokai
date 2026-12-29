// Run outside the served directory. See README for the local test command.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium, firefox } = require("playwright");

const root = path.resolve(__dirname, "..");
const url = new URL(process.argv[2] || "http://127.0.0.1:8018/");
assert.equal(url.hostname, "127.0.0.1", "Use a loopback preview");
const scripts = ["examples.js", "site.js", "vyrnok-email.mjs"];

async function verifyFiles() {
  const files = [
    "index.html",
    "style.css",
    ...scripts,
    "assets/instrument-icon.svg",
    "assets/instrument-wordmark.svg",
    "assets/dial-base.webp",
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
    reducedMotion: width === 390 ? "no-preference" : "reduce",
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
  const choices = find(".tabs button");
  const playback = find("#playback");
  async function verifyStage(index) {
    const titles = [
      "Can we discuss a rollout for 20 users?",
      "Northline Studio · 20 users",
      "Discovery call · Thursday, 2:00 pm IST",
    ];
    const captions = ["checks the request", "adds the enquiry to your CRM", "reserves 30 minutes"];
    assert.equal(await find(".tabs [aria-pressed=true]").count(), 1);
    assert.equal(await choices.nth(index).getAttribute("aria-pressed"), "true");
    assert((await find("#stage-heading").innerText()).includes(titles[index]));
    assert((await find(".out [aria-live] p").innerText()).includes(captions[index]));
  }

  async function verifyInitial() {
    await find("#email-draft a").waitFor({ state: "attached" });
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await find("meta[name=robots]").getAttribute("content"), "noindex,nofollow");
    assert.equal(await find("h1").count(), 1);
    assert.equal((await find("h1").innerText()).replace(/\s+/g, " "), "Turn enquiries into meetings.");
    assert.equal(await find(".hero figure img").count(), 1);
    assert.equal(await find(".hero figure img").getAttribute("src"), "assets/dial-base.webp");
    assert.equal(await find(".hero figure canvas").count(), 1);
    assert(
      await page.evaluate(() =>
        [...document.images].every((img) => img.complete && img.naturalWidth > 0),
      ),
    );
    assert.deepEqual(await find(".tabs button").allTextContents(), ["Enquiry", "CRM update", "Meeting"]);

    assert.equal(await find(".scenarios button").count(), 2);
    assert(await find("header [data-plan]").isVisible());
    assert(
      await page.evaluate(() =>
        [...document.links].every((el) => el.hash && document.getElementById(el.hash.slice(1))),
      ),
    );
    await verifyStage(0);
    assert.equal(await find("#services button").count(), 4);
    assert.equal(await find("#featured-industries h3").count(), 3);
    assert.equal(await find("#extra-industries h3").count(), 5);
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

  await find("#menu").press("Enter");
  assert(await find("#nav").isVisible());
  await page.keyboard.press("Tab");
  assert(await find("#nav a:first-child:focus").count());
  await page.keyboard.press("Escape");
  assert(await find("#menu:focus").count());
  await click("#menu");
  await click('nav a[href="#solutions"]');
  assert(page.url().endsWith("#solutions"));
  assert(!(await find("#nav").isVisible()));
  await click("header .brand");
  await find("#more-industries summary").press("Enter");
  assert(await find("#extra-industries").isVisible());
  await find("#more-industries summary").press("Space");
  assert(!(await find("#extra-industries").isVisible()));

  // Manual inspection must work before playback, during playback and after replay.
  for (const i of [2, 0, 1]) {
    await choices.nth(i).press("Enter");
    await verifyStage(i);
  }
  await playback.click();
  await verifyStage(0);
  await playback.press("Space");
  assert.equal(await playback.locator("span").innerText(), "Resume");
  if (width === 1440 || width === 390) {
    const waitForButton = async (label) =>
      playback.filter({ hasText: label }).waitFor({ timeout: 5000 });
    await page.waitForTimeout(3250);
    await verifyStage(0);
    await playback.click();
    assert.equal(await playback.locator("span").innerText(), "Pause");
    await find(".tabs button[aria-pressed=true]")
      .filter({ hasText: "CRM update" })
      .waitFor({ timeout: 5000 });
    await verifyStage(1);
    if (width === 1440) {
      assert.equal(
        await find(".hero figure img").evaluate((el) => getComputedStyle(el).transitionDuration),
        "0s",
      );
    } else {
      // Freeze during the 520 ms CRM sweep, then compare actual pixels and progress.
      const snapshot = () =>
        page.evaluate(() => [
          document.querySelector(".hero canvas").toDataURL(),
          document.querySelector(".meter").style.transform,
        ]);
      assert.equal(await find("#transport").innerText(), "Pause");
      await page.waitForFunction(() => document.querySelector(".meter").getBoundingClientRect().width /
        document.querySelector("#playback").clientWidth > 2300 / 5220);
      await click("#transport");
      assert.equal(await playback.locator("span").innerText(), "Resume");
      const paused = await snapshot();
      await page.waitForTimeout(560);
      assert.deepEqual(await snapshot(), paused);
      await click("#transport");
    }
    await waitForButton("Replay");
    await verifyStage(2);
    await playback.click();
    await verifyStage(0);
    await choices.nth(1).click();
    assert.equal(await playback.locator("span").innerText(), "Run the demo");
    await page.waitForTimeout(3300);
    await verifyStage(1);
  }
  await choices.first().click();
  const active = find(".lab .frame:not([inert])");
  for (const [i, title] of ["Sent for human review", "Missing due date"].entries()) {
    await find(".scenarios button").nth(i).click();
    const initial = await active.innerText();
    await click("#advance");
    assert((await active.innerText()).includes(title));
    await click("#reset");
    assert.equal(await active.innerText(), initial);
  }
  await find("#faq summary").first().press("Enter");
  assert(
    await find("#faq details")
      .first()
      .evaluate((el) => el.open),
  );
  await find("#faq summary").first().press("Space");

  for (const button of await find("[data-plan]").all()) {
    await button.click();
    assert(await find("#planner").isVisible());
    await click("#planner button");
    assert.equal(
      await find('[aria-invalid="true"]').count(),
      (await button.getAttribute("id")) === "service-plan" ? 2 : 3,
    );
    await page.keyboard.press("Escape");
    await find("dialog").waitFor({ state: "hidden" });
    assert(await button.evaluate((b) => document.activeElement === b));
  }
  for (const choice of await find("#services button").all()) {
    await choice.click();
    await click("#service-plan");
    const name = await choice.innerText();
    assert.equal(await find("#service").inputValue(), name);
    await find("#industry").selectOption({ index: 1 });
    await find("#goal").fill("Prepare a summary for review.");
    await click("#planner button");
    await click("#edit");
    assert.equal(await find("#service").inputValue(), name);
    assert.equal(await find("#goal").inputValue(), "Prepare a summary for review.");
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
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await click("header [data-plan]");
  await find("#industry").selectOption({ index: 1 });
  await find("#service").selectOption({ index: 1 });
  await find("#goal").fill("Review the fictional request.");
  await click("#planner button");
  await click("#copy");
  assert(
    await find("#draft").evaluate(
      (field) => field.selectionStart === 0 && field.selectionEnd === field.value.length,
    ),
  );
  assert(await find("#notice").isVisible());
  await click(".close");
  assert.deepEqual(errors, []);
  await context.close();
  console.log(
    browser.browserType().name(),
    width,
    "passed: fresh load, reload, navigation, dial, examples, planner, clipboard and mailto",
  );
}

(async () => {
  await verifyFiles();
  for (const engine of [chromium, firefox]) {
    const browser = await engine.launch({
      executablePath: process.env[engine.name().toUpperCase() + "_PATH"],
    });
    try {
      for (const width of [1440, 390, 320, 768, 1024]) await check(browser, width);
    } finally {
      await browser.close();
    }
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
