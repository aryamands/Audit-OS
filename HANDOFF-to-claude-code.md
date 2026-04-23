# Audit OS — UI Refresh Handoff Brief (for Claude Code)

> **How to use this file:** Paste this entire document into Claude Code as the initial prompt. It contains everything Claude Code needs to restyle the existing Audit OS frontend without touching data, routes, hooks, or schema.

---

## 0. Non-negotiable ground rules

1. **Do not change any data, API calls, hooks, contexts, routes, or Prisma schema.** You are doing a **pure visual refresh**. Every existing `useX()` hook, `fetch(...)`, and React Router route must work exactly as before.
2. **No made-up data.** Do not introduce hardcoded mock arrays (client names, control refs, NCR IDs, etc.). All data must come from existing hooks/props. If a value is missing, render an empty state (`—`, `0`, or "No data yet") gracefully.
3. **Do not delete pages or rename routes.** All 14 existing pages stay. Only their JSX markup changes.
4. **Additive-first.** If a page currently displays 4 KPIs but the new design shows charts that need data the hook doesn't return, render the chart with `0` / empty state — do not invent backend fields.
5. **Reference file lives at** `sample-ui/Audit OS — Sample UI v3 Full.html` at the project root — treat it as the visual source of truth. Open it in a browser to see what the final result should look like.

---

## 1. Repo layout (do not change)

```
auditOS/
  client/
    index.html
    tailwind.config.ts
    src/
      main.tsx
      App.tsx
      index.css
      components/
        Sidebar.tsx
        Badge.tsx
        ProgressBar.tsx
        CopilotCommandBar.tsx
      contexts/
        AuthContext.tsx
        CopilotContext.tsx
      hooks/
        useEngagement.ts
        useNotifications.ts
        (etc.)
      pages/
        Dashboard.tsx
        Checklist.tsx
        Evidence.tsx
        Review.tsx
        Report.tsx
        ClientPortal.tsx
        RiskRegister.tsx
        PolicyTracker.tsx
        NCRTracker.tsx
        ManagerCentre.tsx
        KnowledgeBase.tsx
        AICopilot.tsx
        Engagements.tsx
        Login.tsx
  server/
  prisma/
  shared/
```

---

## 2. Design system — drop in once, affects everything

### 2.1  Replace `auditOS/client/tailwind.config.ts` with:

```ts
import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Surfaces
        bg:          'oklch(0.17 0.035 265)',
        'bg-raised': 'oklch(0.205 0.038 265)',
        'bg-card':   'oklch(0.235 0.042 265)',
        'bg-inset':  'oklch(0.14 0.032 265)',
        line:        'oklch(0.36 0.045 265 / 0.9)',
        'line-soft': 'oklch(0.36 0.045 265 / 0.5)',

        // Text
        fg:         'oklch(0.97 0.005 265)',
        'fg-dim':   'oklch(0.80 0.015 265)',
        'fg-mute':  'oklch(0.62 0.025 265)',
        'fg-faint': 'oklch(0.46 0.030 265)',

        // Accents (KPMG-aligned)
        pri:          'oklch(0.62 0.20 260)',  // cobalt
        'pri-tint':   'oklch(0.62 0.20 260 / 0.14)',
        teal:         'oklch(0.74 0.14 175)',
        'teal-tint':  'oklch(0.74 0.14 175 / 0.14)',
        pink:         'oklch(0.65 0.22 10)',
        'pink-tint':  'oklch(0.65 0.22 10 / 0.14)',
        violet:       'oklch(0.68 0.17 295)',
        'violet-tint':'oklch(0.68 0.17 295 / 0.12)',

        // Legacy aliases — DO NOT REMOVE. Pages still use these class names.
        kpmg:        { blue: 'oklch(0.62 0.20 260)', lightBlue: 'oklch(0.68 0.17 295)' },
        compliant:   'oklch(0.74 0.14 175)',
        partial:     'oklch(0.62 0.20 260)',
        nonCompliant:'oklch(0.65 0.22 10)',
        copilotAmber:'oklch(0.62 0.20 260)',
        safeGreen:   'oklch(0.74 0.14 175 / 0.14)',
      },
      fontFamily: {
        sans: ['"Inter Tight"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: { DEFAULT: '6px', lg: '10px' },
    },
  },
  plugins: [],
} satisfies Config
```

