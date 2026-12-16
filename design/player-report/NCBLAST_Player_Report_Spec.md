# NCBLAST Player Report — Redesign Spec (v1.4, Dec 2026)

**Changes in v1.4:** combos show the **whole combo**, not just the blade: page 01's standout combo is a big blade with the ratchet and bit stacked beside it; each combo on page 03 is the blade with the ratchet and bit side by side under it. The `ALSO PLAYED` line on page 03 is gone.

**Changes in v1.3:** (1) **green = good result, red = bad result on every page**, not just the finish charts. Gold stays for the player, branding, labels, placements, tier badges, defining style traits and X-side (section 2). (2) A new page, **05 · Counter List**, sits right after Vs the Field. The report is now **9 pages**, and the old pages 05–08 are now 06–09.

**Changes in v1.2:** (1) finish charts use outcome colors, a **green** family for points the player scored and a **red** family for points scored on them (section 2); (2) each Vs the Field strip zooms to its own data range (page 04).

This file is the source of truth for the redesigned NCBLAST player report (the per-player PDF). It **replaces the old 10-page light "Tournament Report" layout completely.** The goal is to make the report look like the NCBL podium graphics and to make it far easier to read on a phone.

**What's in this package**
- `NCBLAST_Player_Report_Spec.md` — this file.
- `reference/01-…html` to `09-…html` — the 9 approved pages, one per file, built with Roscoe's real data from Spinda To Winda 3. (The Counter List reference, `05-counter-list.html`, uses another player's sample data with placeholder names.) Open them in a browser and copy CSS from them when in doubt.
- `reference/full-report.html` — all 9 pages in one file, set up to print to PDF. Use Print → Save as PDF with **background graphics on** and **margins: none**.
- `reference/assets/` — the logo plus three sample blade images. In the tool, use its own part images.

---

## 1. What changed (old → new)

| Old | New |
|---|---|
| Light paper, teal and yellow, fake "NCBL" logo | Dark navy, gold, stadium rings, real logo: the same look as the podium graphics |
| 10 pages | **9 pages** (combo finishes merged into The Deck; archetype list shrunk to a legend; new Counter List page) |
| Page counter wrong (04/07 twice, 08/07, 09/07, 10/07); § numbers repeated | Correct `NN / TOTAL` counter on every page; no § numbers |
| "Space Grotesk" and "IBM Plex Mono" fonts, one of them not loaded | **Barlow Condensed + Inter** only (the same as the podium) |
| Random chart colors (purple, green, red…) | Fixed palette (section 2) used everywhere |
| Long raw tables (peers, slots, finishes) | Charts: dot strips, a slot grid, donuts, left/right bars |
| Match recap from the **opponent's** side | Match recap from the **player's** side (records and PPB flipped; see page 8) |
| Archetype header overlapped itself | Fixed |

---

## 2. Design system

### Page
- **816×1056 px** (US Letter at 96 dpi), `position:relative; overflow:hidden`. Every element is absolutely positioned.
- Print settings: `@page { size: 8.5in 11in; margin: 0 }`, one page per `break-after: page`, and `print-color-adjust: exact` so the dark background prints.
- Wait for the fonts to load before printing (`await document.fonts.ready`).

### Fonts
```html
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;0,800;1,600&family=Inter:wght@500;600;700&display=swap" rel="stylesheet">
```
- **Label:** BC 700, `line-height:1.1`, letter-spacing 1–4px, nowrap, uppercase. Gold (`#F2C14E`) for section labels, muted (`#A9B1D6`) for captions.
- **Big:** BC 800, `line-height:0.9`, `letter-spacing:-0.5px`, nowrap. Used for numbers, names and titles.
- **Body:** Inter 500, `line-height:1.45`, muted. Used only for sentences and explanations.
- **Minimum sizes:** body text 10px; labels 9px only for tiny axis notes. (Phone readers zoom in, so the key numbers are large.)

