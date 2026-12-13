# FBI Design System & Landing Page Spec — "Retro Arcade"

Source: `Retro Arcade Home Page.html` (approved design for the landing page).
Functional rules still come from [Context-FBI.md](Context-FBI.md) and the stories in [Frontend-User-Stories-FBI.md](Frontend-User-Stories-FBI.md). This document only defines **look, layout, copy and behaviour of the UI**. If something here conflicts with Context §2.4, Context wins (see §9).

---

## 1. Visual direction

- **Theme:** 8-bit / 16-bit arcade cabinet. Each subject is a "world", each official exam a "screen", the user is "1P".
- **Dark only:** a single dark palette, no light mode.
- **Pixel geometry:** no rounded corners (`border-radius: 0` everywhere), hard 4 px borders made with `box-shadow`, pixel-art SVG sprites, CRT scanlines.
- **UI language:** Catalan, written in UPPERCASE for headings, buttons and navigation; sentence case for body text.
- **Tone:** playful arcade metaphors ("PREM START PER APROVAR", "GAME OVER", "CONTINUAR?"), but rules and data are always stated plainly.

---

## 2. Design tokens

### 2.1 Colours

| Token | Hex | Use |
|---|---|---|
| `bg` | `#0b0820` | Page background |
| `surface-1` | `#120d30` | Header, footer, card headers, panels, subject tiles |
| `surface-2` | `#16113a` | Cards, inputs, selects, secondary buttons |
| `edge` | `#2a1f6b` | Section dividers (4 px), secondary button background, table row separators |
| `edge-dim` | `#3a2f86` | Dim pixel border (`.px-dim`), muted year label, locked badge |
| `ink-dark` | `#1a1245` | Text on yellow surfaces |
| `screen-black` | `#05030f` | Sprite only (arcade screen) |
| `text` | `#f4f1ff` | Primary text and the bright pixel border (`.px-box`) |
| `text-2` | `#c9c3f0` | Secondary/body text |
| `text-3` | `#e8e6f5` | List text, 2nd place in ranking |
| `muted` | `#9d95d6` | Captions, table headers, placeholders |
| `accent` | `#ff3d8b` | **Primary accent (configurable)**: main CTAs, "START", card play button, create-test banner |
| `cyan` | `#2de2e6` | Links, "CUSTOM" badge, search submit, subject name on cards |
| `yellow` | `#ffd23f` | Link hover, focus outline, "OFFICIAL" badge, ticker, admin button/notice, 1st place |
| `green` | `#5fe07a` | Sprites (correct answer marks) |
| `orange` | `#ff9d6b` | 3rd place in ranking |

The design allows the accent to be swapped for `#2de2e6`, `#ffd23f` or `#5fe07a`. Keep **one** accent through the app via a CSS variable (`--accent`).

### 2.2 Typography

| Role | Font | Sizes used |
|---|---|---|
| Display / UI labels (`font-pixel`) | **Press Start 2P** (Google Fonts, OFL), weight 400 | H1 `clamp(28px, 4.2vw, 56px)`; H2 24 / 20 / 16 px; H3 13–14 px; buttons 10–14 px; badges 10 px; eyebrows 11 px |
| Body / data (`font-terminal`) | **VT323** (Google Fonts, OFL), weight 400 | Base 24 px; lead 30 px; nav 26 px; table 28 px; captions 18–22 px; input 28 px |

- Base `line-height: 1.25`; pixel headings use `1.3–1.6`.
- Headings and buttons get `letter-spacing: 1–2px`.
- VT323 is small for its point size, so **body text never goes below 18 px**.

### 2.3 Spacing & layout

- Content container: `max-width: 1240px; margin: 0 auto; padding-inline: 24px`.
- Section vertical padding: 64–88 px top, 40 px bottom (96 px before the footer).
- Gaps: 12–18 px inside components, 22–36 px between cards, 48–56 px between columns.
- Grids are responsive with no breakpoints: `repeat(auto-fill, minmax(300px, 1fr))` (test cards), `minmax(260px, 1fr)` (subject tiles), `auto-fit, minmax(240px, 1fr)` (steps).
- Two-column blocks use `flex-wrap` with `flex: 999 1 <basis>` + `flex: 1 1 <basis>`, so they stack on narrow screens.

