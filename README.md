# Sales Management Dashboard

A small, dependency-free sales dashboard: deals, contacts and activities in one page, with the numbers on the dashboard computed from the data rather than typed in.

Open `index.html` in a browser. No build step, no server, no install.

## What works

- **Deals** — add, edit, delete. Change a deal's stage inline; the whole dashboard updates with it. Each stage carries a probability, so "weighted forecast" is pipeline × probability rather than a guess.
- **Contacts** — add, edit, delete, with a count of how many deals point at each one.
- **Activities** — calls and follow-ups, ticked off as they're done; unfinished ones sort to the top.
- **Dashboard** — open pipeline, weighted forecast, revenue closed this month, win rate, revenue over the last six months, and pipeline by stage.
- **Performance** — won vs lost by value, and the five largest deals.

Everything is stored in `localStorage` under `sales-dashboard:v1`, so it survives a reload and stays on the machine. The footer's *Reset demo data* puts the sample set back.

Deleting asks for a second tap rather than a browser dialog: the button becomes `Confirm?` for four seconds.

## Files

```
index.html     markup only — sections, forms, empty containers
styles.css     design tokens, layout, tables, charts, responsive rules
app.js         state, storage, derived numbers, rendering, events
```

`app.js` is plain ES2020: no framework, no bundler, no network requests. The charts are hand-built SVG, so there is nothing to load and nothing to break offline.

## Data model

```js
{
  contacts:   [{ id, name, company, email, phone }],
  deals:      [{ id, title, contactId, value, stage, closeDate, closedAt }],
  activities: [{ id, title, contactId, dueDate, done }]
}
```

Stages: `Prospecting → Qualified → Proposal → Negotiation → Won / Lost`, weighted 10 / 30 / 50 / 70 / 100 / 0 percent. Moving a deal to `Won` or `Lost` stamps `closedAt`, which is what the monthly revenue chart counts.

## Deploy

Static files, so anything that serves a folder works:

- **Vercel** — import the repo, framework preset *Other*, no build command, no output directory.
- **GitHub Pages** — Settings → Pages → deploy from the default branch, root.

## Limits, honestly

- **Single user, single browser.** Data lives in `localStorage`; clearing site data clears the dashboard, and another machine sees a different one. Sharing it means a backend — Flask + SQLite of the kind in [ShopEase](https://github.com/rishabhpahade/ShopEase) drops in as a replacement for `loadState` / `save`.
- **No currency handling beyond presentation.** Values are whole rupees, formatted with `Intl.NumberFormat('en-IN')`.
- **No test suite.** The behaviour is small enough to walk through by hand, but that is a reason it is small, not a reason to skip it.
