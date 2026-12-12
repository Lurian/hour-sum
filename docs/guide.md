# User guide

Hour Sum is a time tracker for people who want a clear weekly picture without an account or a server. This guide covers every part of it.

## Contents

- [Entries](#entries)
- [Tasks and activity types](#tasks-and-activity-types)
- [Weeks](#weeks)
- [Limits](#limits)
- [Rewards and value](#rewards-and-value)
- [Submitting and reviewing](#submitting-and-reviewing)
- [Saving, importing and your data](#saving-importing-and-your-data)
- [Typing times](#typing-times)
- [Troubleshooting](#troubleshooting)

## Entries

An entry is time spent on a task on one day. Click **+ New entry** to add one.

- **Range entries** have a start and an end, such as `09:00:00` to `10:30:00`. If the end is earlier than the start, the entry runs past midnight.
- **Flat entries** have only a duration, such as `00:25:00`. They exist for work that has no clear start and end. Flat time is available only for activity types that have **Allow compute time** switched on. In the entry dialog, choose **Flat time** instead of **Time range**. The **Compute time** field opens with `00:` already typed, because flat entries are usually under an hour.

A new range entry starts where your last range entry of the same day ended, so a day chains together without retyping. Flat entries do not move that start time.

The bar at the top shows today's range entries as a chain of times, with a dot where there is a gap.

Edit an entry with the pencil on its row, or delete it with the cross. A deleted entry can be restored with **Undo** for a few seconds.

## Tasks and activity types

A **task** has a name, an optional ID and an **activity type**. Create tasks from the entry dialog (choose **New task**) or from the ⋯ menu of a card.

An **activity type** groups similar work. It sets:

- the **maximum hours** a task of this type should take. This is optional: leave it empty for no limit,
- whether **flat time** is allowed,
- an optional **reward** (see [Rewards and value](#rewards-and-value)).

Open **Activity types** (top right) to add, edit, reorder and delete types. The first type in the list is the default for new tasks. A type that tasks still use cannot be deleted.

## Weeks

Weeks run from Monday to Sunday and follow the date of each entry, in your local time zone. Tasks are grouped under the week of their **last entry**, newest week first. The column on the left summarises each week:

| Figure | Meaning |
| --- | --- |
| **Time worked** | All hours entered with a date in that week. |
| **Time reported** | The hours reported by tasks that have an hourly reward. It is the total hours until you report a different number. |
| **Total value** | The summed value of the tasks submitted in that week. |

Time reported and total value are added only when a task is **submitted**, and they count in the week of the submit date. A task that is not submitted adds nothing to either. Time worked is counted by the date of each entry.

The arrow at the top of the column collapses it to a slim view.

## Limits

Each card shows a progress bar against its activity type's maximum. A type with no maximum has no limit: its cards show no bar and never warn.

- Up to 5/6 of the maximum the card is normal (for a 6 h limit, up to 5 h).
- From 5/6 it turns amber with a **near limit** label.
- Above the maximum it turns red with an **over limit** label.

The bar is drawn in the order you entered the time. Clock time is indigo and flat time is teal, so the tip of the bar shows what you entered last.

Open a card to see its entries. The most recently entered one is on top.

## Rewards and value

Rewards let you attach an amount to work. They are optional.

An activity type holds a **template**:

- a **completion reward**: a fixed amount for the task,
- an **hourly reward**: an amount per hour. It can be a single rate or **tiers**, for example "the first 1 h at 30, then 25 per hour".

When you create a task it copies the template of its type and keeps its own copy. Changing the type afterwards does not change tasks that already exist. To change one task, open its ⋯ menu, choose **Edit task** and use the **Reward** section. **Use type template** resets it to the current template.

The value of a task is its completion reward plus the hourly tiers applied to its hours:

> Example: a Development task with tiers "1 h at 30, then 25 per hour" and 3 h 25 min reported is worth 30 + 2.42 × 25 = 90.42.

Amounts are plain numbers with two decimals. There is no currency symbol, so use whichever unit you like.

A card shows its value when it has a reward. Hover over the value for the breakdown.

## Submitting and reviewing

Each card has **Submit** and **Review** buttons that stamp the task with the current time.

- Submitting a task with an **hourly reward** opens a dialog. The **Hours reported** field starts with the total hours worked. Change it if you report a different number. The dialog shows the value of the hours you type.
- Reviewing a task that was not submitted submits it as well.
- Click a stamp to change its date, or the cross to clear it. Clearing a submission also clears its reported hours.
- Submitted tasks no longer appear in the task list of the entry dialog.
- ⋯ → **History** lists every stamp, clear and date change.

## Saving, importing and your data

- **Save** downloads one JSON file with your types, tasks and entries (`hour-sum-YYYY-MM-DD.json`).
- **Import** reads that file again. It merges instead of replacing: items that already exist are skipped, so importing twice adds nothing. You can undo an import straight afterwards.
- **Import** also reads the old text format:

  ```
  Task 1 some-identifier

  22/09
  Task 1 00:00:00 -> 00:17:05
  ```

Your data is stored in your browser only. See [Troubleshooting](#troubleshooting) if it seems to be missing.

## Typing times

Time fields apply a mask as you type. Typing `003045` gives `00:30:45`, and `0930` gives `09:30`. You can also type a colon yourself: `1:` becomes `01:`. Times use the form `HH:MM:SS`, and `H:MM` is accepted too.

## Troubleshooting

**My entries are gone.** Hour Sum keeps data per browser and per address. The hosted copy and a local `index.html` are different addresses, and a private window or another browser starts empty. Open the place where you entered the data, click **Save**, then **Import** that file where you want it.

**An import added nothing.** Everything in the file already exists in the app. Duplicates are skipped on purpose.

**Flat time is not offered.** Switch on **Allow compute time** for the task's activity type.

**The Submit button did not stamp the task.** Hourly tasks open a dialog first. Confirm it with **Save**.