### 2.4 Borders, elevation, effects

- **Bright pixel frame** (`.px-box`): four 4 px `box-shadow`s in `#f4f1ff` (top, bottom, left, right). It leaves the corners empty, which gives the pixel look. Needs `margin: 4px`.
- **Dim pixel frame** (`.px-dim`): the same, in `#3a2f86`.
- **Bevel** on buttons: `inset -4px -4px 0 rgba(0,0,0,.38), inset 4px 4px 0 rgba(255,255,255,.42)`; it inverts on `:active`.
- **CRT scanlines** (optional, on by default): an absolute overlay with `repeating-linear-gradient` (1 dark line every 4 px, 22 % black), `pointer-events: none`, `aria-hidden`.
- **CRT glow** (optional, on by default) on the H1: `text-shadow: 0 0 12px rgba(45,226,230,.55), 4px 4px 0 #2a1f6b`; without glow, only `4px 4px 0 #2a1f6b`.
- Decorative "stars": tiny 4–8 px coloured squares absolutely positioned in the hero (`aria-hidden`).

---

## 3. Components

| Component | Spec |
|---|---|
| **Pixel button** (`.px-btn`) | Press Start 2P 12 px, `min-height: 48px` (44 px compact, 56–60 px hero), `padding: 0 20px`, bevel + bright pixel frame, `inline-flex` with an icon gap of 10 px. Hover: `translateY(-2px)` + `brightness(1.12)`. Active: `translateY(2px)` + inverted bevel. Transition `80ms steps(2)`. Variants by background: **primary** = accent / white text; **secondary** = `#2a1f6b` / `#f4f1ff`; **ghost** = `#16113a` / `#c9c3f0`; **highlight** = `#ffd23f` / `#1a1245`; **info** = `#2de2e6` / `#0b0820`. |
| **Toggle button** | A pixel button with `aria-pressed`. Pressed = accent bg; unpressed = ghost. |
| **Pixel input** (`.px-input`) | VT323 28 px, transparent, height 56 px, `caret-color: #ffd23f`, placeholder `#9d95d6`. It sits inside a `.px-box` on `#16113a` with a leading sprite icon and a trailing blinking yellow block cursor (12×24 px). |
| **Pixel select** (`.px-select`) | Press Start 2P 11 px, `#16113a`, height 56 px, padding 14 px, wrapped in `.px-box`. |
| **Focus** | For buttons, inputs and selects: `outline: 4px dashed #ffd23f; outline-offset: 8px`. |
| **Badge** | Press Start 2P 10 px, `padding: 8px 10px`, solid colour, no border: `★ OFICIAL` (yellow/ink-dark), `✎ PERSONALITZAT` (cyan/bg). |
| **Test card** | `.px-box` on `#16113a`. Header strip on `#120d30` with a 4 px bottom border `#0b0820`, holding the type badge + year (Press Start 22 px, `#3a2f86`). Body: subject (cyan, 22 px) → title (Press Start 13 px) → meta (`#c9c3f0`) → footer row with a "DETALLS" link + play button (pushed down with `margin-top: auto`). |
| **Subject tile** | Whole tile is a link. `.px-dim` on `#120d30`, padding 22 px, 64 px sprite + name (Press Start 11 px) + `M-n · ENTRA ►` (muted). Hover: the sprite "hops" (`translateY(-6px)`, `steps(2)`). |
| **Panel** | `.px-box` (primary) or `.px-dim` (secondary) on a surface colour, padding 28–32 px, column flex. |
| **Leaderboard table** | Real `<table>` with `scope="col"` headers (Press Start 10 px, muted); rows in VT323 28 px with a `4px dotted #2a1f6b` top border; rank colour by position (1st yellow, 2nd `#e8e6f5`, 3rd orange, others `#c9c3f0`); the username links to the profile; scores are right-aligned; horizontal scroll on overflow. |
| **Empty state "GAME OVER"** | `.px-box`, centred: "GAME OVER" (Press Start 16 px, accent pink), message (28 px), `CONTINUAR? NETEJA ELS FILTRES` button (info variant). |
| **Ticker** | Full-width yellow strip with 4 px `#2a1f6b` borders above and below, Press Start 12 px in `#1a1245`. The content is duplicated and scrolls `translateX(0 → -50%)` over 34 s, linear, infinite. |
| **Visually hidden label** | `position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0)`, used for the search input and the select. |

