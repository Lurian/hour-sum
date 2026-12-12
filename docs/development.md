# Development guide

Hour Sum is a single file, `index.html`, with its HTML, CSS and JavaScript inline. There is no build step, no bundler and no runtime dependency.

## Repository layout

| Path | Purpose |
| --- | --- |
| `index.html` | The whole app. |
| `tests/` | Browser tests and their tiny framework. |
| `scripts/screenshots.js` | Regenerates the pictures in `docs/img` from demo data. |
| `docs/` | The user guide, this guide and the screenshots. |
| `.github/workflows/pages.yml` | Runs the tests and deploys to GitHub Pages. |

## Data model

State is one object stored in `localStorage` under `hour-sum-state`:

```js
{
  types:   [{ id, name, max, compute, completion, hourly: [{ hours, rate }] }],
  tasks:   [{ key, id, name, typeId, submittedAt, reviewedAt, log: [], reward: { completion, hourly }, reportedSecs }],
  entries: [{ uid, taskId, date, start, end, compute? }]
}
```

- `max` is in hours, or `null` for no limit. `compute: true` on a type allows flat entries.
- `hourly` is a list of tiers. Each tier is `{ hours, rate }`. The last tier has `hours: null` and covers every other hour. An empty list means no hourly reward.
- A task copies `reward` from its type when it is created and owns it afterwards. `reportedSecs` is `null` until hours are reported, which means "the total hours".
- `date` is a local `YYYY-MM-DD`. `start` and `end` are seconds from midnight. An entry that crosses midnight has `end` above 86400.
- A flat entry is stored as `start: 0`, `end: seconds` and `compute: true`.

Every value read from storage or from an imported file goes through `clean()`, which drops what is invalid and fills defaults. `merge()` combines an imported file with the current state and skips what already exists.

The saved JSON file has the shape `{ app: 'hour-sum', version: 3, exportedAt, types, tasks, entries }`.

## How the page is organised

The script in `index.html` is written top to bottom:

1. helpers: formatting, time parsing and masking, weeks;
2. rewards: `cleanTiers`, `taskValue`, `newTask`;
3. the old text format: `parseLegacy`;
4. state: `clean`, `load`, `persist`, `merge`;
5. rendering: `render()` rebuilds the cards and the week column from `state`;
6. dialogs and handlers: entry, task, stamp, activity types drawer, import, save.

Every change goes through `persist(); render();`. Deleting something uses `withUndo`, which keeps a snapshot for the Undo button.

## Running it

Open `index.html` in a browser. To serve it locally:

```bash
python3 -m http.server 8000
```

## Tests

```bash
npm test                  # all tests
node tests/run.js entry   # only files whose name contains "entry"
```

The runner needs Chrome and nothing else. For each `tests/*.test.js` it builds a page from `index.html`, a fixed clock, a small harness and the test file, runs it in headless Chrome and reads the results from the page title. Set `CHROME=/path/to/chrome` if Chrome is not in a standard place.

- **Fixed clock.** `tests/clock.js` freezes time at Friday 20 November 2026, 15:00, and the runner sets `TZ=America/Sao_Paulo`, so results do not depend on the day you run them.
- **Clean state.** Each test starts from `reset(seed)`. Builders such as `task()`, `E()` (range entry) and `F()` (flat entry) keep seeds short.
- **Real behaviour.** Tests drive the app through its dialogs, forms and click handlers, as a user would, and also call its helpers directly.
- **Write the test first.** Make it fail for the right reason, then make it pass. A useful check is to break the app on purpose and confirm that a test notices.
- **Offline guard.** `tests/page.test.js` fails if the page ever loads something from another host.

## Screenshots

```bash
node scripts/screenshots.js
```

The script loads made-up demo data, so the pictures never contain real entries. Run it again after a visual change.

## Deployment

`.github/workflows/pages.yml` runs the tests on every push to `main`. When the repository is public it then publishes `index.html` alone, without the tests or the configuration, to GitHub Pages.

One-time setup in the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Conventions

- Keep it one file with no network requests. Do not add a CDN, a font or an analytics script.
- Keep the app usable offline and from a `file://` address as well as from a web address.
- Keep user-visible text in plain English.