### 2.2  Replace `auditOS/client/src/index.css` with:

```css
@import url('https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  font-family: 'Inter Tight', system-ui, sans-serif;
  background: oklch(0.17 0.035 265);
  color: oklch(0.97 0.005 265);
  font-size: 13px;
  line-height: 1.45;
  letter-spacing: -0.005em;
  -webkit-font-smoothing: antialiased;
  min-height: 100vh;
  background-image: radial-gradient(circle at 1px 1px, oklch(0.36 0.045 265 / 0.35) 1px, transparent 0);
  background-size: 32px 32px;
}

.mono { font-family: 'JetBrains Mono', ui-monospace, monospace; }

/* Cards */
.card      { @apply bg-bg-raised border border-line rounded-lg overflow-hidden; }
.card-head { @apply flex items-center gap-2.5 px-4 py-3 border-b border-line; }
.card-title{ @apply text-[13px] font-semibold -tracking-[0.005em]; }
.card-sub  { @apply text-[11.5px] text-fg-mute font-mono; }
.card-body { @apply py-1; }
.card-body-pad { @apply p-4; }

/* Buttons */
.btn {
  @apply inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-bg-card border border-line
         text-fg text-[12.5px] font-medium cursor-pointer transition-colors;
}
.btn:hover     { background: oklch(0.27 0.04 265); }
.btn-primary   { @apply btn bg-pri border-pri; }
.btn-primary:hover { filter: brightness(1.08); }
.btn-ghost     { @apply btn bg-transparent; }

/* Chips */
.chip {
  @apply inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px]
         font-mono text-[10.5px] font-medium tracking-[0.02em]
         border border-line bg-bg-inset text-fg-dim whitespace-nowrap;
}
.chip .dot { @apply w-1.5 h-1.5 rounded-full bg-fg-mute; }
.chip-ok   { @apply chip text-teal;   border-color: oklch(0.74 0.14 175 / 0.40); background: oklch(0.74 0.14 175 / 0.14); }
.chip-ok .dot   { background: oklch(0.74 0.14 175); }
.chip-warn { @apply chip text-pri;    border-color: oklch(0.62 0.20 260 / 0.45); background: oklch(0.62 0.20 260 / 0.14); }
.chip-warn .dot { background: oklch(0.62 0.20 260); }
.chip-bad  { @apply chip text-pink;   border-color: oklch(0.65 0.22 10  / 0.40); background: oklch(0.65 0.22 10  / 0.14); }
.chip-bad .dot  { background: oklch(0.65 0.22 10); }
.chip-info { @apply chip text-violet; border-color: oklch(0.68 0.17 295 / 0.40); background: oklch(0.68 0.17 295 / 0.12); }
.chip-info .dot { background: oklch(0.68 0.17 295); }

/* Progress */
.progress         { @apply h-1 rounded-[2px] bg-bg-inset overflow-hidden w-full; }
.progress > .bar  { @apply h-full bg-pri; }

/* Tables */
.tbl { @apply w-full border-collapse; }
.tbl th {
  @apply text-left font-medium px-4 py-2 font-mono text-[10.5px]
         text-fg-faint uppercase tracking-[0.08em] bg-bg-inset;
  border-bottom: 1px solid oklch(0.36 0.045 265 / 0.5);
}
.tbl td {
  @apply px-4 py-2.5 text-[12.5px] text-fg-dim align-middle;
  border-bottom: 1px solid oklch(0.36 0.045 265 / 0.5);
}
.tbl tr:last-child td { border-bottom: none; }
.tbl tbody tr:hover td { background: oklch(0.235 0.042 265); }
.tbl .ref { @apply font-mono text-[11.5px] text-fg; }
.tbl .nm  { @apply text-fg font-medium; }

/* KPI grid */
.kpi-grid { @apply grid grid-cols-4 border border-line rounded-lg bg-bg-raised overflow-hidden mb-5; }
.kpi      { @apply p-4 border-r border-line relative; }
.kpi:last-child { border-right: none; }
.kpi-label{
  @apply font-mono text-[10.5px] font-medium text-fg-mute uppercase tracking-[0.08em]
         flex items-center gap-1.5;
}
.kpi-value{ @apply text-[26px] font-semibold -tracking-[0.02em] mt-2 flex items-baseline gap-1.5; }
.kpi-value .unit { @apply text-[13px] text-fg-mute font-medium; }
.kpi-delta{ @apply text-[11px] text-teal font-mono mt-1.5 flex items-center gap-1; }
.kpi-delta.down { @apply text-pink; }
.kpi-delta.mute { @apply text-fg-mute; }

/* Form */
.form-label{ @apply block text-[11px] font-medium text-fg-mute mb-1 font-mono uppercase tracking-[0.08em]; }
.form-input{
  @apply w-full bg-bg-inset border border-line rounded px-3 py-2 text-[13px]
         text-fg placeholder:text-fg-faint focus:outline-none focus:border-pri;
}

/* Scrollbars */
::-webkit-scrollbar       { width: 10px; height: 10px; }
::-webkit-scrollbar-thumb { background: oklch(0.35 0.045 265); border-radius: 10px; border: 2px solid oklch(0.17 0.035 265); }
::-webkit-scrollbar-track { background: transparent; }

/* Legacy aliases — keep, other pages use these */
.badge               { @apply inline-flex items-center px-2 py-0.5 rounded-[4px] text-[10.5px] font-medium font-mono; }
.badge-compliant     { @apply chip-ok; }
.badge-partial       { @apply chip-warn; }
.badge-non-compliant { @apply chip-bad; }
.badge-not-started   { @apply chip; }
.badge-in-progress   { @apply chip-info; }
```