### 3.1 Sprites (inline SVG pixel art)

All sprites use `shape-rendering: crispEdges; image-rendering: pixelated` and a small `viewBox` (4–24 units) scaled up.

| Sprite | Size | Where |
|---|---|---|
| Logo (mini arcade cabinet) | 40 px, viewBox 10 | Header |
| User avatar | 20 px, viewBox 6 | Profile button |
| Magnifier | 28 px, viewBox 7 | Search input |
| Play triangle | 16 px, viewBox 4 | "EXPLORA EL CATÀLEG" |
| Arcade cabinet (hero) | 264×352 px, viewBox 24×32 | Hero, `role="img"`, aria-label "Màquina arcade en pixel art" |
| Subject icons (rocket, diamond, satellite, sword, slime, tetromino blocks) | 64 px, viewBox 12 | Subject tiles (decorative) |
| Badges (gold, cyan, locked) | 56 px, viewBox 8 | Badge strip, `role="img"` with an aria-label |

Decorative sprites get `aria-hidden="true"`; sprites that carry meaning get `role="img"` + an `aria-label`.

### 3.2 Motion

| Animation | Definition | Used on |
|---|---|---|
| `blink` | `opacity` 0 at 50 %, `1s steps(1) infinite` | Cursor block, "INSEREIX CONEIXEMENT" |
| `tick` | `translateX(0 → -50%)`, `34s linear infinite` | Rules ticker |
| `hop` | `translateY(-6px)` at 50 %, `.5s steps(2) infinite` | Subject tile sprite on hover |
| Button press | `80ms steps(2)` transform | `.px-btn` |

**All of these are turned off under `@media (prefers-reduced-motion: reduce)`.**

---

## 4. Landing page (`/`) structure

Canvas reference: 1440 × 4300 px. Sections in order:

### 4.1 Header — FE-BASE-03

- Sits on `#120d30` with a 4 px `#2a1f6b` bottom border.
- **Brand:** logo sprite + "FBI" (Press Start 18 px) + "ARCADE DE TESTS · UdL" (muted). Links to `/`.
- **Main nav** (`aria-label="Principal"`, VT323 26 px, cyan links):

  | Label | Target |
  |---|---|
  | ASSIGNATURES | subjects |
  | CATÀLEG | catalog |
  | RÀNQUINGS | leaderboards |
  | COM ES PUNTUA | ranking criteria |
  | INFORMACIÓ | how it works / info |

- **Right side, depending on role:**
  - **Visitor:** `INICIA SESSIÓ` (secondary) + `REGISTRA'T` (primary/accent).
  - **Student:** `EL MEU HISTORIAL` link + a profile button (ghost) with the avatar sprite and the **username**.
  - **Admin:** everything a student sees, plus `PANELL D'ADMIN` (highlight/yellow).

### 4.2 Hero + search — FE-COM-02, FE-COM-04, FE-ADM-15