### Colors
| Token | Value | Use |
|---|---|---|
| BG | `#0E1122` | Page background |
| Text | `#FFFFFF` | Main text, positive values |
| Muted | `#A9B1D6` | Captions, axes |
| Gold | `#F2C14E` / `242,193,78` | League accent, the player ("YOU"), section labels, placements, tier badges, defining style traits, X-side |
| Green | `#4CC38A` / `76,195,138` | **Good results:** wins, points scored, above-average, "you win" matchups |
| Light green | `#A3E6C4` | Second-tier good ("ABOVE AVG" / "STRONG" tags) |
| Silver | `#C9D3E3` | Other players' dots; non-defining bars; "ABOVE AVG" tag |
| Bronze | `#E08A4C` | Burst finish |
| Blue | `#5B6699` | Spin finish; B-side |
| Rose | `#E0707A` / `224,112,122` | Losses, negative values, points allowed |
| Own red | `#B24B5A` | Own finish |

**Finish colors = outcome colors.** In the player report, a finish is colored by whether it was **good or bad for the player**. Each finish type keeps the same shade position in both families, so the legends line up:

| Finish | Scored BY the player (green family = good) | Scored ON the player (red family = bad) |
|---|---|---|
| XTREME | `#4CC38A` | `#E0707A` |
| OVER | `#A3E6C4` | `#F2AEB3` |
| BURST | `#2E9466` | `#B44E59` |
| SPIN | `#1F6B4A` | `#7C3540` |
| OWN FINISH | `#154733` | `#52232B` |

Points per finish: Xtreme 3, Burst 2, Over 2, Spin 1, Own 2.
(The event stat slides keep their neutral one-color-per-type palette, since they aren't about one player's outcome.)

**Good vs bad results (all pages).** Green means a good result for the player, rose means a bad one. That covers win tiles and win bands (green band = `rgba(76,195,138,0.08)` fill + `inset 0 0 0 1px rgba(76,195,138,0.22)`, the same as the gold band but green), scored-points bars, slot cells over 50%, field-gap bars, pressure values above the field, ELITE tags and the top-cut record. Gold is **not** used for good results anymore.

**Positive/negative numbers:** positive in white with a `+`; negative in rose with a real minus `−`; zero shows as `0.00`.

### Shared pieces
- **Band** (the grouping box): `background: rgba(242,193,78,0.08); box-shadow: inset 0 0 0 1px rgba(242,193,78,0.22); border-radius: 16px;`
  - **Strong band** (hero items): 0.16 / 0.45
  - **Loss band** (rose): `rgba(224,112,122,0.08)` / `0.22`
- **Background:** `radial-gradient(circle at 92% 6%, rgba(242,193,78,0.16) 0%, rgba(242,193,78,0) 38%), #0E1122`, plus small rings in the top-right corner. Rings center (800, 40), scale 0.55, opacity 0.7: circles r ≈ 138/187/242 and one solid arc. Page 1 uses larger rings behind the placement: center (660, 250), scale 0.62.
- **Header** (every page):
  - Left at (48, 36): logo 68×68, then a column of `NORCAL BEYBLADE LEAGUE` (label, 12px, white, letter-spacing 3) and `PLAYER REPORT · {NAME}` (big, 22px)
  - Right at (right 48, top 44), right-aligned: `NN / TT` (big, 22px, gold) and the section name (label, 11px, muted)
- **Title block** (pages 2–9) at (48, 136), width 720: kicker (label, 13px, gold, letter-spacing 4) above the title (big, 48px)
- **Footer** (every page) at bottom 26, left/right 48: `{EVENT} · {DATE}` on the left and `NCBLAST.PAGES.DEV` on the right (label, 11px, muted, letter-spacing 2)
- **Content area:** x 48–768 (720px wide), y 222 to about 1000

---

## 3. The 9 pages

Positions are left/top in px. See the reference pages for the full CSS.