---

## 3. Primitive components — restyle but keep contracts

### 3.1  `src/components/Badge.tsx` — same exports, new look

```tsx
import type { ControlStatus, Severity } from '../types'

const statusClass: Record<ControlStatus, string> = {
  COMPLIANT: 'chip-ok', PARTIAL: 'chip-warn', NON_COMPLIANT: 'chip-bad',
  IN_PROGRESS: 'chip-info', NOT_STARTED: 'chip', NOT_APPLICABLE: 'chip',
}
const statusLabel: Record<ControlStatus, string> = {
  COMPLIANT: 'Compliant', PARTIAL: 'Partial', NON_COMPLIANT: 'Non-Compliant',
  IN_PROGRESS: 'In Progress', NOT_STARTED: 'Not Started', NOT_APPLICABLE: 'Not Applicable',
}
const severityClass: Record<Severity, string> = {
  LOW: 'chip', MEDIUM: 'chip-warn', HIGH: 'chip-warn', CRITICAL: 'chip-bad',
}

export function StatusBadge({ status }: { status: ControlStatus }) {
  return <span className={statusClass[status]}><span className="dot" />{statusLabel[status]}</span>
}
export function SeverityBadge({ severity }: { severity: Severity }) {
  return <span className={severityClass[severity]}><span className="dot" />{severity}</span>
}
export function NewBadge() {
  return <span className="chip-info ml-1"><span className="dot" />NEW 2022</span>
}
```

### 3.2  `src/components/ProgressBar.tsx` — same props

```tsx
interface Props { compliant: number; partial: number; nonCompliant: number; total: number }

export function ProgressBar({ compliant, partial, nonCompliant, total }: Props) {
  if (total === 0) return <div className="progress" />
  const c = (compliant / total) * 100
  const p = (partial / total) * 100
  const n = (nonCompliant / total) * 100
  return (
    <div className="progress flex">
      <div style={{ width: `${c}%`, background: 'oklch(0.74 0.14 175)' }} className="h-full transition-all" />
      <div style={{ width: `${p}%`, background: 'oklch(0.62 0.20 260)' }} className="h-full transition-all" />
      <div style={{ width: `${n}%`, background: 'oklch(0.65 0.22 10)'  }} className="h-full transition-all" />
    </div>
  )
}
```

### 3.3  `src/components/Sidebar.tsx` — same nav structure, new shell

Keep all existing routes, the `useAuth` + `useParams` usage, the MANAGER/PARTNER gating, and the Sign-out button. Just swap the markup for:

- `w-[232px] bg-bg-raised border-r border-line flex flex-col h-screen sticky top-0`
- Brand: "Audit OS" with a 22×22px gradient square ("A") — use `linear-gradient(135deg, oklch(0.62 0.20 260), oklch(0.65 0.22 10))`
- Section labels in mono uppercase, 10px, `text-fg-faint`
- Nav links:
  - base: `flex items-center gap-2.5 px-2 py-1.5 mx-2 my-0.5 rounded text-[13px]`
  - idle: `text-fg-dim hover:bg-bg-card hover:text-fg`
  - active: `bg-bg-card text-fg shadow-[inset_0_0_0_1px_oklch(0.36_0.045_265/0.9)]`
- Footer: 26px gradient avatar with user initials + name + role (mono, 10.5px) + Sign-out link

---

## 4. Per-page rewrite specs

> **Golden rule**: keep all existing hooks/selectors/queries. Only replace the returned JSX.

### 4.1  `pages/Dashboard.tsx`

Keeps `useParams`, `useEngagement(engagementId)`, `useEngagementStats(engagementId)`, and the team filter + daysLeft calculation.

**Layout:**
1. **Page head** — `engagement.clientName` as h1 (22px, 600) + status `chip-info`; subtitle mono with `engagementCode · ISO 27001:2022 · Phase {currentPhase}`; right-side action buttons linking to `checklist`, `evidence`, `review`.
2. **KPI grid (4 cols)** from `stats`:
   - Compliant (teal delta "of {total} controls")
   - Partial (mute delta "under remediation")
   - Non-Compliant (pink delta "gaps to close")
   - Open flags (mute delta "manager review")
   - If stats missing → show `—`.
3. **Assessment progress card** — existing `<ProgressBar>` + a mono-labelled legend row (dots + Compliant/Partial/Non-Compliant).
4. **Quick links (3 cards)** — Checklist / Evidence Vault / Review linking to the same routes as before. Secondary text comes from `stats.notStarted`, `stats.evidenceCount`, `stats.openFlags` (show `—` / `0` if missing).
5. **Team card + Timeline card (2-col grid)** — Team rows: name + role chip (`chip-info`). Timeline: Start / Target / Days remaining, where Days remaining uses `chip-bad` if <14, `chip-warn` if <30, `chip-ok` otherwise.
6. **Compliance-by-domain card** *(new)* — if the controls hook is available, group by Annex A domain prefix (`A.5 Organizational`, `A.6 People`, `A.7 Physical`, `A.8 Technological`) and render 4 horizontal bars. If no data, render the 4 rows at 0%. **Do not invent domains.**
7. **NCR distribution donut** *(new)* — if NCR data is available for this engagement, render a 120×120 SVG donut split by severity (Critical=pink, High=pri, Medium=violet, Low=teal), with the total in the centre. If empty, render an empty donut with "0 OPEN" text.
8. **Upcoming deadlines tile list** *(new)* — derive from engagement milestones / NCR due dates if present. Otherwise render "No deadlines in the next 14 days".

Wrap the page in `<div className="flex-1 px-7 py-6 max-w-[1360px] w-full">`.

### 4.2  `pages/Checklist.tsx`

- Page head: "Checklist · {clientName}" + phase chip, subtitle mono with `{total} controls · {assessed} complete · {open} open`.
- Filter bar (replace existing) — chips for each Annex A domain derived from the actual distinct domains in the controls list.
- Controls table using `.tbl` classes: columns Ref, Control, Status (`<StatusBadge>`), Severity (`<SeverityBadge>`), Evidence count, Owner. Row click keeps existing behaviour.
- Right rail on detail view: "Control metadata" card (all fields from the control object) + "Evidence" card listing the control's evidence files with their status chip.
- The "Auditor remarks" textarea keeps the `pri-tint` background and `pri-border` border.

### 4.3  `pages/Evidence.tsx`

- Page head with KPI grid: Verified / Pending review / Flagged / This week — computed from the existing evidence list (count where `status === 'VERIFIED'`, etc.). If status field doesn't exist, show `—`.
- Filter bar (search input using `.form-input`, chip filters by type/engagement/status).
- Evidence table with columns matching your current data: Filename, Control, Engagement, Size, Uploaded, By, Status chip.

### 4.4  `pages/RiskRegister.tsx`

- Page head + "Generate risk entry" button linking to the existing Copilot flow.
- Two-column layout: risk heatmap (5×5, cells coloured by Likelihood × Impact product) + top risks list.
- All risks table below: ID, Title, Owner, Likelihood, Impact, Score, Treatment, Status chip.
- Heatmap cell count = count of risks where `likelihood === L && impact === I`.