- **Eyebrow** (cyan, Press Start 11 px): `◆ PRÀCTICA · AUTOAVALUACIÓ · COMPETICIÓ SANA`.
- **H1:** `PREM START PER APROVAR`, with "START" in the accent colour and a line break after it.
- **Lead** (30 px, `#c9c3f0`, max 620 px): "Prepara les assignatures de la Universitat de Lleida amb exàmens reals d'altres anys. Juga tests oficials, supera el teu rècord personal i puja als rànquings per assignatura i global."
- **Search form** (`role="search"`):
  - Text input with placeholder `CERCA TESTS...` and the hidden label "Cerca tests pel títol".
  - Subject select (hidden label "Filtra per assignatura") with these options:
    - `TOTES LES ASSIGNATURES`
    - `ARQ. SOFTWARE`
    - `BASES DE DADES`
    - `XARXES`
    - `ALGORÍSMICA`
    - `SIST. OPERATIUS`
    - `ESTRUCT. DADES`
  - Submit button `VA!` (info variant).
- **CTAs:**
  - `▶ EXPLORA EL CATÀLEG` (primary, large).
  - Visitor: `1P START · REGISTRA'T` (highlight).
  - Logged in: `+ CREA UN TEST` (secondary).
- **Admin only:** a yellow notice reading "▲ MODE ADMIN: els teus intents es corregeixen, però mai compten per als rànquings."
- **Right column:** the arcade cabinet sprite, with the blinking caption `INSEREIX CONEIXEMENT` below it.

### 4.3 Rules ticker — FE-COM-10

The five messages loop, each prefixed with ★:

1. ELS TESTS OFICIALS COMPTEN PER ALS RÀNQUINGS
2. NOMÉS COMPTA EL TEU MILLOR RESULTAT PER TEST
3. TESTS PERSONALITZATS = PRÀCTICA LLIURE
4. LES PUNTUACIONS ENVIADES NO CANVIEN MAI
5. GUANYA INSÍGNIES AMB ELS TESTS OFICIALS

### 4.4 Featured tests "PANTALLES DESTACADES" — FE-COM-02, FE-ADM-36, FE-AUT-04

- **Subtitle:** "Tests triats pels administradors: imprescindibles per a l'època d'exàmens."
- **Type filter** (`role="group"`, `aria-label="Filtra per tipus de test"`): toggle buttons `TOTS` / `OFICIAL` / `PERSONALITZAT`.
- **Grid:** up to **6** test cards (US-ADM-36 limit).
- **Play button label:** `INICIA SESSIÓ PER JUGAR` for visitors (it should open the "account required" prompt, FE-AUT-04), `JUGA ►` when logged in.
- **No matches:** the "GAME OVER" empty state with "Cap test destacat coincideix amb la teva cerca." and a reset button.
- **Footer button:** `VEURE TOT EL CATÀLEG ►`.

### 4.5 Subjects "TRIA UN MÓN" — FE-COM-01

- **Subtitle:** "Cada assignatura és un món; cada examen oficial, una pantalla."
- **Tiles:** one per active subject, labelled `M-1 … M-n · ENTRA ►`.
- **Footer button:** `TOTES LES ASSIGNATURES ►`.

### 4.6 Global leaderboard + scoring rules — FE-COM-02, FE-COM-07, FE-COM-10

**Left panel** (`.px-box`):
- Heading `RÀNQUING GLOBAL` (yellow) with a `TOP 5` tag.
- Table columns: `POS.` / `JUGADOR` / `MILLOR ASSIGNATURA` / `PUNTS`.
- Ranks use Catalan ordinals: 1R, 2N, 3R, 4T, 5È.
- Buttons: `RÀNQUING COMPLET ►` (highlight) and `PER ASSIGNATURA` (secondary).

**Right panel "COM ES PUNTUA"** (`.px-dim`) is an ordered list:
1. Només compten els **tests oficials**. Els personalitzats són per practicar.
2. De cada test, només compta el teu **millor resultat**: repeteix tant com vulguis.
3. Puntuació d'assignatura = suma dels teus millors resultats en aquella assignatura.
4. Puntuació global = suma de totes les teves puntuacions d'assignatura.
5. Empats: guanya qui ha necessitat menys intents i, després, menys temps.

The panel ends with the link `LLEGEIX LES REGLES COMPLETES ►`.

### 4.7 How to play + badges — FE-EST-01/03/27/28

**Four numbered steps** (the number is in the accent colour):

