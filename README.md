# next-route-announcer-repro

Minimal reproduction: on a non-prefetched client-side navigation, the Next.js App Router
route announcer reads the first `<h1>` in the DOM (the site header) instead of the
destination page's title, so screen readers announce `"Site Name"` instead of `"Page B"`.
Correct on 15.5.2, reproduces on 16.4.6, `16.5.0-rc.0` and `16.5.0-canary.73`.

```bash
npm install
npx playwright install chromium
npm run build
npm start &
node probe.mjs                              # /a -> /b, static metadata
node probe.mjs http://localhost:3000 /c     # /a -> /c, async generateMetadata
```

`probe.mjs` loads `/a`, clicks the link to the target, and reads the text inside
`<next-route-announcer>`. It tries three prefetch situations × 5 runs:

| mode | prefetch |
|---|---|
| `slow` | responses held back 3 s, link clicked at 800 ms |
| `abort` | prefetch requests aborted |
| `control` | prefetch allowed to complete before the click |

Observed on 16.4.6 (`/b`; the empty-sample counts vary between runs):

```
slow     announced={"\"Site Name\"":5} emptyTitleSamples=[1,1,1,1,1] fullPageLoads=0/5 finalTitle="Page B"
abort    announced={"\"Site Name\"":5} emptyTitleSamples=[1,0,1,1,1] fullPageLoads=0/5 finalTitle="Page B"
control  announced={"\"Page B\"":5} emptyTitleSamples=[0,0,0,0,0] fullPageLoads=0/5 finalTitle="Page B"
```

Observed on 15.5.2 (`/b`):

```
slow     announced={"\"Page B\"":5} emptyTitleSamples=[0,0,0,0,0] fullPageLoads=0/5 finalTitle="Page B"
abort    announced={"\"\"":5} emptyTitleSamples=[,,,,] fullPageLoads=5/5 finalTitle="Page B"
control  announced={"\"Page B\"":5} emptyTitleSamples=[0,0,0,0,0] fullPageLoads=0/5 finalTitle="Page B"
```

`emptyTitleSamples` counts 10 ms samples where `document.title` was empty.
`fullPageLoads` counts runs where the click caused a hard navigation (window state lost);
15.5.2 does that in the `abort` case, where the browser announces the new document itself.

The probe exits with code 1 if any client-side navigation announced something other than
the final title.
