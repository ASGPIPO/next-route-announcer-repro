// Route-announcer probe.
//
// Loads /a, clicks the link to the target page and reports what
// <next-route-announcer> announces, in three prefetch situations:
//
//   slow    - prefetch responses are held back for 3 s; the link is clicked
//             800 ms after load (a fast click on a slow network)
//   abort   - prefetch requests are aborted entirely
//   control - prefetching is allowed to finish before the click
//
// Usage: node probe.mjs [base=http://localhost:3000] [target=/b] [runs=5]
// Exits with code 1 if any client-side navigation announced something other
// than the final title.
import { chromium } from "playwright";

const BASE = process.argv[2] ?? "http://localhost:3000";
const TARGET = process.argv[3] ?? "/b";
const RUNS = Number(process.argv[4] ?? 5);

const browser = await chromium.launch();

async function navigate(mode) {
  const page = await browser.newPage();
  await page.route("**/*", (route) => {
    const isPrefetch = route.request().headers()["next-router-prefetch"] === "1";
    if (isPrefetch && mode === "abort") return route.abort();
    if (isPrefetch && mode === "slow") {
      return new Promise((resolve) => setTimeout(() => resolve(route.continue()), 3000));
    }
    return route.continue();
  });

  await page.goto(BASE + "/a", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(mode === "control" ? 2500 : 800);

  await page.evaluate(() => {
    window.__titles = [];
    window.__timer = setInterval(
      () => window.__titles.push(document.title || "(empty)"),
      10
    );
  });

  await page.click(`a[href="${TARGET}"]`);
  await page.waitForTimeout(2500);

  const result = await page.evaluate(() => {
    clearInterval(window.__timer);
    const announcer = document.querySelector("next-route-announcer");
    // Lost window state means the click caused a full page load: the browser
    // announces the new document itself and Next's announcer is not involved.
    const softNavigation = Array.isArray(window.__titles);
    return {
      announced: announcer?.shadowRoot?.childNodes[0]?.textContent ?? null,
      finalTitle: document.title,
      softNavigation,
      // Number of 10 ms samples in which document.title was empty.
      emptySamples: softNavigation
        ? window.__titles.filter((title) => title === "(empty)").length
        : null,
    };
  });
  await page.close();
  return result;
}

let failed = false;
for (const mode of ["slow", "abort", "control"]) {
  const rows = [];
  for (let i = 0; i < RUNS; i++) rows.push(await navigate(mode));

  const tally = {};
  for (const row of rows) tally[JSON.stringify(row.announced)] = (tally[JSON.stringify(row.announced)] ?? 0) + 1;
  const hardNavigations = rows.filter((row) => !row.softNavigation).length;
  const wrong = rows.filter(
    (row) => row.softNavigation && row.announced !== row.finalTitle
  ).length;
  failed ||= wrong > 0;

  console.log(
    `${mode.padEnd(8)} announced=${JSON.stringify(tally)} ` +
      `emptyTitleSamples=[${rows.map((row) => row.emptySamples).join(",")}] ` +
      `fullPageLoads=${hardNavigations}/${RUNS} ` +
      `finalTitle=${JSON.stringify(rows[0].finalTitle)}`
  );
}

await browser.close();
process.exit(failed ? 1 : 0);
