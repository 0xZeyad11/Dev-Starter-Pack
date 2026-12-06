# CoreCraft Design System: Editorial Systems Studio

- **Product**: CoreCraft (Dual-Track Design Patterns & System Design Learning Studio)
- **Theme Mode**: CoreCraft Light by default, with Tokyo Night available as the dark alternative. Reading surfaces stay bright and calm; code editors retain a dark focused canvas.
- **Dial**: `ENERGY 3 / RHYTHM 3 / MOTION 2`

---

## 1. Design Read & Identity

> Reading this as: Dual-track engineering learning studio (Design Patterns + System Design) for backend developers, in a warm editorial workspace style, dial ENERGY 3 / RHYTHM 3 / MOTION 2.

- **Identity Motif**: Numbered learning waypoints, generous editorial reading columns, soft paper surfaces, and compact monospace progress details.
- **Palette Discipline**: Warm gray-green canvas, white cards, deep evergreen ink, teal actions, and quiet semantic status colors. Code workspaces use a separate dark graphite surface.

---

## 2. Verified Theme Palettes

CoreCraft supports two selectable themes persisted under `localStorage["corecraft-theme"]` and switched live via `html[data-theme]`, CSS variables + Tailwind v4 `@theme inline` (`--color-cc-*`), SVG variable tokens, and Monaco Editor themes (`dp-gruvbox-black` / `dp-dark`):

### 2A. CoreCraft Light `[data-theme="gruvbox-black"]` (Default; ID retained for existing preferences)

| Token | Hex | Contrast Verified |
| --- | --- | --- |
| `--bg-well` / `--bg-canvas` | `#e9eeea` / `#f5f7f4` | Soft neutral-green learning surfaces |
| `--bg-surface` / `--bg-elevated` | `#ffffff` / `#f8faf8` | Clean reading cards and raised controls |
| `--text-heading` / `--text-primary` | `#1b2c23` / `#293b32` | Deep evergreen ink for strong reading contrast |
| `--text-secondary` / `--text-muted` | `#4b6256` / `#5c7165` | Muted supporting copy |
| `--accent` (`--accent-ink`) | `#087568` (`#ffffff`) | Teal actions with white foreground |
| `--status-pass` / `--status-warn` / `--status-danger` | `#28784d` / `#955c10` / `#b43d42` | Restrained semantic status colors |
| `--border-control` | `#71857a` | Defined controls on pale surfaces |

### 2B. Tokyo Night `[data-theme="tokyo-night"]`

All foreground/background pairs were verified programmatically with `contrast-check.py` (WCAG 2.1 AA >= 4.5:1 normal text, >= 3.0:1 interactive borders):

```css
:root {
  color-scheme: dark;

  /* Tokyo Night Surfaces */
  --bg-well: #16161e;
  --bg-canvas: #1a1b26;
  --bg-surface: #1f2335;
  --bg-elevated: #24283b;

  /* Structural & Control Borders */
  --border-subtle: #2f354d;
  --border-control: #6b76a3; /* 4.06:1 vs #16161e */
  --border-hover: #7985b8;   /* 4.06:1 vs #24283b */

  /* Typography Ink */
  --text-heading: #e0e6ff;   /* 12.54:1 vs #1f2335 */
  --text-primary: #c0caf5;   /* 10.59:1 vs #1a1b26 */
  --text-secondary: #a9b1d6; /*  6.90:1 vs #24283b */
  --text-muted: #9aa5ce;     /*  6.00:1 vs #24283b */

  /* Signature Accent */
  --accent: #7aa2f7;         /*  6.79:1 vs #1a1b26 */
  --accent-hover: #8fb4ff;
  --accent-ink: #16161e;     /*  7.14:1 on #7aa2f7 */

  /* Semantic Status */
  --status-pass: #9ece6a;    /*  8.51:1 vs #1f2335; #16161e ink = 9.84:1 */
  --status-warn: #e0af68;    /*  7.78:1 vs #1f2335 */
  --status-danger: #f7768e;  /*  5.88:1 vs #1f2335 */
  --status-cyan: #7dcfff;    /*  9.80:1 vs #1f2335 */
}
```

---

## 3. Typography Pairing (`R-06`)

- **Display / Headings (`--font-display`)**: `Bricolage Grotesque` — gives lesson titles and studio headers unmistakable geometric architectural personality distinct from generic SaaS sans-serifs.
- **Body / UI (`--font-sans`)**: `IBM Plex Sans` — engineered for dense technical reading, crisp small-size legibility, and clear distinction between `1`, `l`, and `I`.
- **Code / Telemetry / Index Tags (`--font-mono`)**: `IBM Plex Mono` — paired tabular figures for QPS math, XP ledgers, code blocks, and blueprint index markers.

---

## 4. Major Decision Rationale (`R-31`)

- **Why CoreCraft Light by default**: Long tutorials benefit from comfortable reading contrast and open, calm surfaces; dark code editors retain focus and separation when learners practice.
- **Why Asymmetric Focal Hero + Ledger Strips**: Prevents flat 4-box metric grid monotony (`R-14`, `R-05`) and gives every screen one primary focal action.
- **Why teal for actions**: It creates a clear action color distinct from neutral navigation, progress, and semantic warnings.
- **Why 44px mobile touch minimums & collapsible `<xl` menu**: Keeps navigation clear and thumb reachable as the primary nav grows.
- **Why a focused reading width (`max-w-[1520px]`) & Rich Rendered Markdown**: Keeps tutorials and pattern guides at comfortable line lengths, with clean headings, inline code, callouts, formulas, tables, and Markdown notes.
