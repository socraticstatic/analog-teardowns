# Analog teardowns

Things worth understanding, drawn and taken apart piece by piece.

I moved to Dallas in 1994. Reunion Tower was already there, lit up and a little pleased with itself. Thirty-two
years later I took it apart. The clocks, the pens and the police cars from Blade Runner got the same treatment. Where a
source shows a part, it's drawn from the source. Where none does, the page says so.

Each teardown is a set of
self-contained web pages: open one, step through it, turn the drawing, look closer at any piece.

View them: https://socraticstatic.github.io/analog-teardowns/

## In this repository

| Folder | What it is |
|---|---|
| `grandfather-clocks/` | Nine weight-driven longcase clocks, c. 1690 to 1835, drawn at one scale and taken apart in the order a clockmaker takes them down. Also a wheel-cutting engine, a vise and a file, and three plates that set the nine going trains, escapements and striking works side by side. The French movement is rebuilt from its restorer’s sizes and photographs (`grandfather-clocks/models/`) |
| `fountain-pen/` | Thirteen pens at one scale, from the reed to the Pilot Capless: turn each, take it apart, cut it open, work the filler. The ten reservoir pens are solid models with working mechanisms (`fountain-pen/models/`). Editor's note 09 of Pen Paper & Ink, standing alone. |
| `reunion-tower/` | The lights on the ball of Reunion Tower, Dallas: a film and a model to cut open, ride and take apart, built from parts (`reunion-tower/models/`). Not affiliated with Reunion Tower. |
| `spinner/` | The police spinners of Blade Runner (2019, 2049, 2099): a film, three cars to take apart down to the running gear (parts in `spinner/models/`), and a canyon to fly them in. Credits for the models, the references and the music are on the page. A fan study, not affiliated with the films' owners. |

More teardowns will be added as folders beside these.

## English and Spanish

Every page except the pens has a Spanish twin under `es/`. English is the one source: `scripts/build-es.mjs` reads the
English pages and scripts, swaps each line a reader sees for its Spanish in `i18n/es.json`, and writes the rest unchanged.
Never edit a file under `es/`.

After changing words on an English page:

    npm install                              # once
    node scripts/build-es.mjs todo           # the lines with no Spanish yet, numbered
    node scripts/build-es.mjs apply FILE     # rows of number, tab, Spanish; "-" for a line that is not words
    node scripts/build-es.mjs prune          # drop Spanish whose English is gone
    npm run es && npm test

`npm test` fails while the two languages differ. A label of a single word is not always seen as words: compare a page with
its twin, and list what is left under `words` in `i18n/es.json`. The two films keep their English labels.
The pens stay in English here, as they are part of Pen Paper & Ink, which is published in English and Japanese.

## Notes

- Somebody left something small and folded on the roof with the spinners. It answers to its name.
- These are the built pages. The clocks are made for a desktop screen; a phone is shown the clock whole and no steps.
- Where a piece of a clock was not found in a source, the page leaves it out or says it is set out from the
  trade's practice.

## Licences of what the pages carry

The pages bundle three.js (MIT), the teardown kit's runtime (MIT), and the Cormorant Garamond, Caveat and JetBrains
Mono typefaces (SIL Open Font License 1.1). The fountain pen page loads three.js and its typefaces from public CDNs. The Reunion Tower and spinner models load three.js from `vendor/`, and the spinners also use the meshoptimizer decoder (MIT). The licence texts are in `licenses/`.

The dial of the Market Harborough clock and the case, dial and front plate of the London clock wear photographs © The Trustees of the
British Museum, shared under CC BY-NC-SA 4.0. The pictures made from them, in `grandfather-clocks/assets/plate-live.webp`,
`grandfather-clocks/assets/plate-nine.webp`, the share images `grandfather-clocks/assets/card-live.jpg` and
`card-nine.jpg`, `grandfather-clocks/live/harborough/` and
`grandfather-clocks/live/london/`, are under that licence too: no commercial use, credit the museum, share alike. So are the castings in the
corners of those two dials in the ink drawings, which are cut from the same photographs (`grandfather-clocks/models/harborough.bin`,
`harborough-ink.bin`, `london.bin`, `london-ink.bin`).