### 01 · PLAYER CARD (no title block)
- **Name block** at (48, 150): `PLAYER REPORT` (label, 13px, gold), the name (big, **120px**), `EVENT · REGION · DATE` (label, 13px, white), then the format line (label, 12px, muted)
- **Placement** at (right 48, top 140): big **170px** with `text-shadow: 0 0 50px rgba(A,0.45)`, then `FINAL PLACEMENT` (label, 12px, muted)
  - Color A: 1st gold, 2nd silver `#C9D3E3`, 3rd bronze `#E08A4C`; anything else white with no glow
  - Text: `1ST`, `2ND`, `3RD`, `5TH` and so on
- **Stats band** at (48, 380), `padding: 22px 24px`, a 4-column grid with `gap: 16px`. Each tile: label (11px, gold) → big 52px value → caption (11px, muted).
  - RECORD `6–1` / `MATCHES · 20 SETS`
  - WIN % / `N BATTLES`
  - PPB / `NET PTS ÷ BATTLES`
  - SET WIN % / `W–L IN SETS`
- **The run** at (48, 560): a header row with `THE RUN` on the left and `SWISS 4–1 · TOP CUT 2–0` on the right, then a 7-column grid of match tiles with `gap: 8px`
  - Each tile is a band (rose band for losses), 124px tall, `padding: 12px 10px`. Contents: round (`SWISS 1`, `TOP CUT 1`) → score (big 34px, green for a win, rose for a loss; win tiles use the green band) → opponent (BC 700, 14px, uppercase, with an ellipsis if too long) → `WIN`/`LOSS`.
  - **More than 7 matches:** shrink the grid to fit (minimum tile width about 80px) or wrap to a second row.
- **Standout combo** at (48, 746): a strong band, `padding: 20px 26px`, flex row with `gap: 24px`
  - Combo picture: blade 160×160 (140 when the page is crowded) with the ratchet and bit stacked to its right, about 46% of the blade's size each, 6px apart. A combo with no ratchet shows only the bit there.
  - Column: `STANDOUT COMBO` → name (big 32px) → WIN % / PPB / BATTLES (big 44px, each with a caption) → `TIER S · +21.7% WIN RATE VS 14 OTHERS ON THE SAME COMBO` (11px, muted)

### 02 · OVERVIEW — kicker `EVENT TOTALS`
- **Six key tiles** at (48, 226): a 3-column grid with `gap: 12px`. Each tile is a band 112px tall: label → big 44px → caption.
  - BATTLE WIN %
  - PPB
  - POINTS PER WIN (caption `FIELD AVG x.xx`)
  - SET WIN %
  - B-SIDE SET WIN %
  - X-SIDE SET WIN %
- **How points were won and lost** at (48, 478): a header row, then 2 bands side by side
  - Left band: `SCORED BY YOU` (green title `#4CC38A`, green-family colors). Right band: `SCORED ON YOU` (rose title, red-family colors). Each shows `N FINISHES` on its header row.
  - **Donut:** 132px, stroke 24. Segments are sized by **points** (count × value), with a 3px gap between them. The center shows the total points (big 38px) over `POINTS`.
  - **Legend rows:** swatch · finish name · `count × value = points` · % of points
