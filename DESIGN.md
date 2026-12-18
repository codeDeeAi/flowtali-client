# Flowtali design

**The idea: paper on a desk.** Documents are square white paper. Everything around them (buttons, fields, cards, sections) is soft and rounded. It should be obvious at a glance which part is the document.

**The test for any screen:** could someone who sends three invoices a month see what they are owed and what to do next?

Tokens live in `src/assets/main.css`. Use them; do not put hex values in components (documents in `src/components/documents/paper` are the exception, because they must print the same everywhere).

## Colour

| Job | Light | Dark | Token |
| --- | --- | --- | --- |
| Text | `#08251b` | `#e9f5ee` | `gray-1000` |
| Page | `#ffffff` | `#071711` | `gray-100` |
| Quiet panel | grey | raised green | `gray-200`, `bg-200` |
| Main action | `#0b3b2a` | light green | `green-700` (hover `800`) |
| Desk | `#0b3b2a` | `#0b3b2a` | `.desk` |
| Money that arrived | `#00c853` | `#00c853` | `--color-money` |
| Late | `#c9203d` | lighter red | `--color-late`, `--color-overdue` |

Bright green means money that has arrived, and nothing else. Red means late or destructive. No gradients, no glows.

## Type

Overpass for everything, Overpass Mono for document numbers and code. Both are self-hosted. Page titles use `.page-title`, public sections `.section-title`. Nothing under 14px. Sentence case. No small uppercase labels above headings, no dots as separators.

## Shape

| Thing | Radius |
| --- | --- |
| Documents | square, 2 to 3px at most |
| Fields | `--radius-field`, 14px |
| Cards and panels | `rounded-xl`, 24px |
| Whole sections | `rounded-3xl`, 32px |
| Buttons, choices, status labels, menu items | `rounded-full` |

Controls are at least 44px high.

## Building blocks

- `.btn-primary`, `.btn-ghost`, `.btn-error` on paper; `.on-desk` and `.on-desk.quiet` on the desk.
- `SegmentedChoice` for two to four options, `DocStatus` for document status.
- `PaperSheet` draws invoices and receipts, `LetterSheet` draws letters. Editors, previews, share links, PDF and the landing page all use them. Designs are listed in `paper/designs.ts`.
- `DesignPicker` chooses a design and colour, `QuickPreview` lays the live document beside a form.
- `PaperChart` wraps ECharts. Colours come from `charts/ink.ts`. One currency per chart, never a second axis.

## Movement

anime.js, through `usePaperMotion`: a stamp lands, a receipt prints, a money bar fills. Each shows something that happened. The page must be correct without it, and it does not run with reduced motion or in a hidden tab.

## Words

Say what happened or what to do. Every string exists in en, cs, de and fr; German uses Sie, French vous, Czech vy.

## Embeds

Hosts can set `primaryColor`, `backgroundColor`, `textColor`, `fontFamily` and `borderRadius`. `useEmbedTheme.ts` maps them onto the tokens above and picks black or white button text to suit. Embeds are dark by default; a light `backgroundColor` switches them to the light palette, so a host's dark text never lands on dark panels.
