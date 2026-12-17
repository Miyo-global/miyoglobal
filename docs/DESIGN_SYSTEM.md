# MIYO design system (Phase 3)

Supersedes `docs/prd/DESIGN_SYSTEM.md` wherever they disagree (fonts, colours, type scale, shells).
Reference material: `MIYO-UI-Revamp/Preview.html`, `Home.png`, `Deck.png` (outside the repo).

## Principles

1. Each screen is built around one primary task. The page title says what it is; the first thing below it is
   what needs doing. Summary figures come after active work.
2. One primary action per section. Gold (`accent`) is for the single action a public section asks for; navy
   (`primary`) is the main action in a workspace. Secondary actions are quiet outlines or text-weight
   buttons, never underlined links.
3. Rows before cards. Lists of things are rows divided by rules inside one panel (`RowList`, `Table`), not a
   grid of bordered cards. Cards are for genuinely separate objects (a candidate profile in a deck, a pitch).
4. Honest content. No fake metrics, no invented trust badges, no decorative gradients, glass or emoji.
   Sample data is always labelled as sample; the verified workspace never shows sample copy.
5. Accessible by default: 44 px minimum targets (46 to 54 px buttons, 48 px inputs), visible focus ring
   (`--focus`, 3 px), WCAG AA text contrast, 3:1 control borders, reduced motion honoured.

## Typography

Fonts are self-hosted from `@fontsource-variable/manrope` and `@fontsource-variable/dm-sans` (SIL OFL), imported
in `src/app/layout.tsx`. No build-time font fetch. The latin-ext subset carries the rupee sign; Arabic and
Devanagari names fall back to the platform sans.

| Role | Family | Class | Size | Weight / leading / tracking |
| --- | --- | --- | --- | --- |
| Public display | Manrope | `text-display` | 38 → 80 px fluid | 780 · 1.04 · −0.05em |
| Workspace H1 | Manrope | `text-h1` | 28 → 40 px fluid | 740 · 1.15 · −0.035em |
| Section title | Manrope | `text-h2` | 20 → 26 px fluid | 700 · 1.25 · −0.025em |
| Sub-section | Manrope | `text-h3`, `text-title-lg`, `text-title-md` | 18, 20, 17 px | 700 |
| Pull quote | Manrope | `text-quote` | 19 → 24 px | 650 · 1.36 |
| Figures | Manrope | `text-stat` + `.tabular` | 26 → 32 px | 760, tabular numerals |
| Lead paragraph | DM Sans | `text-body-lg` | 19 px | 400 · 1.56 |
| Body | DM Sans | `text-body` / `text-body-md` | 16 px | 400 · 1.5 |
| Dense body, table cells | DM Sans | `text-body-sm` | 15 px | 400 · 1.47 |
| Labels and actions | DM Sans | `text-label-md`, `text-label-lg` | 15, 16 px | 600 |
| Metadata (secondary only) | DM Sans | `text-label-sm`, `text-meta` | 14 px | 500 / 400 |

- Headings (`h1` to `h4`) get Manrope from the base layer; `font-heading` applies it to names and other
  non-heading elements.
- DM Sans ships no tabular figures. Numbers that must line up (money columns, counts, timers) use `.tabular`,
  which switches to Manrope with `tnum`. `Td num` applies it automatically.
- Banned by `scripts/design-lint.ts`: any other font family, `serif` or `monospace` in a font stack,
  `font-serif` and `font-mono` classes, `next/font/google`, and any font package other than the two above.
  `@fontsource/ibm-plex-sans` stays only as a dev dependency for the ffmpeg sample-video renderer.

## Colour

All colours are CSS variables in `src/app/globals.css`; components use the Tailwind names.

| Token | Value | Use |
| --- | --- | --- |
| `primary` / ink | #111E30 | Text, primary buttons, active states |
| `surface-card` | #FFFFFF | Panels, public pages |
| `surface` / cloud | #F5F7FA | Workspace background, hovers |
| `surface-container` | #EEF1F5 | Chips, tracks |
| `text-secondary` | #546173 | Secondary text (5.9:1 on white) |
| `outline` | #E0E5EA | Rules and panel borders |
| `field` | #7C8898 | Form control borders (3.3:1 on surface) |
| `brand-gold` | #FFCE50 | Accent buttons, active nav fill, markers. Always with dark ink, never small text |
| `gold-container` / `on-gold-container` | #FFF2CB / #704505 | Sample-data pill, active sidebar item |
| `success` | #126749 | Success text, verified states |
| `focus` | #4074DE | Focus ring |

Warning, danger and info each have text, container and border shades. Status pills: `StatusChip tone=…`.

## Spacing, radius, elevation

4/8 px rhythm (`xs` 4, `sm` 8, `md` 12, `lg` 16, `xl` 24, `2xl` 32, `3xl` 48). Gutters 16 to 24 px; sections
24 to 40 px apart. Radius: controls 10 to 12 px (`rounded-[10px]`, `rounded-md`), panels 16 to 20 px
(`rounded-lg`, `rounded-xl`), dialogs 24 px. Shadows are minimal; `shadow-deck` is reserved for the profile
under review, `shadow-3` for dialogs and toasts.

## Building blocks

| Component | File | Notes |
| --- | --- | --- |
| `AppShell`, `WorkspacePill` | `components/shell/SideNav.tsx` | Light grouped sidebar (lg+), context bar with sample/verified pill, phone drawer. One shell for candidate, company and desk |
| `CandidateHeader`, `CandidateTabBar` | `components/shell/CandidateChrome.tsx` | Phone header with back button and per-screen shortcut; 4-tab bar with gold indicator |
| `PublicHeader`, `PublicFooter` | `components/shell/PublicShell.tsx` | 84 px header, navy Sign in, cloud footer |
| `Button`, `LinkButton` | `components/ui/Button.tsx` | `primary`, `accent` (gold), `secondary`, `ghost`, `danger`, `danger-solid`; `sm` 40, `md` 46, `lg` 54 px |
| `Field`, `Input`, `Textarea`, `Select`, `CurrencyInput`, `Checkbox`, `ErrorSummary` | `components/ui/Field.tsx` | 48 px inputs, 16 px text, inline errors with a dot marker |
| `Card`, `Section`, `Stats`, `RowList`, `PageHeader`, `Banner`, `EmptyState`, `DefList`, `Meter`, `Skeleton` | `components/ui/Misc.tsx` | `PageHeader` has an optional gold-dot kicker |
| `Table`, `Th`, `Td`, `Tr`, `TableEmpty`, `Tabs`, `FilterChip`, `Pagination`, `Toolbar` | `components/ui/Table.tsx` | Rounded panel, white header row, tabular numbers |
| `Chip`, `StatusChip`, `SkillBadge`, `TrustBadge`, `PayBandChip`, `CountPill` | `components/ui/Chips.tsx` | Pills |
| `Sheet` | `components/ui/Sheet.tsx` | Bottom sheet on phones, centred dialog on larger screens |
| `Toast`, `TimerChip`, `OfflineBanner` | `components/ui`, `components/shell` | |

## Motion

120 to 320 ms, `ease-standard`. `rise-in` for dialogs, drawers and toasts; hover colour changes only; a 1 px
press on buttons. Everything collapses under `prefers-reduced-motion`.

## Email

`src/server/email/templates.ts`: table layout, inline styles, one `EMAIL_COLOURS` palette (the only place
outside `globals.css` where hex values are allowed), a system sans stack, a gold action button and a plain
link fallback.
