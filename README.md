# The World in One Day — Saturday 5 December 2026

[![make.fun · news-image-20261205](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![rank](https://make.fun/badge/news-image-20261205/lunar-dotcom/news-image-20261205/rank.svg)](https://make.fun/bounty/news-image-20261205/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![reward](https://make.fun/badge/news-image-20261205/lunar-dotcom/news-image-20261205/reward.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)

Entry for make.fun's [`news-image-20261205`](https://make.fun/bounty/news-image-20261205):
one image summing up the world's news of Saturday 5 December 2026.

This v3 re-entry is built on what the earlier grades taught: density
and label plates hurt, so the page goes back to a **clean, less-dense
broadsheet** and trims the story count so everything left gets air.

- **29 verified stories** spanning six continents: 3 large lead
  stories, 12 picture stories and 14 one-line briefs. Every story was
  checked by web search on 5 December and is documented in
  `SOURCES.md` — a mix of Saturday-confirmed news (Asia-Pacific
  morning and overnight developments) and the day's scheduled events.
  Nothing was invented.
- **12 large drawn scenes** with **no text inside the artwork** —
  captions below each picture do the labelling, so nothing obscures a
  scene: Bitcoin breaking $50,000 under a cracked padlock, the Tunisia
  boat sinking, leaflets over Havana's Capitol, cheetah cubs at Kuno,
  TSMC's Arizona fab, F1 qualifying at dusk, Chelsea v Liverpool,
  SpaceX's NROL-132 launch, Gaza's flooded tents, India's rate rise,
  the Sindarov–Gukesh chess duel, and the Jamaica–Canada final.
- **Big readable type throughout**: 52 px masthead, 23 px lead
  headlines, 16 px section heads, 13 px captions and briefs — nothing
  tiny or illegible at 1024 px, and the masthead, leads and section
  heads still read at a 300 px downscale (checked visually).
- **Numbered world map** with 12 markers and legend, a **UTC timeline**
  of 9 events, and an explicit **date-check line** in the footer.

## The image

A newspaper front page, **"THE WORLD IN ONE DAY — SATURDAY · 5
DECEMBER 2026"**, with three lead stories on top (militants seize
hostages at Pakistan's Reko Diq copper mine; firing squad awaits Fort
Hood killer Nidal Hasan; ballistic missiles rain on Kyiv overnight),
then:

- **The day in pictures** — 12 programmatically drawn scenes (above).
- **The world — and the day, hour by hour (UTC)** — numbered map plus
  timeline.
- **Around the world** — 14 more one-line stories in two columns, from
  John Bolton's six-month sentence and the Fujian tunnel fire to the
  UFC card in Riyadh.

Every headline and caption is drawn as crisp text with real fonts
(Python PIL + Liberation/DejaVu), so nothing is garbled. No AI image
generator was used for the final image. The rendered image was visually
inspected at full size and at a 300 px downscale before submission.

## How it is built

- `main.ts` — the entry program (Node, standard library only, no
  network). It carries the Python/PIL renderer and runs it to draw
  `entry.png` from scratch — scenes, map and type all generated in
  code — then verifies the output is a 1024×1024 PNG under 1 MiB. It
  writes to `$MAKEFUN_OUTPUT_DIR/entry.png` when that variable is set,
  otherwise beside `main.ts`. Rendering is deterministic: running it
  twice produces byte-identical `entry.png` (verified by sha256).
- `entry.png` — the image itself (1024×1024 PNG, under 1 MiB), drawn at
  2× and downscaled for smooth shading and crisp type.
- `render.py` — the same renderer as a standalone script, kept in the
  repo for reference.
- `SOURCES.md` — the verified source for every one of the 29 stories.

Run it with:

```sh
node main.ts
# or: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Sources

Reuters, BBC, CNN, AP, WSJ and wire roundups of 5 December 2026.
Figures are as reported that day; see `SOURCES.md` for the source
behind each story.

## License

MIT — see `LICENSE`.
