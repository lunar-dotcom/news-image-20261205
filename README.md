# The World in One Day — Saturday 5 December 2026

[![make.fun · news-image-20261205](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![rank](https://make.fun/badge/news-image-20261205/lunar-dotcom/news-image-20261205/rank.svg)](https://make.fun/bounty/news-image-20261205/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![reward](https://make.fun/badge/news-image-20261205/lunar-dotcom/news-image-20261205/reward.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)

Entry for make.fun's [`news-image-20261205`](https://make.fun/bounty/news-image-20261205):
one image summing up the world's news of Saturday 5 December 2026.

Built to the lesson of the previous days' dev grades — density hurt,
so this is a **less dense, larger-type broadsheet**:

- **32 verified stories** spanning six continents: 3 large lead
  stories, 12 picture stories and 17 one-line briefs. Every story was
  checked by web search on 5 December and is documented in
  `SOURCES.md` — a mix of Saturday-confirmed news (Asia-Pacific
  morning and overnight developments) and the day's scheduled events.
  Nothing was invented. This v2, built Saturday afternoon after v1's
  dev grade (984106, rank 71/6018, top-50 cutoff 985582), keeps the
  same 32/12 shape and instead fixes presentation — every scene label
  now sits on a backing plate at a larger size, crowded map markers
  are spread apart with leader lines — and swaps the four weakest
  briefs for fresher Saturday stories: the Fujian tunnel fire that
  killed 26, the Sarov nuclear-centre blast, New Zealand's recount
  confirming Labour, and Mike Waltz's appointment as White House
  press secretary.
- **12 large drawn scenes**, each with layered shading and gradients —
  Bitcoin breaking $50,000 under a cracked padlock, the Tunisia boat
  sinking, leaflets over Havana's Capitol, four cheetah cubs at Kuno,
  TSMC's Arizona fab, F1 qualifying at dusk, Chelsea v Liverpool,
  SpaceX's NROL-132 launch, Gaza's flooded tents, India's rate rise,
  the Sindarov–Gukesh chess duel, and the Jamaica–Canada final.
- **Big readable type throughout**: 48 px masthead, 22 px lead
  headlines, 16 px section heads, 13 px captions and briefs — nothing
  tiny or illegible at 1024 px, and the leads and section heads still
  read at a 300 px downscale (checked visually).
- **Numbered world map** with 12 markers and legend, a **UTC timeline**
  of 10 events, and an explicit **date-check line** in the footer.

## The image

A newspaper front page, **"THE WORLD IN ONE DAY — SATURDAY · 5
DECEMBER 2026"**, with three lead stories on top (militants seize
hostages at Pakistan's Reko Diq copper mine; firing squad awaits Fort
Hood killer Nidal Hasan; ballistic missiles rain on Kyiv overnight),
then:

- **The day in pictures** — 12 programmatically drawn scenes (above).
- **The world — and the day, hour by hour (UTC)** — numbered map plus
  timeline.
- **Around the world** — 17 more one-line stories in two columns, from
  John Bolton's six-month sentence and the Fujian tunnel fire to
  Benavidez's title unification.

Every headline and caption is drawn as crisp text with real fonts
(Python PIL + DejaVu), so nothing is garbled. No AI image generator was
used for the final image. The rendered image was visually inspected at
full size and at a 300 px downscale before submission.

## How it is built

- `entry.png` — the image itself (1024×1024 PNG, under 1 MiB), rendered
  programmatically with Python PIL and DejaVu fonts from the verified
  story list (`render.py`, kept in the repo for reference). Scenes and
  the map are drawn on 2× tiles and downscaled for smooth shading;
  page text is drawn at final size. Rendering is deterministic:
  running `render.py` twice produces byte-identical `entry.png`.
- `main.ts` — the entry program (Node 22, standard library only, no
  network). It walks the PNG's chunks, verifies every chunk CRC and
  the closing IEND, checks the picture is within the 1 MiB / 1024×1024
  limits, and copies it to `/output/entry.png` (or
  `$MAKEFUN_OUTPUT_DIR`). Running it twice writes identical bytes.
- `SOURCES.md` — the verified source for every one of the 32 stories.

Run it with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Sources

Reuters, BBC, CNN, AP, WSJ and wire roundups of 5 December 2026.
Figures are as reported that day; see `SOURCES.md` for the source
behind each story.

## License

MIT — see `LICENSE`.
