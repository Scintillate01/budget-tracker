# Product Requirements Document (PRD)

## 1. Document Overview

| Field | Value |
|---|---|
| **Product Name** | Budget Tracker & Debt Manager |
| **Version** | 1.0 (MVP) |
| **Platform** | Web Application |
| **Storage Model** | Local-only (client-side, no cloud/backend) |
| **User Modes** | Single-user and Shared household (multi-user) |
| **Currency** | Multiple currencies, user-selectable |
| **Data Entry** | Manual entry + CSV import |
| **Status** | Complete (MVP) |

---

## 2. Problem Statement

Users need a single, privacy-first web application to track personal or household spending, manage multiple debt types across currencies, and plan debt payoff strategies — without relying on cloud storage, bank API integrations, or subscription services.

---

## 3. Goals & Success Metrics

### Goals
1. **Unified financial tracking** — income, expenses, and debt in one place.
2. **Privacy by design** — all data stored locally in the browser; no server, no login, no tracking.
3. **Multi-user households** — shared budgeting for couples/families on the same device.
4. **Debt payoff planning** — snowball/avalanche strategies with interest math and debt-free date projections.
5. **Global support** — multiple currencies with user-selectable base currency.
6. **No vendor lock-in** — manual entry plus CSV import/export.

### Success Metrics (MVP)
- User can add, edit, delete transactions and categorize them freely.
- User can create and track at least 5 different debt accounts simultaneously.
- System calculates and displays snowball vs. avalanche payoff order and estimated debt-free dates.
- Data persists after browser refresh (IndexedDB).
- User can import a CSV and export all data to CSV.
- User can switch between currencies and see converted totals.

---

## 4. User Personas

| Persona | Needs |
|---|---|
| **Solo Saver** | Tracks personal spending, monitors credit card and student loan payoff, exports for tax time. |
| **Household Partners** | Shares a budget with a partner, splits expenses, tracks joint mortgage and auto loans. |
| **Debt-Free Planner** | Weighs avalanche vs. snowball, sees interest savings, targets a debt-free date. |
| **Multi-Currency User** | Earns in one currency, spends in another, needs consolidated reporting. |

---

## 5. Functional Requirements

### 5.1 Onboarding & Preferences
- **FR-1.1** On first launch, user selects base currency.
- **FR-1.2** User selects mode: *Solo* or *Household*.
- **FR-1.3** In Household mode, user can add household members with roles (Owner, Member, Viewer).
- **FR-1.4** Preferences persisted locally; no account creation required.

### 5.2 Accounts (Budget & Debt)
- **FR-2.1** Create unlimited budget accounts (e.g., Checking, Savings, Cash) with name, currency, and opening balance.
- **FR-2.2** Create unlimited debt accounts with debt type, current balance, APR, minimum monthly payment, extra monthly payment, and due day.
- **FR-2.3** Edit or delete/archive any account.

### 5.3 Transactions (Free-Form Tracking)
- **FR-3.1** Add transactions with date, description, amount, currency, account, category, type (Income/Expense/Transfer), and optional note.
- **FR-3.2** Edit or delete transactions.
- **FR-3.3** Filter by date range, account, category, and type.
- **FR-3.4** Running balance per account.
- **FR-3.5** Free-form categories — users create their own.

### 5.4 Budgeting (Free-Form)
- **FR-4.1** Set monthly spending targets per category (optional).
- **FR-4.2** View actual vs. target by category for any month.
- **FR-4.3** No enforced budgeting methodology.

### 5.5 Debt Management
- **FR-5.1** Dashboard shows all active debts with balance, APR, minimum payment, and extra payment.
- **FR-5.2** Log debt payments (minimum vs. extra) as transactions linked to a debt account.
- **FR-5.3** Interest calculation: monthly interest = balance × (APR / 12).
- **FR-5.4** Payoff strategies: Snowball (smallest balance first) and Avalanche (highest APR first).
- **FR-5.5** Projected debt-free date per strategy.
- **FR-5.6** Total interest paid under each strategy and interest savings.
- **FR-5.7** Debt payoff simulator: adjust extra monthly payment to see impact.

### 5.6 Reporting & Visuals
- **FR-6.1** Spending by category (chart) for selected period.
- **FR-6.2** Income vs. expense trend over time.
- **FR-6.3** Net worth over time (assets minus debts).
- **FR-6.4** Debt balance reduction over time.
- **FR-6.5** Monthly cash flow summary.

### 5.7 Data Import / Export
- **FR-7.1** Import transactions from CSV with column mapping.
- **FR-7.2** Export transactions, accounts, and debts to CSV.
- **FR-7.3** Full backup/restore via JSON.
- **FR-7.4** Error handling for malformed CSVs.

### 5.8 Local Storage & Persistence
- **FR-8.1** All data stored in browser IndexedDB.
- **FR-8.2** Data survives browser refresh and tab close.
- **FR-8.3** No data transmitted to any external server.

### 5.9 Multi-User Household (Local)
- **FR-9.1** Household members can be added with name and role.
- **FR-9.2** Transactions can be tagged with a household member.
- **FR-9.3** View spending per member.
- **FR-9.4** Shared debt accounts visible to all household members.
- **FR-9.5** Household sharing is same-device/browser (local-only MVP).

---

## 6. Non-Functional Requirements

| Category | Requirement |
|---|---|
| **Privacy** | Zero data leaves the user’s device. No analytics, no tracking. |
| **Offline** | Fully functional offline. |
| **Performance** | Fast initial load; responsive interactions. |
| **Accessibility** | WCAG 2.1 AA contrast, keyboard navigable. |
| **Responsive** | Works on desktop, tablet, and mobile browsers. |
| **Currency** | Support major currencies; user can add custom currency with manual exchange rate. |

---

## 7. Out of Scope (MVP)
- Bank/Plaid integration or automatic transaction fetching.
- Cloud sync, user accounts, or cross-device login.
- Bill pay or direct debits.
- Investment/portfolio tracking.
- Automated recurring transaction scheduling.
- Live FX rate API (manual rates only in MVP).
- Native mobile apps.

---

## 8. Tech Stack

| Layer | Choice |
|---|---|
| Framework | React + TypeScript (Vite) |
| Styling | Tailwind CSS |
| Routing | React Router |
| State | Zustand |
| Local DB | Dexie.js (IndexedDB) |
| Charts | Recharts |
| CSV | PapaParse |
| Testing | Vitest + React Testing Library |

---

## 9. MVP Milestones

| Milestone | Deliverable |
|---|---|
| M1 | Project setup, local storage, preferences (currency, mode) |
| M2 | Accounts (budget + debt) CRUD, transactions, running balance |
| M3 | Categories, filtering, transaction list |
| M4 | Debt interest math, snowball/avalanche calculator, projections |
| M5 | Reports & charts |
| M6 | CSV import/export, JSON backup/restore |
| M7 | Household members, per-member tagging |
| M8 | Polish, accessibility, responsive fixes |