| # | Title | Text |
|---|---|---|
| 1 | TRIA UN MÓN | Escull una assignatura i un examen oficial d'altres anys. |
| 2 | JUGA I ENVIA | Respon, confirma l'enviament i obtén la nota a l'instant. |
| 3 | REVISA ELS ERRORS | Consulta les respostes correctes, els errors i tot el teu historial. |
| 4 | PUJA DE NIVELL | Escala posicions als rànquings i desbloqueja insígnies. |

**Badge strip "INSÍGNIES DESBLOQUEJABLES":**
- Text: "S'obtenen automàticament amb els tests oficials. Mostra-les al teu perfil públic o mantén-les amagades."
- Examples: `PRIMERA SUPERADA`, `PERFECTE 100%`, `??? BLOQUEJADA`.
- Link: `TOTES LES INSÍGNIES ►`.

### 4.8 Create-test banner "EDITOR DE NIVELLS" — FE-EST-07

- A full accent-coloured `.px-box`.
- Heading: `CREA EL TEU PROPI TEST`.
- Text: "Escriu les teves preguntes i decideix si el test és privat o públic. Els tests personalitzats són per practicar i no afecten els rànquings."
- Button: `REGISTRA'T PER CREAR ►` for visitors, `+ NOU TEST` when logged in.

### 4.9 Footer — FE-COM-09

- Tagline: "FBI · UNIVERSITAT DE LLEIDA / GAME OVER NOMÉS ÉS UN CONTINUE".
- Footer nav (`aria-label="Peu de pàgina"`): `INFORMACIÓ`, `REGLES DEL RÀNQUING`, `INFORMA D'UN PROBLEMA`, `PRIVADESA`.

---

## 5. Role variants (summary)

| Element | Visitor | Student | Admin |
|---|---|---|---|
| Header actions | Log in + Register | History + profile | History + profile + Admin panel |
| Hero secondary CTA | 1P START · REGISTRA'T | + CREA UN TEST | + CREA UN TEST |
| Admin notice | – | – | ▲ MODE ADMIN … |
| Card play button | INICIA SESSIÓ PER JUGAR | JUGA ► | JUGA ► |
| Create-test banner | REGISTRA'T PER CREAR ► | + NOU TEST | + NOU TEST |

The role is derived from `useAuth()` / `/identity` authorities (FE-BASE-03); never trust it client-side for data access (FE-BASE-04).

---

## 6. Placeholder data in the mock (do not ship)

The mock uses hard-coded data only to illustrate layout. Real data comes from the backend.

**Featured tests:**

| Title | Subject | Type | Year | Meta |
|---|---|---|---|---|
| EXAMEN FINAL | Arquitectura del Software | Oficial | 2024 | 30 preguntes |
| EXAMEN DE JUNY | Bases de Dades | Oficial | 2023 | 25 preguntes |
| EXAMEN PARCIAL | Xarxes de Computadors | Oficial | 2025 | 20 preguntes |
| SPEEDRUN D'ORDENACIÓ | Algorísmica | Personalitzat | 2025 | 15 preguntes, by @pixelmoth |
| EXAMEN FINAL | Sistemes Operatius | Oficial | 2024 | 28 preguntes |
| PRÀCTICA D'ARBRES I GRAFS | Estructures de Dades | Personalitzat | 2025 | 12 preguntes, by @glitchy |

**Subjects (M-1…M-6):** Arquitectura del Software, Bases de Dades, Xarxes de Computadors, Algorísmica, Sistemes Operatius, Estructures de Dades.

**Top 5:**

| Pos. | User | Score |
|---|---|---|
| 1R | ZAP_KAT | 1.245 |
| 2N | PIXELMOTH | 1.180 |
| 3R | GLITCHY | 1.090 |
| 4T | BYTEBANDIT | 985 |
| 5È | NULLPOINTER | 940 |

Numbers use the Catalan thousands separator (`1.245`); format them with `Intl.NumberFormat('ca-ES')`.

---

## 7. Implementation notes (Next.js + Tailwind v4 + shadcn/ui)