- **Combos used** at (48, 730): a header row, then one 34px row per combo.
  - Columns: `#` (gold for #1) · name · battles bar (gold, width = battles ÷ max battles × 100px, plus the number) · WIN % · PPB
  - The table lists **every** combo the player used, sorted by battles.

### 03 · THE DECK — kicker `PER-COMBO PERFORMANCE`
- One **band per main combo** (the top 3 by battles), stacked from y 222 with `gap: 12px`, `padding: 16px 20px`.
- **Top row:** `01` (gold) · name (big 24px) · tier badge (28×28, gold background, dark letter) · `N BATTLES`
- **Body row:**
  1. Combo picture: blade 96×96 with the ratchet and bit side by side under it (46×46 each, 4px apart). A combo with no ratchet shows only the bit.
  2. Stats column, 270px wide:
     - WIN % and PPB (big 40px)
     - **Vs field bar:** a track `rgba(255,255,255,0.10)`, fill = win % (green when at or above the field, rose when below), a white 2px line at the field win %, header `VS FIELD · N OTHERS` with the gap `+21.7%` (gold, or rose if negative), and caption `WHITE LINE = FIELD x%`
     - **PPB by stadium side:** two mini bars (B blue, X gold) drawn from a center line, scale ±1.00, each with its value
  3. Finishes column: `SCORED` (green label `#4CC38A`, green-family colors) and `ALLOWED` (rose label, red-family colors). Each has a stacked bar 12px tall with segments sized by points, a header `N FINISHES · N PTS`, and a legend line (`SPIN 21 · OWN 1…`; the allowed legend uses an `OPP` prefix).
- **Notes** at (48, 966):
  - Tier legend: `S +10%+ · A +3–10% · B ±3% · C −3–10% · D −10%+`

### 04 · VS THE FIELD — kicker `SAME COMBO · WHOLE FIELD`
- One **band per main combo** (only combos with 3 or more battles), from y 222, `gap: 14px`, `padding: 18px 24px`.
- **Header row:** name (big 22px) on the left, `#R OF N BY WIN %` (gold) on the right
- **Dot strip:** 672px wide by 150px tall, **zoomed to this combo's own range** so the dots use the full width
  - Range: `lo = max(0, floor((min − 5) / 10) × 10)`, `hi = min(100, ceil((max + 5) / 10) × 10)`, where min and max cover every dot **and** the field average. Example: Wizard Rod 30–100%, Shark Scale 30–80%, Aero Pegasus 0–60%.
  - x = (win% − lo) ÷ (hi − lo) × 672
  - Axis line at y 78; faint vertical grid lines and tick labels every 10% (labels at y 134)
  - Field average: a white dashed vertical line with the label `FIELD x%`
  - Each other player: a silver dot `rgba(201,211,227,0.65)`
  - Other players' dot radius = 6 + battles ÷ max battles × 6. Dots within 20px of each other move to alternating rows above and below (±22px)
  - **The player:** a 28px gold dot with a glow and the label `YOU x%` (13px) above it
- **Footer line:** `TOP 3:` followed by the three best win rates
- **Note** at (48, 968): `EACH DOT IS ONE PLAYER ON THE EXACT SAME COMBO (3+ BATTLES) · BIGGER DOT = MORE BATTLES · EACH SCALE ZOOMS TO ITS COMBO`

### 05 · COUNTER LIST — kicker `OPPONENT COMBOS · YOUR RECORD VS EACH`
Every opponent combo the player faced, from the player's side, worst matchup first.
- **Data, per opponent combo:** battles, the player's W–L, points scored and allowed, who played it, and the player's own combos used against it.
  - **PPB** = (points scored − points allowed) ÷ battles.
  - **Verdict:** PPB ≤ −0.50 → BEATS YOU; PPB ≥ +0.50 → YOU WIN; otherwise CLOSE.
  - **Small sample (†):** 2 battles or fewer.
  - **Your combo vs it:** the player's combo with the most meetings against it, shown only when that's 2+ meetings: short blade name + record.
  - **Sort:** PPB lowest first, then more battles first.
- **Intro line** at (48, 214), body 13px.
- **Biggest problem box** at (48, 246), strong rose band, `padding: 18px 22px`: `YOUR BIGGEST PROBLEM` (rose label) → the worst BEATS-YOU combo (big 30px; 24px for long names, may wrap to 2 lines) with `PLAYED BY … · N BATTLES` → record (big 56px, rose) and `−x.xx PPB` → a divider → `IT BEAT YOUR` / the player's combo it beat most / `N OF ITS M WINS`.
  - If nothing beats the player, show a green band instead: `NO COMBO BEAT YOU` / `EVERY MATCHUP WAS CLOSE OR A WIN` / the toughest matchup.
- **Table** at (48, 412): a header row, then up to three group bands, each with a tag and `N COMBOS`: BEATS YOU (rose band), CLOSE (muted band), YOU WIN (green band). Skip empty groups.
  - Columns: opponent combo (BC 15px, ellipsis) · played by (Inter 11px, muted) · battles (with gold † if small) · record · PPB bar · PPB (signed) · your combo vs it (record always visible; the name truncates).
  - **PPB bar:** a white center line, 60px each way, scale ±3.00; green to the right if positive, rose to the left if negative.
  - Rows are 25px tall with thin dividers.
- **Key** at (48, 958): `KEY · † SMALL SAMPLE · 2 BATTLES OR FEWER · [green bar] YOU OUTSCORED IT · [red bar] IT OUTSCORED YOU`, then a 9px line defining PPB, the bar scale, and when "Your combo vs it" shows.
- **Too many rows:** up to 14 rows at full size; 15–17 rows in compact mode (21px rows, 14px text); 18+ rows → the first 14 on this page and the rest on `COUNTER LIST · CONTINUED` pages (21 rows each, table starting at top 222, no problem box). Groups that carry over are marked `· CONTINUED`. The `NN / TT` counter counts every page.
- **No combos at all:** skip the page.

### 06 · BATTLE DYNAMICS — kicker `SLOT · SIDE · POINTS`
- **Results by slot** band at (48, 222)
  - Grid columns: name (120px) · slots 1–3 · a 10px spacer · slots 4–6. Group headers `INITIAL SHUFFLE` and `POST-SHUFFLE`.
  - **Cell:** 58px tall, radius 10. It shows win % (big 20px) over `W–L · ±PPB` (10px).
  - **Cell color:** win ≥ 50% → green `rgba(76,195,138, 0.10 + (win−50)/50 × 0.45)`; win < 50% → the same formula in rose. Legend: `GREEN = WINNING · RED = LOSING`
  - Slots with no battles show a dim cell with `—`
- **Two bands side by side** at (48, 520), 210px tall, columns 300px and the rest:
  - **Stadium side:** B-SIDE and X-SIDE each get a bar of win rate (0–100%; B blue, X gold), the % at 26px, and `N BATTLES · ±PPB`
    - These are two **separate** win rates (not a split), so they don't add up to 100.
  - **Points by combo:** a center line with allowed points as rose bars to the left and scored points as green bars to the right, scaled to the largest value (110px). Each row ends with the net (big 16px). The header shows `NET ±N`, and the column labels show `ALLOWED N` and `SCORED N`.
- **PPB by combo and side** band at (48, 742)
  - For each combo: a B bar (blue) and an X bar (gold) drawn from a center breakeven line, scale **±1.50** over 230px each way
  - Each bar shows its value and `N BTL`. The axis is labeled −1.5 · −0.75 · 0 · +0.75 · +1.5.

### 07 · STYLE PROFILE — kicker `STYLE FINGERPRINT`
- **Archetype** strong band at (48, 222): a left column 250px wide with `ARCHETYPE`, the name (big 40px) and the tagline (11px muted), then the description (Inter 13px, white)
- **Axis band** at (48, 346)
  - Left column, 360px: `AXIS SCORES` with `PERCENTILE · LINE = FIELD AVG`, then 5 rows. Each row: the name (with ★ and gold if it's a defining axis), the value (big 20px), a bar (gold for defining axes, silver otherwise) with a white line at 50, and a one-line definition (Inter 10px).
  - Right: the radar chart, 260×250
    - Axis order: Efficiency, Aggression, Deck, Adaptability, Clutch
    - Grid rings at 25/50/75/100
    - The field average (50) drawn as a white dashed shape
    - The player drawn as a gold fill (`rgba(242,193,78,0.25)`) with a 2.5px gold outline
- **Field map band** at (48, 708)
  - Map: 220×220. x = aggression (0–100), y = efficiency (0–100, up is better).
  - Quadrant labels: GRINDER (top-left), APEX (top-right, lightly tinted gold), SURVIVOR, AGGRESSOR. Dashed midlines.
  - Other players: 8px silver dots. The player: an 18px gold dot with a glow and the label `YOU`.
  - Beside the map: `ALL ARCHETYPES` as a 2-column grid of chips, with the player's archetype filled gold, and a one-line explanation of the axes

### 08 · PRESSURE — kicker `SET · MOMENTUM · RESILIENCE`
- **Intro line** at (48, 222): Inter 13px muted
- **Three bands** from (48, 270), each 220px tall with `gap: 14px`, `padding: 22px 24px`, flex row with `gap: 22px`:
  1. A 210px column: kind (`FRONT-RUNNER` / `CLOSER` / `COMEBACK`), the metric name (big 24px), and a rating tag
     - Tag colors: ELITE green · ABOVE AVG light green `#A3E6C4` · NEAR AVG muted · BELOW AVG rose, all with dark text
  2. A 150px column: the value (big **84px**), green if above the field average, otherwise white
  3. The rest: a 16px meter (green fill if above average, otherwise silver) with a white field-average line, the fraction (`10 / 13 SETS WON`) and `FIELD AVG x%`, then a one-sentence plain explanation

### 09 · MATCH RECAP — kicker `EVERY MATCH`
- **Swiss cards** from (48, 212) in a 2-column grid with `gap: 10px`, each **182px tall**. **Top cut** cards follow after a divider: gold lines on both sides of the label `TOP CUT`.
- **Card** (rose band for a loss), `padding: 12px 16px`, column with `gap: 5px`:
  1. A `WIN`/`LOSS` tag (green or rose; win cards use the green band), the round, and the set score (big 22px) on the right
  2. `VS {OPPONENT}` (big 22px)
  3. `N BATTLES · NET ±N · ±PPB PPB`
  4. Header row: `THEIR COMBO` · `YOU` · `PPB`
  5. One 20px row per opponent combo
- **Player's side (important):**
  - In the old data, W-L and PPB were from the opponent combo's side. **Flip them:** show W-L as `{player wins}–{player losses}` vs that combo, and PPB as `−(opponent PPB)`.
  - Example: the old `2-3, 0.00` becomes `3–2, 0.00`; the old `0-4, −2.25` becomes `4–0, +2.25`.
- **Summary card:** if the Swiss grid has an empty slot (an odd number of matches), fill it with a strong band containing:
  - `SUMMARY`
  - `SWISS W–L` (big 30px)
  - `TOP CUT W–L` (big 30px, green)
  - `N BATTLES · NET ±N · ±PPB PPB`
  - A one-line note that "You" and "PPB" are from the player's side
- **Overflow:** with more than 8 cards (Swiss + cut + summary), continue on a second recap page and add 1 to the total in the page counter.

---

## 4. Edge-case rules
- **Fewer than 3 main combos:** the Deck and Vs-the-field pages show only the bands they have; the remaining space stays empty. Don't stretch the bands.
- **Combo with no blade image:** keep the image space empty (don't draw a placeholder box).
- **Combo without a ratchet, or a CX combo:** use the full combo name as given. The pictures are only of blades, so the podium CX rules don't apply here.
- **No peers on a combo:** leave that combo off page 4. If no combo has peers, skip page 4 and renumber.
- **Counter List overflow:** see page 05 (standard → compact → continued pages).
- **Long names:** player names over about 360px at 120px font shrink to fit. Opponent names truncate with an ellipsis. Combo names in rows truncate with an ellipsis.
- **Missing values:** show `—` in muted.

---

## 5. Acceptance checklist
- [ ] 816×1056 pages; dark background prints; correct `NN / TT` counter
- [ ] Barlow Condensed + Inter only; fonts loaded before printing
- [ ] Finish colors: green family for scored, red family for allowed; positive white `+`, negative rose `−`
- [ ] Vs the Field strips zoom to each combo's range
- [ ] Green means good results and rose means bad results on every page; gold means the player and branding; silver means other players
- [ ] Counter List follows Vs the Field, groups worst first, and handles overflow (compact, then continued pages)
- [ ] The match recap is flipped to the player's side
- [ ] Placement colored by place (gold, silver or bronze for top 3; white otherwise)
- [ ] Each page matches its reference HTML when compared side by side
