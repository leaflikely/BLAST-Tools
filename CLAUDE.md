# NCBLAST Data Tools

Staff tools website for the NorCal Beyblade League (NCBL). Maintained by Leaf.

## Working with Leaf
- Use plain language. Leaf is a computer science novice: avoid jargon, or explain it in (parentheses).
- Discuss before building significant changes. Small fixes can go ahead.
- Never sacrifice stability for new features.
- Change one targeted thing at a time and keep edits surgical (no unnecessary rewrites).
- If a text match fails while editing, show diagnostic output right away.

## Publishing
- Push finished changes straight to `main`. No side branch, pull request or approval step.
  Leaf has given standing permission for this.
- `main` is the live site (GitHub Pages), so push only after the checks below pass.
- Pull the latest `main` before editing. Never force-push.
- To undo a bad change, use `git revert` and push.
- Afterwards, tell Leaf in plain words what changed.
- This repository is PUBLIC. Never commit passwords, API keys, Worker secrets or private player data.

## Layout
- `index.html`: the whole app (one large file, React 18 + Babel in the browser).
- `parts/`: Beyblade part pictures used by the Podium tab.
- `cards/`: the approved player card design (`cards.js`, `cards.css`, lettering, artwork) used by the Cards tab. Do not restyle it, and never add player photos here. `card-art.js` makes blade backgrounds and photo outlines in the browser. New color sets need Leaf's approval.
- `season/season-report.js`: counting and page design for the Season Report tab (the tab itself is in `index.html`). Records, win rates, "Top %" and badges come from the Cards tab's `cd_seasonStats`, so both always agree. Badges are awards, feats and medals (`CD_AWARDS`, `CD_FEATS`, `CD_MEDALS`), plus five play style titles (`CD_STYLES`); Leaf chose the names and cutoffs, so do not change them without asking. Leaf removed the footnotes on page 1 and the text about the number of players compared (page 3 and the Season Highlights page), and highlights that compare results between events: do not add them back. After changing it, raise the `?v=` number where `index.html` loads it.
- `wrapped/`: the NCBLAST Reshoot tab's slides. Leaf renamed it from Wrapped on 2026-12-27: anything people see says NCBLAST Reshoot, while files and code keep the old name. `wrapped-story.js` works out what each slide says (fixed rules, no AI text), `wrapped-cards.js` draws them, `pegasus-blast.webp` is the cover. `wrapped-more-story.js` and `wrapped-more.js` add the eight slides that open up. The tab itself is in `index.html`. It covers a calendar year, not a season. Every slide is animated, and left-spin blades (`LEFT_SPIN`) turn counterclockwise. Losing records are never written out. No tap/click/press instructions on slides (objects should invite touch by their look). A click anywhere on an unopened slide plays its animation first. No click may cut an animation short: while a slide is coming in, a click only speeds it up. The "Bitch" slice on the play style wheel is decoration Leaf asked for; the wheel must never land on it. No slide compares results between events (Leaf: too much variance). After changing a file, raise its `?v=` number where `index.html` loads it, and `WR_CARDS_FILE` / `WR_MORE_FILE` too for the two drawing files.
- `design/player-report/`: spec and reference pages for the Player Report design.

| Tab | Tool id | Prefix |
|---|---|---|
| Player Report | reportgen | `rg_`, `rg-` |
| Tournament Recap | recapper | `tr_`, `tr-` |
| Player Comparison | playerhub | `ph_`, `ph-` |
| Combo Comparison | combostats | `cs_`, `cs-` |
| Timing Analysis | timingstats | `ta_` |
| Database | database | `db_`, `db-` |
| Podium | podium | sealed inside its own function |
| Cards | cards | `cd_`, `cd-` |
| Season Report | season | `sr_`, `sr-` |
| NCBLAST Reshoot | wrapped | `wr_`, `wr-` (the slides use `.wr`) |

Never reuse an ID or function name across tools.

## Data
- The NCBLAST database feeds the tools. Old CSV upload and Google Sheets are gone; do not bring them back.
- The Database tab loads the data and hands it on with `SHARED_CSV_PUBLISH`. Tools listen through
  `window.SHARED_CSV_LISTENERS`. Never add per-tool file upload boxes.
- Joined names (Database tab > Join Names): `window.NCBLAST_NAMES` swaps names only in the copy the tools
  get (also Challonge placements/byes and Timing Analysis). Battle records stay as recorded. The list
  lives behind `/name-links` on the ncblast-db Worker. Names that share an event cannot be joined.
- Server code (Cloudflare Workers) is NOT in this repository and pushing here does not update it.
  If a change needs Worker code, ask Leaf for the current deployed version.

## Code rules
- Find line numbers with `grep -n`; the file is too big to rely on memory.
- React component names MUST start with a capital letter (`RgPage`, not `rg_Page`), or they silently render nothing.
- No duplicate function names (the last one silently wins).
- `rg_computeStats` is a protected pure function (same input, same output). Do not change it casually.
- Text on dark backgrounds is `#fffdf7`; on light cards `#14241f`. Dark containers need `printColorAdjust: 'exact'`.
- `break-after: page` does not work inside flex containers.

## Stat rules
- PPB = (points won - points lost) / battles played. Points: Xtreme 3, Over 2, Burst 2, Spin 1,
  Own Finish 2 or 3. Do not use the raw Points column.
- Own Finish counts as a point win for the opponent.
- A set ends at 4 points. Work out set winners from Winner + FinishType, not P1Score/P2Score.
- Prefer `WinnerCombo` over `P1Combo`/`P2Combo`.
- Combos are usually `Blade Ratchet Bit`. CXE blades (Bullet Griffon, Cutter Shinobi, Rampart Aegis,
  Valor Bison, Glory Valkyrie, Hells Nether) are `Blade Bit` only.
- `~P~` on a P1/P2 name marks pick priority. Strip it when reading; if absent, priority is unknown.
- A Swiss bye counts as a match win in Player Report.

## Challonge
- Count Swiss rounds from distinct rounds among matches with a `group_id`; ignore `swiss_rounds`.

## Checks before every push
1. Compile every `<script>` block in `index.html` with Babel (React preset). `node --check` alone misses JSX errors.
2. Check for duplicate function names in the code you touched.
3. For visible changes, open the page in a browser and look at the affected tab, if possible.
4. Review `git diff` and confirm only the intended lines changed.

A syntax error in one script block can take down several tabs at once.