**Fonts**
- Load fonts with `next/font/google` (`Press_Start_2P` and `VT323`, `weight: "400"`, `display: "swap"`).
- Expose them as `--font-pixel` and `--font-terminal`.
- Replace Geist in `src/app/layout.tsx`.

**Theme**
- In `src/app/globals.css`, map the tokens of §2.1 onto the shadcn CSS variables:
  - `--background`: `#0b0820`
  - `--foreground`: `#f4f1ff`
  - `--card`: `#16113a`
  - `--primary`: accent
  - `--secondary`: `#2a1f6b`
  - `--muted-foreground`: `#9d95d6`
  - `--ring`: `#ffd23f`
  - `--radius`: `0`
- Apply the `dark` class permanently.

**Reusable CSS and components**
- Put `.px-box`, `.px-dim`, `.px-btn`, the scanlines overlay and the keyframes in `globals.css` (`@layer components`). Include the `prefers-reduced-motion` block.
- Add button variants to `src/components/ui/button.tsx` via `cva` (`primary | secondary | ghost | highlight | info`, sizes `sm` 44 px / `default` 48 px / `lg` 60 px) rather than creating a parallel button.
- Put sprites in `src/components/sprites/*.tsx` as small React SVG components (accepting `size` and `className`). Decorative sprites take `aria-hidden` by default.
- Put shared pieces in `src/components/common/`: `PixelPanel`, `TestCard`, `SubjectTile`, `LeaderboardTable`, `GameOverEmptyState`, `RulesTicker`, `ScanlinesOverlay`.

**Landing page and search**
- Make the landing page a **Server Component** (`src/app/page.tsx`) that fetches featured tests, subjects and the top 5. Only the search bar and the type filter are client components.
- The hero search **navigates** to `/tests?q=…&subject=…` (FE-COM-04). It must not only filter the featured list locally, as the mock does.

**Tests**
- E2E steps should select elements by accessible name (role and label), not by CSS, so the visual theme can change without breaking tests.

---

## 8. Accessibility checklist (from the design + FE-UX-01)

- One `<h1>` per page, with ordered `h2` and `h3` beneath it. Use landmarks: `header`, `nav` (labelled), `main`, `section`, `footer`.
- Every input has a label (visually hidden where needed). The type filter uses `aria-pressed`.
- Focus is always visible: a 4 px dashed yellow outline.
- Targets are at least 44 px high.
- All animations stop under `prefers-reduced-motion`.
- The scanlines overlay must keep `pointer-events: none` so it never blocks clicks.

---

## 9. Gaps and open points vs. the backlog

1. **Contrast of white on accent pink** (`#ffffff` on `#ff3d8b`) is about **3.3:1**. That fails WCAG AA for the small Press Start text on buttons. Options: use `#1a1245` text on pink (about 5:1), or darken the accent. This must be solved before FE-UX-01 can pass.
2. **"MILLOR ASSIGNATURA" column** in the top-5 table: leaderboard entries in Context §2.4.2 do not include a "best subject". Either the backend exposes it, or the column is dropped.
3. **Navigation vs. FE-BASE-03:**
   - The logged-in header in the design lacks **My tests**.
   - The footer lacks **Terms of Use**.
   - Add both, or update FE-BASE-03.
4. **Hero search behaviour:** in the mock it filters the featured list in place. The backlog (FE-COM-04) expects a catalog search. Follow §7.
5. **"Only your best result counts"** (ticker and rules) follows Context §2.4.2. Keep it, but it depends on the open question in FE-EST-49.
6. **Language:** the UI copy is Catalan, while the backlog's example messages are in English. Decide on a single UI language (or i18n) before writing the E2E `.feature` files, because steps assert visible text.
7. **Badge names** in the mock (`PRIMERA SUPERADA`, `PERFECTE 100%`) are examples. Real names come from the backend `BADGE` records (FE-EST-28).
8. **Featured tests** need backend storage (FE-ADM-36, blocked). Until then, FE-COM-02 shows the latest published official tests in the same card grid.
