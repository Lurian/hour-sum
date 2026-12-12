# Hour Sum

**A private, offline time tracker that fits in one HTML file.**
Log your hours, keep every task under its limit, and see what each week is worth. No account, no server, no tracking.

![Hour Sum overview: tasks grouped by week, progress bars, rewards and a weekly summary](docs/img/overview.png)

**[Open Hour Sum](https://lurian.github.io/hour-sum/)** · or download `index.html` and open it in any browser.

## Highlights

- **Fast entry.** Type `093000` and get `09:30:00`. A new entry starts where your last one ended.
- **Flat time as well.** Log a plain duration like `00:25:00` for work that has no start and end.
- **Weeks at a glance.** Tasks sit under the Monday to Sunday week of their last entry. A weekly summary shows time worked, and the time reported and value of the tasks you submitted that week.
- **Limits that warn you.** Every activity type can have a maximum, and it is optional. Cards turn amber from 5/6 of it and red when it is passed. The bar shows clock time and flat time in different colours, in the order you entered them.
- **Rewards.** Give an activity type a completion reward and hourly tiers ("20 for the first hour, then 10"). Each task copies that template and can be edited on its own.
- **Submitted and reviewed.** Stamp tasks as submitted or reviewed, with a history of every change. Submitting an hourly task asks for the hours to report.
- **Yours to keep.** Everything is stored in your browser. **Save** downloads one JSON file, **Import** brings it back, and the old text format still imports.

## Screenshots

| Activity types and rewards | Submitting an hourly task | Editing a task's reward |
| --- | --- | --- |
| ![Activity types drawer with reward lines](docs/img/types.png) | ![Submit dialog asking for the hours reported](docs/img/submit.png) | ![Edit task dialog with the reward editor](docs/img/task.png) |

## Getting started

1. Open the app and click **Activity types**. Add the kinds of work you track, with an optional maximum number of hours per task and an optional reward.
2. Click **+ New entry**. Pick a task (or create one), then enter a start and end time, or a flat duration.
3. Watch the cards and the weekly summary update. Click **Save** now and then to keep a copy.

The [user guide](docs/guide.md) explains every feature in detail.

## Your data stays with you

Hour Sum makes no network requests and has no analytics. Your entries live in your browser's `localStorage`, on the site's own origin. That has two consequences:

- The hosted copy and a local `index.html` do not share data. Use **Save** on one and **Import** on the other.
- Clearing site data erases your entries, so save a copy once in a while.

## Documentation

- [User guide](docs/guide.md): entries, weeks, limits, rewards, submitting, importing and saving.
- [Development guide](docs/development.md): how the app is built, the data model, the tests and the deployment.

## Development

There is nothing to build. The whole app is `index.html`.

```bash
npm test                 # run the browser tests (needs Chrome, no packages to install)
node scripts/screenshots.js   # regenerate the pictures in docs/img
```

See the [development guide](docs/development.md) for details.

## Licence

[MIT](LICENSE)