### 4.5  `pages/NCRTracker.tsx`

- Page head + tabs for Open / In remediation / Closed (counts from existing data).
- Table: ID, Title, Control, Engagement, Severity chip, Owner, Due, Status chip.

### 4.6  `pages/ManagerCentre.tsx`

- KPI grid: Awaiting approval / AI-assisted this week / Team utilization / Avg review time — wired to existing manager data. If fields don't exist, show `—`.
- Approval queue tile list using real review items.
- AI usage heatmap — if `aiAssistedCount` per engagement doesn't exist, render each engagement row with a flat 0% bar.

### 4.7  `pages/PolicyTracker.tsx`

- Table: Code, Policy, Owner, Version, Last reviewed, Next due, Status chip (Current / Review soon / Overdue / Draft based on existing `reviewedAt` / `nextDueAt` / `status`).

### 4.8  `pages/KnowledgeBase.tsx`

- Grid of 6 framework cards (ISO 27001, SOC 2, PCI DSS, etc.) — use the actual KB categories your data returns.
- "Recently referenced" tile list below using existing KB view history.

### 4.9  `pages/ClientPortal.tsx`

- Two-column layout: Open requests (tile list) + Messages (feed). All from existing portal data.

### 4.10  `pages/Report.tsx`

- Main column: Executive summary with real `engagement.clientName`, `scope`, `maturityLevel` if present.
- Right rail: Sections list (from existing report data) + Headline stats (counts from controls).

### 4.11  `pages/Engagements.tsx`

- Tabs: Active / In review / Draft / Archived (counts from existing list filtered by status).
- Table: ENG code, Name, Framework, Lead, Phase chip, Progress bar, Due, NCRs count. Row links to `/engagement/:id`.

---

## 5. Command bar (`CopilotCommandBar.tsx`)

Keep the existing `CopilotContext` wiring. Restyle the overlay:
- Backdrop: `position:fixed inset:0 background: oklch(0.10 0.030 265 / 0.55) backdrop-blur-sm grid place-items-start justify-center padding-top:14vh z-50`
- Modal: 640px max, `bg-bg-raised border border-line rounded-lg shadow-[0_30px_80px_oklch(0_0_0/0.5)]`
- Context strip at top: small chips showing current engagement / control / status / phase (from context, not hardcoded) + "No client data in payload" safety indicator on the right (teal)
- Input row with spark icon (cobalt) + "What do you want Copilot to do?" placeholder + Enter kbd
- Suggestions list scoped to the current control/page
- Footer: "Sends: control metadata + auditor notes only" (teal) + "Accepting logs as AI-assisted in audit trail"

Keep the `Cmd/Ctrl+K` shortcut and `Escape` to close.

---

## 6. Execution order (do in this sequence)

1. Apply `tailwind.config.ts` + `index.css` + fonts — verify dev server compiles
2. Restyle `Sidebar`, `Badge`, `ProgressBar` — verify all pages still render
3. Rewrite `Dashboard.tsx` — verify with real DB data (empty states should appear gracefully)
4. Rewrite `Checklist.tsx`
5. Rewrite `Evidence.tsx`, `RiskRegister.tsx`, `NCRTracker.tsx`
6. Rewrite `ManagerCentre.tsx`, `PolicyTracker.tsx`, `KnowledgeBase.tsx`, `ClientPortal.tsx`, `Report.tsx`, `Engagements.tsx`
7. Restyle `CopilotCommandBar.tsx`

After each phase, run `npm run dev` and confirm no console errors and no data regressions.

---

## 7. Acceptance criteria

- Visual: matches `sample-ui/Audit OS — Sample UI v3 Full.html` navigation, colors, typography, spacing, and chip/card/KPI styling
- Data: every number, name, and list entry traces back to an existing hook or API response — **zero hardcoded mock data**
- Behaviour: all existing routes, auth gating, Copilot flows, and form submissions still work
- Empty states: when data is missing, the UI shows `—` / `0` / "No data yet" instead of breaking
- No new npm deps, no schema changes, no new API endpoints

---

**End of brief. Paste into Claude Code and begin.**
