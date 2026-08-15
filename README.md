# MoneyFlow — Personal Money Manager

A private, local-first personal finance dashboard. No backend, no accounts, no
tracking — everything lives in your browser's `localStorage`.

## Running it

Just open `index.html` in any modern browser (Chrome, Safari, Edge, Firefox).
Nothing to install, nothing to build. It works fully offline except for two
CDN-loaded assets (Google Fonts, Lucide icons, and Chart.js for the Reports
page) — the app itself still runs without them, just with plainer styling and
no charts.

## What's inside

- **Dashboard** — balance, income, expenses, available money, monthly savings
  rate, financial health score, smart insights, recent activity, upcoming
  bills, and savings goals at a glance.
- **Transactions** — add/edit/delete income and expenses, search, filter by
  type/category/account, sort by date or amount.
- **Budget** — set a monthly budget per category with progress bars and
  safe/warning/exceeded status.
- **Savings** — savings buckets (Emergency Fund, Travel, etc.) with add/withdraw.
- **Goals** — target-based goals (e.g. "New MacBook") with an automatically
  calculated required monthly saving.
- **Bills** — recurring bills with due dates, statuses, and one-tap "Mark Paid"
  (which creates the matching expense transaction).
- **Transfers** — move money between accounts without affecting income/expense
  totals.
- **Reports** — income vs. expenses, expense breakdown, monthly spending trend,
  savings growth, and category spending, with date-range filters.
- **Calendar** — a monthly view showing income, expenses, and bill due dates.
- **Settings** — accounts, starting balance, default account, notifications,
  CSV/JSON export, JSON backup restore, and data clearing.

## Data & privacy

All data is stored under the `moneyFlowData_v1` key in `localStorage` on your
device. Nothing is sent to a server. Clearing your browser data will erase it —
use **Settings → Export Data** regularly if you want a backup.

## Project structure

```
/
├── index.html   Markup & shell
├── style.css    Design tokens, layout, components (light + dark themes)
├── app.js       State, calculations, rendering, all interactivity
└── README.md
```

## Currency

Amounts are formatted as Japanese Yen (¥) with no decimal places, via
`Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" })`.

## First launch

On first load the app seeds itself with realistic sample data (accounts,
transactions, a budget, savings goals, and bills) so the dashboard isn't
empty. Clear it any time from **Settings → Clear Demo Data**.
