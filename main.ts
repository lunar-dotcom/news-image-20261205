// The World in One Day — Saturday 5 December 2026 (v3 re-entry)
//
// Entry program for make.fun bounty news-image-20261205. It renders the
// 1024x1024 newspaper front page from scratch: the Python/PIL renderer
// below draws every scene, the world map and all type programmatically
// (no AI image generator, no network, no randomness), so running this
// file twice produces a byte-identical entry.png.
//
// Output goes to $MAKEFUN_OUTPUT_DIR/entry.png when that variable is
// set, otherwise to entry.png beside this file.

import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RENDERER = `#!/usr/bin/env python3
"""Render 'The World in One Day' broadsheet for Saturday 5 December 2026.

Fresh v3 renderer: a clean, less-dense newspaper front page. 29 verified
stories (3 leads, 12 picture scenes, 14 briefs), a numbered world map and
a UTC timeline. Scenes carry no text at all -- captions below each picture
do the labelling, so nothing obscures the artwork.

Everything is drawn programmatically with PIL at 2x and downscaled, which
keeps type crisp and shading smooth. No randomness: identical input always
produces a byte-identical PNG.
"""

import math
import os
import sys

from PIL import Image, ImageDraw, ImageFont

S = 2  # supersampling factor
PAGE = 1024
MARGIN = 28
CONTENT_W = PAGE - 2 * MARGIN

PAPER = (247, 242, 231)
INK = (26, 22, 17)
MUTED = (92, 84, 72)
RED = (172, 32, 26)
RULE = (60, 52, 42)

SERIF_B = "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf"
SERIF = "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"
SANS = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"
SANS_B = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
DEJA_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

_font_cache = {}


def font(path, size):
    key = (path, size)
    if key not in _font_cache:
        _font_cache[key] = ImageFont.truetype(path, int(round(size * S)))
    return _font_cache[key]


class Canvas:
    """Thin wrapper: all coordinates are in final-page pixels."""

    def __init__(self, img):
        self.img = img
        self.d = ImageDraw.Draw(img, "RGBA")

    @staticmethod
    def _box(b):
        return [v * S for v in b]

    @staticmethod
    def _pts(p):
        return [(x * S, y * S) for x, y in p]

    def rect(self, b, fill=None, outline=None, width=1):
        self.d.rectangle(self._box(b), fill=fill, outline=outline,
                         width=max(1, int(round(width * S))))

    def ell(self, b, fill=None, outline=None, width=1):
        self.d.ellipse(self._box(b), fill=fill, outline=outline,
                       width=max(1, int(round(width * S))))

    def line(self, p, fill=INK, width=1, joint=None):
        self.d.line(self._pts(p), fill=fill,
                    width=max(1, int(round(width * S))), joint=joint)

    def poly(self, p, fill=None, outline=None, width=1):
        self.d.polygon(self._pts(p), fill=fill)
        if outline:
            self.d.line(self._pts(p + [p[0]]), fill=outline,
                        width=max(1, int(round(width * S))), joint="curve")

    def arc(self, b, start, end, fill=INK, width=1):
        self.d.arc(self._box(b), start, end, fill=fill,
                   width=max(1, int(round(width * S))))

    def pieslice(self, b, start, end, fill=None):
        self.d.pieslice(self._box(b), start, end, fill=fill)

    def text(self, xy, s, fnt, fill=INK, anchor="la"):
        self.d.text((xy[0] * S, xy[1] * S), s, font=fnt, fill=fill,
                    anchor=anchor)

    def tw(self, s, fnt):
        return self.d.textlength(s, font=fnt) / S

    def vgrad(self, b, top, bottom):
        x0, y0, x1, y1 = [int(round(v * S)) for v in b]
        h = max(1, y1 - y0)
        for i in range(h):
            t = i / max(1, h - 1)
            col = tuple(int(top[k] + (bottom[k] - top[k]) * t)
                        for k in range(3))
            self.d.line([(x0, y0 + i), (x1, y0 + i)], fill=col)

    def wrap(self, s, fnt, max_w):
        words, lines, cur = s.split(), [], ""
        for w in words:
            trial = (cur + " " + w).strip()
            if self.tw(trial, fnt) <= max_w or not cur:
                cur = trial
            else:
                lines.append(cur)
                cur = w
        if cur:
            lines.append(cur)
        return lines


def spaced(c, cx, y, s, fnt, fill, tracking):
    """Draw letter-spaced text centred on cx."""
    widths = [c.tw(ch, fnt) for ch in s]
    total = sum(widths) + tracking * (len(s) - 1)
    x = cx - total / 2
    for ch, w in zip(s, widths):
        if ch != " ":
            c.text((x, y), ch, fnt, fill)
        x += w + tracking
    return total


# ---------------------------------------------------------------- scenes
# Each scene draws into a tile of w x h final pixels. No text inside tiles.

def sc_bitcoin(c, w, h):
    c.vgrad((0, 0, w, h), (16, 24, 48), (38, 52, 92))
    for i in range(26):  # faint stars / grid dots
        x = (i * 53) % w
        y = (i * 29) % (h - 18)
        c.ell((x, y, x + 1.6, y + 1.6), fill=(150, 170, 220, 160))
    # falling chart
    pts = [(14, 16), (58, 26), (96, 20), (140, 44), (182, 58), (218, 72)]
    c.line(pts, fill=(235, 70, 55), width=3.2, joint="curve")
    for x, y in pts:
        c.ell((x - 3.4, y - 3.4, x + 3.4, y + 3.4), fill=(255, 120, 100),
              outline=(120, 20, 15), width=1)
    c.poly([(218, 72), (206, 70), (214, 60)], fill=(235, 70, 55))
    # gold coin
    cx, cy, r = 46, 58, 24
    c.ell((cx - r, cy - r, cx + r, cy + r), fill=(245, 178, 44),
          outline=(160, 105, 18), width=2.4)
    c.ell((cx - r + 5, cy - r + 5, cx + r - 5, cy + r - 5),
          outline=(190, 130, 25), width=1.6)
    c.text((cx, cy - 1), "B", font(DEJA_B, 30), (120, 72, 8), anchor="mm")
    c.line([(cx - 6, cy - 17), (cx - 6, cy + 17)], fill=(120, 72, 8),
           width=2.2)
    c.line([(cx + 3, cy - 17), (cx + 3, cy + 17)], fill=(120, 72, 8),
           width=2.2)
    # cracked padlock, lower right
    lx, ly = 176, 52
    c.arc((lx - 11, ly - 20, lx + 11, ly + 4), 180, 360,
          fill=(200, 208, 224), width=4.5)
    c.rect((lx - 16, ly - 4, lx + 16, ly + 24), fill=(96, 110, 140),
           outline=(40, 48, 72), width=1.6)
    c.ell((lx - 3.6, ly + 3, lx + 3.6, ly + 10.2), fill=(20, 26, 44))
    c.line([(lx, ly + 8), (lx, ly + 16)], fill=(20, 26, 44), width=3)
    c.line([(lx - 14, ly - 2), (lx - 5, ly + 7), (lx - 11, ly + 14),
            (lx - 3, ly + 22)], fill=(235, 90, 70), width=1.8, joint="curve")


def sc_boat(c, w, h):
    c.vgrad((0, 0, w, h), (250, 196, 140), (214, 120, 92))
    c.ell((186, 8, 220, 42), fill=(255, 226, 170))  # low sun
    c.vgrad((0, 46, w, h), (24, 84, 110), (10, 44, 72))
    for row in range(4):  # wave crests
        y = 54 + row * 9
        pts = [(x, y + 2.6 * math.sin((x + row * 17) / 13.0))
               for x in range(0, int(w) + 8, 8)]
        c.line(pts, fill=(140, 200, 220, 190), width=1.7)
    # tilted hull
    c.poly([(58, 52), (168, 40), (150, 66), (84, 72)], fill=(92, 48, 30),
           outline=(52, 26, 16), width=1.6)
    c.line([(64, 55), (160, 44)], fill=(150, 96, 58), width=3)
    c.line([(112, 46), (104, 10)], fill=(60, 36, 22), width=3)  # mast
    c.poly([(104, 12), (104, 42), (82, 44)], fill=(244, 238, 222),
           outline=(170, 158, 132), width=1.2)
    c.poly([(106, 14), (132, 40), (107, 42)], fill=(232, 222, 198),
           outline=(170, 158, 132), width=1.2)
    for i in range(6):  # figures in the water / on deck
        x = 78 + i * 15
        y = 44 - i * 1.6
        c.ell((x - 3, y - 8, x + 3, y - 2), fill=(40, 30, 26))
        c.line([(x, y - 2), (x, y + 5)], fill=(40, 30, 26), width=3)
    for i in range(5):  # spray
        x = 66 + i * 24
        c.arc((x, 62, x + 20, 76), 200, 340, fill=(220, 240, 248), width=2)


def sc_havana(c, w, h):
    c.vgrad((0, 0, w, h), (150, 205, 238), (226, 242, 248))
    c.ell((14, 8, 44, 38), fill=(255, 236, 170))
    # capitol dome + wings
    c.rect((30, 62, 203, h), fill=(238, 230, 214))
    for x in range(40, 200, 14):
        c.rect((x, 66, x + 5, h), fill=(214, 202, 178))
    c.rect((86, 46, 147, 64), fill=(240, 234, 220),
           outline=(180, 168, 144), width=1.2)
    c.pieslice((92, 12, 141, 62), 180, 360, fill=(96, 150, 140))
    c.rect((113, 6, 120, 16), fill=(96, 150, 140))
    c.ell((113, 2, 120, 9), fill=(70, 120, 110))
    # plane
    px, py = 178, 20
    c.poly([(px - 22, py + 4), (px + 16, py), (px + 24, py + 4),
            (px + 14, py + 7), (px - 14, py + 8)], fill=(70, 78, 92))
    c.poly([(px - 4, py + 2), (px + 4, py - 9), (px + 10, py + 1)],
           fill=(52, 60, 76))
    c.poly([(px - 20, py + 3), (px - 27, py - 6), (px - 15, py + 1)],
           fill=(52, 60, 76))
    # falling leaflets
    for i in range(16):
        x = 118 + (i * 37) % 104
        y = 26 + (i * 23) % 48
        c.poly([(x, y), (x + 8, y + 2), (x + 6, y + 9), (x - 2, y + 7)],
               fill=(255, 255, 252), outline=(176, 186, 196), width=0.8)


def _cheetah(c, x, y, s, flip=1):
    body = (232, 178, 92)
    dark = (70, 48, 24)
    c.ell((x - 16 * s, y - 12 * s, x + 16 * s, y + 2 * s), fill=body, outline=dark, width=1.1 * s)
    hx = x + 17 * s * flip
    c.ell((hx - 6 * s, y - 19 * s, hx + 6 * s, y - 7 * s), fill=body, outline=dark, width=1.1 * s)
    c.ell((hx - 5 * s, y - 20 * s, hx - 1 * s, y - 16 * s), fill=dark)
    c.ell((hx + 1 * s, y - 20 * s, hx + 5 * s, y - 16 * s), fill=dark)
    for lx in (-11, -5, 7, 12):
        c.line([(x + lx * s, y), (x + lx * s, y + 13 * s)], fill=body,
               width=3.4 * s)
    c.line([(x - 15 * s * flip, y - 9 * s), (x - 26 * s * flip, y - 16 * s),
            (x - 30 * s * flip, y - 8 * s)], fill=body, width=3 * s,
           joint="curve")
    for i in range(9):  # spots
        sx = x - 12 * s + (i * 7 % 24) * s
        sy = y - 10 * s + (i * 5 % 9) * s
        c.ell((sx - 1.5 * s, sy - 1.5 * s, sx + 1.5 * s, sy + 1.5 * s),
              fill=dark)


def sc_cheetah(c, w, h):
    c.vgrad((0, 0, w, h), (252, 214, 150), (246, 186, 110))
    c.ell((12, 6, 50, 44), fill=(255, 240, 190))
    c.rect((0, 62, w, h), fill=(214, 168, 92))
    for i in range(30):  # grass tufts
        x = (i * 41) % w
        c.line([(x, h), (x + 3, h - 8 - (i % 4) * 2)], fill=(150, 118, 58),
               width=1.6)
    # acacia
    c.line([(196, 64), (192, 34)], fill=(96, 64, 36), width=5)
    c.line([(193, 42), (168, 28)], fill=(96, 64, 36), width=3.4)
    c.line([(193, 40), (216, 26)], fill=(96, 64, 36), width=3.4)
    c.ell((150, 12, 234, 34), fill=(104, 142, 66))
    c.ell((162, 6, 222, 26), fill=(124, 160, 78))
    _cheetah(c, 56, 50, 1.4)
    for i, x in enumerate((116, 146, 174)):
        _cheetah(c, x, 64, 0.66)
    _cheetah(c, 92, 68, 0.58, flip=-1)


def sc_tsmc(c, w, h):
    c.vgrad((0, 0, w, h), (168, 216, 242), (240, 244, 232))
    c.ell((192, 6, 226, 40), fill=(255, 224, 130))
    c.poly([(0, 66), (60, 48), (120, 62), (180, 50), (w, 64), (w, h),
            (0, h)], fill=(226, 186, 138))
    # fab building
    c.rect((52, 34, 172, 74), fill=(240, 244, 248),
           outline=(150, 164, 180), width=1.6)
    c.rect((52, 34, 172, 44), fill=(52, 110, 180))
    for r in range(2):
        for i in range(7):
            x = 60 + i * 16
            y = 50 + r * 12
            c.rect((x, y, x + 10, y + 8), fill=(150, 196, 228))
    c.rect((178, 48, 196, 74), fill=(220, 228, 236),
           outline=(150, 164, 180), width=1.4)  # stack
    # chip badge
    cx, cy = 34, 40
    for i in range(-2, 3):
        c.line([(cx + i * 7, cy - 20), (cx + i * 7, cy - 14)],
               fill=(90, 100, 116), width=2.4)
        c.line([(cx + i * 7, cy + 14), (cx + i * 7, cy + 20)],
               fill=(90, 100, 116), width=2.4)
        c.line([(cx - 20, cy + i * 7), (cx - 14, cy + i * 7)],
               fill=(90, 100, 116), width=2.4)
        c.line([(cx + 14, cy + i * 7), (cx + 20, cy + i * 7)],
               fill=(90, 100, 116), width=2.4)
    c.rect((cx - 15, cy - 15, cx + 15, cy + 15), fill=(36, 52, 84),
           outline=(16, 24, 44), width=1.6)
    c.rect((cx - 7, cy - 7, cx + 7, cy + 7), fill=(110, 190, 240))
    # cactus
    c.line([(216, 82), (216, 56)], fill=(62, 140, 84), width=7)
    c.line([(216, 66), (204, 66), (204, 56)], fill=(62, 140, 84), width=5,
           joint="curve")
    c.line([(216, 60), (227, 60), (227, 50)], fill=(62, 140, 84), width=5,
           joint="curve")


def sc_f1(c, w, h):
    c.vgrad((0, 0, w, h), (52, 44, 96), (214, 110, 84))
    c.ell((196, 26, 224, 54), fill=(255, 196, 130))
    for x in (26, 206):  # floodlight pylons
        c.line([(x, 52), (x, 12)], fill=(40, 38, 58), width=3)
        for i in range(3):
            c.ell((x - 8 + i * 7, 6, x - 2 + i * 7, 12),
                  fill=(255, 246, 200))
    c.rect((0, 62, w, h), fill=(44, 42, 56))  # track
    c.line([(0, 66), (w, 66)], fill=(240, 240, 240), width=2)
    for i in range(8):
        x = i * 32
        c.rect((x, 80, x + 16, 84), fill=(220, 60, 50) if i % 2 else
               (245, 245, 245))
    # car
    y = 58
    c.poly([(36, y + 2), (84, y - 2), (100, y - 12), (132, y - 12),
            (146, y - 3), (198, y + 1), (214, y + 7), (42, y + 9)],
           fill=(206, 32, 36), outline=(110, 14, 18), width=1.4)
    c.poly([(104, y - 11), (128, y - 11), (136, y - 3), (100, y - 3)],
           fill=(30, 30, 44))  # cockpit
    c.line([(88, y - 4), (150, y - 1)], fill=(255, 200, 170), width=2)
    c.rect((30, y - 18, 44, y - 13), fill=(160, 22, 28))  # rear wing
    c.line([(36, y - 13), (40, y)], fill=(120, 16, 20), width=3.4)
    c.poly([(196, y + 2), (216, y + 8), (196, y + 9)], fill=(160, 22, 28))
    for wx in (66, 168):
        c.ell((wx - 13, y - 2, wx + 13, y + 24), fill=(18, 18, 24))
        c.ell((wx - 6, y + 5, wx + 6, y + 17), fill=(150, 154, 166))
    c.line([(14, y - 8), (30, y - 8)], fill=(255, 220, 190, 200), width=2.4)
    c.line([(8, y + 2), (28, y + 2)], fill=(255, 220, 190, 160), width=2.4)


def _player(c, x, y, shirt, shorts):
    c.ell((x - 4, y - 26, x + 4, y - 18), fill=(232, 184, 148))
    c.poly([(x - 7, y - 18), (x + 7, y - 18), (x + 6, y - 4),
            (x - 6, y - 4)], fill=shirt)
    c.rect((x - 6, y - 4, x + 6, y + 3), fill=shorts)
    c.line([(x - 4, y + 3), (x - 7, y + 14)], fill=(232, 184, 148), width=3.6)
    c.line([(x + 4, y + 3), (x + 8, y + 12)], fill=(232, 184, 148), width=3.6)
    c.line([(x - 7, y - 16), (x - 13, y - 6)], fill=shirt, width=3.6)
    c.line([(x + 7, y - 16), (x + 13, y - 8)], fill=shirt, width=3.6)


def sc_football(c, w, h):
    c.rect((0, 0, w, 26), fill=(38, 44, 72))  # stand
    for i in range(90):
        x = (i * 37) % w
        y = 3 + (i * 13) % 20
        col = [(240, 220, 190), (90, 130, 220), (220, 80, 70),
               (240, 240, 240)][i % 4]
        c.ell((x, y, x + 3.4, y + 3.4), fill=col)
    for i in range(6):  # pitch stripes
        c.rect((i * w / 6, 26, (i + 1) * w / 6, h),
               fill=(62, 150, 72) if i % 2 else (74, 166, 82))
    c.line([(w / 2, 26), (w / 2, h)], fill=(245, 250, 245), width=2)
    c.ell((w / 2 - 24, 40, w / 2 + 24, 80), outline=(245, 250, 245),
          width=2)
    _player(c, 62, 64, (30, 80, 200), (245, 245, 245))   # Chelsea blue
    _player(c, 96, 72, (30, 80, 200), (245, 245, 245))
    _player(c, 140, 64, (206, 32, 40), (206, 32, 40))    # Liverpool red
    _player(c, 174, 72, (206, 32, 40), (206, 32, 40))
    c.ell((110, 72, 124, 86), fill=(250, 250, 250),
          outline=(60, 60, 60), width=1.2)
    c.poly([(117, 76), (121, 79), (119.6, 83), (114.4, 83), (113, 79)],
           fill=(40, 40, 48))


def sc_rocket(c, w, h):
    c.vgrad((0, 0, w, h), (10, 16, 44), (34, 52, 96))
    for i in range(42):
        x = (i * 61) % w
        y = (i * 23) % 62
        r = 1.1 + (i % 3) * 0.5
        c.ell((x, y, x + r * 2, y + r * 2), fill=(240, 244, 255))
    c.ell((196, 8, 222, 34), fill=(238, 240, 230))  # moon
    c.ell((190, 5, 214, 29), fill=(22, 34, 70))
    # smoke billows
    for i, (x, y, r) in enumerate([(88, 78, 17), (112, 82, 20),
                                   (138, 78, 16), (100, 70, 13),
                                   (126, 70, 13)]):
        c.ell((x - r, y - r * 0.62, x + r, y + r * 0.62),
              fill=(206, 214, 228) if i % 2 else (178, 190, 210))
    # flame
    c.poly([(108, 58), (124, 58), (116, 86)], fill=(255, 150, 44))
    c.poly([(111, 58), (121, 58), (116, 76)], fill=(255, 220, 130))
    # rocket body
    c.poly([(106, 58), (106, 26), (116, 8), (126, 26), (126, 58)],
           fill=(242, 244, 248), outline=(150, 158, 176), width=1.4)
    c.rect((106, 44, 126, 50), fill=(206, 44, 44))
    c.ell((111, 28, 121, 38), fill=(70, 130, 190),
          outline=(40, 70, 110), width=1.4)
    c.poly([(106, 58), (96, 66), (106, 44)], fill=(206, 44, 44))
    c.poly([(126, 58), (136, 66), (126, 44)], fill=(206, 44, 44))
    c.rect((0, h - 4, w, h), fill=(16, 22, 40))


def sc_gaza(c, w, h):
    c.vgrad((0, 0, w, h), (96, 108, 124), (150, 160, 170))
    for i in range(46):  # rain
        x = (i * 47) % w
        y = (i * 19) % 52
        c.line([(x, y), (x - 4, y + 11)], fill=(220, 232, 244, 200),
               width=1.5)
    rows = [(42, 34, 26), (60, 44, 32), (76, 56, 38)]
    for base_y, tw_, th in rows:
        x = 6
        k = 0
        while x < w - 8:
            shade = [(232, 226, 210), (214, 206, 190), (198, 202, 206)][k % 3]
            c.poly([(x, base_y), (x + tw_ / 2, base_y - th * 0.62),
                    (x + tw_, base_y)], fill=shade,
                   outline=(120, 118, 112), width=1)
            c.poly([(x + tw_ / 2 - 4, base_y), (x + tw_ / 2,
                    base_y - th * 0.34), (x + tw_ / 2 + 4, base_y)],
                   fill=(88, 84, 80))
            x += tw_ + 4
            k += 1
    c.vgrad((0, 74, w, h), (88, 116, 134), (58, 86, 108))  # flood water
    for i in range(12):
        x = (i * 53) % (w - 26)
        y = 78 + (i * 7) % 8
        c.arc((x, y, x + 24, y + 7), 200, 340, fill=(200, 222, 236),
              width=1.6)


def sc_india(c, w, h):
    c.vgrad((0, 0, w, h), (250, 240, 216), (244, 222, 186))
    # bank pediment + columns, right
    c.poly([(140, 22), (226, 22), (183, 6)], fill=(214, 196, 164),
           outline=(150, 132, 102), width=1.4)
    c.rect((144, 24, 222, 30), fill=(224, 208, 178))
    for i in range(5):
        x = 150 + i * 16
        c.rect((x, 32, x + 7, 68), fill=(238, 228, 204),
               outline=(170, 152, 120), width=1)
    c.rect((142, 68, 224, 74), fill=(214, 196, 164))
    # rising bars + arrow, left/centre
    for i, bh in enumerate((16, 26, 38, 52)):
        x = 66 + i * 19
        c.rect((x, 78 - bh, x + 13, 78),
               fill=(196, 60, 44) if i == 3 else (222, 130, 84))
    c.line([(60, 66), (92, 50), (116, 40), (140, 20)],
           fill=(172, 32, 26), width=3.4, joint="curve")
    c.poly([(140, 20), (128, 20), (136, 31)], fill=(172, 32, 26))
    # rupee coin
    cx, cy, r = 32, 56, 23
    c.ell((cx - r, cy - r, cx + r, cy + r), fill=(245, 178, 44),
          outline=(160, 105, 18), width=2.4)
    c.ell((cx - r + 5, cy - r + 5, cx + r - 5, cy + r - 5),
          outline=(190, 130, 25), width=1.6)
    c.text((cx, cy), "₹", font(DEJA_B, 27), (120, 72, 8), anchor="mm")


def _chess_piece(c, x, y, s, fill, edge):
    c.poly([(x - 11 * s, y), (x + 11 * s, y), (x + 8 * s, y - 6 * s),
            (x - 8 * s, y - 6 * s)], fill=fill, outline=edge, width=1.2)
    c.poly([(x - 6 * s, y - 6 * s), (x + 6 * s, y - 6 * s),
            (x + 4 * s, y - 22 * s), (x - 4 * s, y - 22 * s)],
           fill=fill, outline=edge, width=1.2)
    c.ell((x - 7 * s, y - 32 * s, x + 7 * s, y - 19 * s), fill=fill,
          outline=edge, width=1.2)
    for dx in (-6, 0, 6):
        c.line([(x + dx * s, y - 29 * s), (x + dx * s, y - 38 * s)],
               fill=fill, width=3 * s)
        c.ell((x + dx * s - 2.4 * s, y - 42 * s, x + dx * s + 2.4 * s,
               y - 37 * s), fill=fill, outline=edge, width=1)


def sc_chess(c, w, h):
    c.vgrad((0, 0, w, h), (58, 44, 66), (36, 28, 48))
    sq = 21
    ox, oy = (w - sq * 8) / 2, 14
    for r in range(4):
        for col in range(8):
            fill = (238, 222, 196) if (r + col) % 2 == 0 else (140, 96, 64)
            c.rect((ox + col * sq, oy + r * sq * 0.86,
                    ox + (col + 1) * sq, oy + (r + 1) * sq * 0.86),
                   fill=fill)
    c.rect((ox - 3, oy - 3, ox + sq * 8 + 3, oy + 4 * sq * 0.86 + 3),
           outline=(210, 180, 130), width=2)
    _chess_piece(c, 62, 78, 1.18, (246, 242, 234), (90, 80, 70))
    _chess_piece(c, 172, 78, 1.18, (34, 30, 36), (200, 190, 170))
    c.ell((108, 60, 126, 78), fill=(246, 242, 234),
          outline=(90, 80, 70), width=1.2)  # pawn head pair
    c.poly([(110, 86), (124, 86), (121, 74), (113, 74)], fill=(246, 242, 234),
           outline=(90, 80, 70), width=1.2)


def sc_trophy(c, w, h):
    c.vgrad((0, 0, w, h), (26, 64, 52), (16, 44, 38))
    for i in range(70):  # crowd lights
        x = (i * 43) % w
        y = 3 + (i * 11) % 18
        col = [(250, 214, 90), (70, 190, 110), (230, 70, 60),
               (245, 245, 245)][i % 4]
        c.ell((x, y, x + 3.2, y + 3.2), fill=col)
    c.rect((0, 76, w, h), fill=(46, 140, 76))
    c.line([(0, 76), (w, 76)], fill=(240, 248, 240), width=2)
    # flags: Jamaica (green/gold/black) left, Canada (red/white) right
    c.line([(30, 78), (30, 30)], fill=(220, 220, 220), width=3)
    c.poly([(30, 30), (74, 30), (52, 42)], fill=(250, 200, 40))
    c.poly([(30, 30), (52, 42), (30, 54)], fill=(24, 24, 24))
    c.poly([(74, 30), (74, 54), (52, 42)], fill=(24, 24, 24))
    c.poly([(30, 54), (74, 54), (52, 42)], fill=(28, 140, 70))
    c.line([(203, 78), (203, 30)], fill=(220, 220, 220), width=3)
    c.rect((159, 30, 203, 54), fill=(250, 250, 250))
    c.rect((159, 30, 169, 54), fill=(214, 40, 44))
    c.rect((193, 30, 203, 54), fill=(214, 40, 44))
    cx = 181
    c.poly([(cx, 34), (cx + 3, 40), (cx + 8, 40), (cx + 4, 44),
            (cx + 6, 50), (cx, 46), (cx - 6, 50), (cx - 4, 44),
            (cx - 8, 40), (cx - 3, 40)], fill=(214, 40, 44))
    # trophy
    tx = w / 2
    c.poly([(tx - 24, 26), (tx + 24, 26), (tx + 17, 54), (tx - 17, 54)],
           fill=(250, 196, 56), outline=(170, 120, 20), width=1.8)
    c.arc((tx - 38, 28, tx - 14, 52), 90, 270, fill=(250, 196, 56), width=4.5)
    c.arc((tx + 14, 28, tx + 38, 52), 270, 90, fill=(250, 196, 56), width=4.5)
    c.rect((tx - 5, 54, tx + 5, 66), fill=(232, 170, 40))
    c.rect((tx - 17, 66, tx + 17, 74), fill=(120, 84, 30))
    c.ell((tx - 9, 32, tx + 9, 50), fill=(255, 226, 130))
    c.ell((86, 70, 100, 84), fill=(250, 250, 250),
          outline=(60, 60, 60), width=1.2)
    c.poly([(93, 74), (96.4, 76.4), (95.2, 80), (90.8, 80), (89.6, 76.4)],
           fill=(40, 40, 48))


SCENES = [
    (sc_bitcoin, "Bitcoin breaks below $50,000"),
    (sc_boat, "Tunisia boat sinking kills 23"),
    (sc_havana, "Leaflet plane stuns Havana"),
    (sc_cheetah, "Cheetah cubs born at Kuno"),
    (sc_tsmc, "TSMC adds $100bn in Arizona"),
    (sc_f1, "F1 qualifying for season finale"),
    (sc_football, "Chelsea host Liverpool today"),
    (sc_rocket, "SpaceX spy-satellite launch"),
    (sc_gaza, "Storm floods Gaza tent camps"),
    (sc_india, "India raises rates to 6%"),
    (sc_chess, "Chess: Sindarov leads 5.5–3.5"),
    (sc_trophy, "Jamaica v Canada final"),
]

LEADS = [
    ("BALOCHISTAN", "Militants seize hostages at giant copper mine",
     "Foreigners among those held at Barrick's Reko Diq project; a "
     "rescue operation is under way."),
    ("TEXAS", "Firing squad awaits Fort Hood killer",
     "Nidal Hasan, who killed 13 in 2009, faces the first US military "
     "execution in 65 years."),
    ("KYIV", "Ballistic missiles rain on Kyiv overnight",
     "Two killed and 12 wounded, including two 16-year-olds, in a new "
     "evening barrage."),
]

BRIEFS = [
    ("Bolton jailed", "ex-Trump adviser gets six months over secrets"),
    ("Houthi missile downed", "Saudi coalition intercepts Riyadh attack"),
    ("Madagascar warrant", "ex-president wanted over terror financing"),
    ("AI hackers hit CIA, FBI", "China-linked breach, NYT reports"),
    ("Fujian tunnel fire kills 26", "truck blaze traps vehicles in Ningde"),
    ("Jakarta urges calm", "after Kendari and Papua incidents"),
    ("Mercosur rift", "Lula warns Brazil may trade alone"),
    ("US F-16 down at Hormuz", "pilot rescued by drone boat"),
    ("Bologna 1–0 Roma", "first Serie A defeat for Roma"),
    ("Gambia votes today", "Barrow seeks third term, marble ballots"),
    ("Sarov blast kills five", "gunpowder detonation at nuclear centre"),
    ("NZ recount confirms Labour", "Wairarapa seat held by Labour"),
    ("Waltz named press secretary", "UN envoy starts 1 January"),
    ("UFC in Riyadh", "Adesanya faces late stand-in Kopylov"),
]

TIMELINE = [
    ("Early", "Reko Diq hostages confirmed"),
    ("04:38", "NZ recount confirms Labour seat"),
    ("08:00", "Gambia polls open, marble ballots"),
    ("10:30", "F1 final practice, Abu Dhabi"),
    ("12:30", "Chelsea host Liverpool"),
    ("14:00", "F1 qualifying sets last grid"),
    ("19:00", "Fort Hood execution scheduled"),
    ("19:48", "SpaceX NROL-132 launch window"),
    ("23:30", "Jamaica v Canada, Houston final"),
]

# Simplified continent outlines as (lon, lat) polygons.
LAND = [
    # North America
    [(-168, 66), (-140, 70), (-125, 71), (-110, 68), (-95, 69), (-85, 66),
     (-80, 62), (-78, 58), (-65, 50), (-55, 47), (-65, 44), (-70, 42),
     (-74, 39), (-76, 35), (-80, 32), (-81, 26), (-84, 30), (-89, 30),
     (-94, 29), (-97, 26), (-97, 22), (-94, 18), (-90, 21), (-87, 21),
     (-88, 16), (-83, 9), (-79, 9), (-83, 15), (-92, 15), (-97, 16),
     (-102, 18), (-105, 20), (-110, 24), (-114, 29), (-117, 33),
     (-122, 37), (-124, 46), (-130, 54), (-145, 60), (-160, 58)],
    # South America
    [(-79, 9), (-72, 12), (-64, 10), (-55, 6), (-50, 0), (-44, -3),
     (-35, -8), (-39, -13), (-40, -21), (-48, -26), (-52, -33),
     (-58, -39), (-65, -41), (-65, -45), (-67, -50), (-68, -55),
     (-71, -54), (-73, -46), (-73, -37), (-71, -30), (-70, -20),
     (-75, -15), (-77, -12), (-80, -5), (-80, 1), (-77, 4)],
    # Africa
    [(-6, 35), (0, 36), (10, 37), (11, 34), (20, 32), (30, 31), (32, 31),
     (35, 28), (38, 22), (40, 15), (43, 12), (48, 11), (51, 12),
     (48, 5), (41, -2), (40, -10), (36, -20), (33, -26), (28, -33),
     (20, -35), (17, -32), (15, -27), (13, -18), (12, -10), (9, -1),
     (9, 4), (4, 6), (-2, 5), (-8, 5), (-13, 8), (-17, 15), (-16, 21),
     (-15, 27), (-10, 31)],
    # Europe
    [(-9, 37), (-9, 43), (-2, 44), (0, 46), (-2, 50), (2, 51), (5, 53),
     (8, 55), (8, 57), (12, 56), (18, 56), (21, 55), (24, 58), (28, 59),
     (30, 60), (28, 66), (32, 70), (40, 66), (40, 55), (38, 47),
     (32, 46), (28, 41), (23, 36), (22, 38), (19, 40), (16, 38),
     (16, 40), (12, 44), (8, 44), (3, 43), (0, 39), (-2, 37)],
    # Asia (Siberia to the Pacific and down to Indochina)
    [(32, 70), (45, 68), (60, 69), (75, 72), (90, 75), (105, 77),
     (120, 73), (140, 72), (160, 70), (178, 66), (170, 60), (158, 52),
     (142, 50), (140, 40), (129, 33), (122, 31), (120, 25), (110, 20),
     (108, 12), (104, 8), (100, 6), (98, 10), (94, 17), (92, 22),
     (89, 26), (80, 30), (72, 30), (66, 29), (61, 25), (57, 26),
     (52, 29), (48, 30), (44, 32), (40, 38), (38, 47), (40, 55),
     (40, 66)],
    # Arabia
    [(34, 31), (36, 36), (42, 32), (48, 30), (50, 26), (55, 24),
     (59, 23), (58, 20), (52, 15), (45, 12), (43, 12), (39, 21),
     (35, 29)],
    # India
    [(68, 24), (72, 30), (80, 30), (89, 26), (92, 22), (88, 22),
     (80, 13), (77, 8), (73, 16), (70, 21)],
    # Britain
    [(-5, 50), (-3, 53), (-5, 55), (-3, 58), (-1, 57), (1, 52), (1, 51)],
    # Japan
    [(130, 31), (133, 34), (137, 35), (140, 36), (141, 40), (142, 44),
     (140, 42), (139, 38), (136, 35), (132, 33)],
    # Indonesia / Papua (rough blobs)
    [(95, 5), (102, -2), (108, -6), (114, -7), (119, -9), (124, -10),
     (119, -5), (112, -2), (104, 1), (97, 5)],
    [(131, -1), (138, -2), (146, -6), (150, -9), (143, -8), (136, -4),
     (132, -3)],
    # Australia
    [(113, -22), (114, -28), (115, -34), (118, -35), (124, -33),
     (130, -32), (135, -35), (138, -36), (140, -38), (145, -38),
     (150, -37), (153, -30), (153, -25), (151, -24), (149, -20),
     (146, -19), (143, -15), (142, -11), (142, -14), (141, -17),
     (140, -18), (136, -15), (136, -12), (132, -11), (130, -13),
     (126, -14), (122, -17), (118, -20), (114, -21)],
    # New Zealand
    [(173, -35), (176, -38), (174, -41), (172, -41), (169, -44),
     (167, -46), (166, -45), (170, -43), (172, -41), (174, -39),
     (175, -37)],
    # Madagascar
    [(44, -16), (47, -15), (50, -16), (49, -20), (47, -24), (45, -25),
     (44, -21), (43, -18)],
]

MARKERS = [  # (label, lon, lat)
    ("Reko Diq", 59, 31), ("Fort Hood", -98, 31), ("Kyiv", 30, 50),
    ("Tunis", 10, 37), ("Havana", -82, 23), ("Kuno", 81, 27),
    ("Arizona", -109, 31), ("Abu Dhabi", 54, 24), ("London", -3, 53),
    ("Vandenberg", -123, 38), ("Gaza", 34, 31), ("Mumbai", 70, 15),
]


def draw_map(c, x, y, w, h):
    c.vgrad((x, y, x + w, y + h), (196, 224, 238), (222, 238, 244))
    c.rect((x, y, x + w, y + h), outline=RULE, width=1.4)

    def proj(lon, lat):
        return (x + (lon + 180) / 360 * w,
                y + (84 - lat) / 140 * h)

    for poly in LAND:
        pts = [proj(lon, lat) for lon, lat in poly]
        c.poly(pts, fill=(236, 220, 186), outline=(168, 148, 112), width=1)
    for i, (label, lon, lat) in enumerate(MARKERS, 1):
        mx, my = proj(lon, lat)
        c.ell((mx - 8, my - 8, mx + 8, my + 8), fill=RED,
              outline=(255, 252, 246), width=1.4)
        c.text((mx, my), str(i), font(SANS_B, 10.5), (255, 252, 246),
               anchor="mm")
    # legend, two rows of six under the map
    f = font(SANS, 11.5)
    fb = font(SANS_B, 11.5)
    for row in range(2):
        lx = x
        ly = y + h + 6 + row * 17
        for col in range(6):
            i = row * 6 + col
            label = MARKERS[i][0]
            c.ell((lx, ly + 1, lx + 13, ly + 14), fill=RED)
            c.text((lx + 6.5, ly + 7.5), str(i + 1), font(SANS_B, 9),
                   (255, 252, 246), anchor="mm")
            c.text((lx + 16, ly), label, f, INK)
            lx += 16 + c.tw(label, f) + 14
    return y + h + 6 + 2 * 17


def section_head(c, y, s):
    c.line([(MARGIN, y), (PAGE - MARGIN, y)], fill=RED, width=2)
    c.text((MARGIN, y + 5), s, font(SANS_B, 16), RED)
    return y + 30


def render(out_path):
    img = Image.new("RGB", (PAGE * S, PAGE * S), PAPER)
    c = Canvas(img)
    cx = PAGE / 2

    # masthead
    c.text((cx, 8), "THE WORLD IN ONE DAY", font(SERIF_B, 52), INK,
           anchor="ma")
    spaced(c, cx, 70, "SATURDAY · 5 DECEMBER 2026", font(SANS_B, 19),
           RED, 5)
    c.text((cx, 98),
           "29 verified stories · six continents — Reko Diq hostages · "
           "Fort Hood firing squad · Kyiv missile barrage",
           font(SANS, 13), MUTED, anchor="ma")
    c.line([(MARGIN, 120), (PAGE - MARGIN, 120)], fill=INK, width=2.6)
    c.line([(MARGIN, 125), (PAGE - MARGIN, 125)], fill=INK, width=0.9)

    # leads
    y = section_head(c, 132, "THE DAY'S LEADING STORIES")
    col_w = (CONTENT_W - 2 * 26) / 3
    for i, (kicker, head, deck) in enumerate(LEADS):
        x = MARGIN + i * (col_w + 26)
        if i:
            c.line([(x - 13, y + 2), (x - 13, y + 92)],
                   fill=(196, 186, 166), width=1.2)
        c.text((x, y), kicker, font(SANS_B, 12), RED)
        hy = y + 17
        for ln in c.wrap(head, font(SERIF_B, 23), col_w):
            c.text((x, hy), ln, font(SERIF_B, 23), INK)
            hy += 26
        for ln in c.wrap(deck, font(SANS, 12.5), col_w):
            c.text((x, hy + 2), ln, font(SANS, 12.5), (58, 52, 44))
            hy += 16

    # pictures
    y = section_head(c, 268, "THE DAY IN PICTURES — 12 SCENES")
    tile_w = (CONTENT_W - 3 * 12) / 4
    tile_h = 86
    cap_f = font(SANS_B, 13)
    for i, (fn, caption) in enumerate(SCENES):
        row, col = divmod(i, 4)
        tx = MARGIN + col * (tile_w + 12)
        ty = y + row * (tile_h + 26)
        tile = Image.new("RGB", (int(tile_w * S), int(tile_h * S)), PAPER)
        tc = Canvas(tile)
        fn(tc, tile_w, tile_h)
        img.paste(tile, (int(tx * S), int(ty * S)))
        c.rect((tx, ty, tx + tile_w, ty + tile_h), outline=RULE, width=1.3)
        assert c.tw(caption, cap_f) <= tile_w + 2, caption
        c.text((tx, ty + tile_h + 5), caption, cap_f, INK)

    # map + timeline
    y = section_head(c, 630, "THE WORLD — AND THE DAY, HOUR BY HOUR (UTC)")
    map_w, map_h = 636, 118
    draw_map(c, MARGIN, y, map_w, map_h)
    tx = MARGIN + map_w + 24
    ty = y - 2
    for when, what in TIMELINE:
        c.text((tx, ty), when, font(SANS_B, 12.5), RED)
        c.text((tx + 52, ty), what, font(SANS, 12.5), INK)
        ty += 17

    # briefs
    y = section_head(c, 816, "AROUND THE WORLD — 14 MORE STORIES")
    col_w = (CONTENT_W - 30) / 2
    for i, (head, tail) in enumerate(BRIEFS):
        col, row = divmod(i, 7)
        x = MARGIN + col * (col_w + 30)
        by = y + row * 19
        c.ell((x, by + 5, x + 6, by + 11), fill=RED)
        c.text((x + 12, by), head, font(SANS_B, 13), INK)
        hw = c.tw(head, font(SANS_B, 13))
        tail_s = " — " + tail
        assert 12 + hw + c.tw(tail_s, font(SANS, 13)) <= col_w + 4, head
        c.text((x + 12 + hw, by), tail_s, font(SANS, 13), (58, 52, 44))

    # footer
    fy = 990
    c.line([(MARGIN, fy - 8), (PAGE - MARGIN, fy - 8)],
           fill=(196, 186, 166), width=1.2)
    c.text((cx, fy - 2),
           "Date check — all 29 stories reported on, or scheduled for, "
           "Saturday 5 December 2026 · Sources in SOURCES.md",
           font(SANS, 12), MUTED, anchor="ma")

    final = img.resize((PAGE, PAGE), Image.LANCZOS)
    final.save(out_path, "PNG", compress_level=6)
    return out_path


if __name__ == "__main__":
    here = (os.path.dirname(os.path.abspath(__file__))
            if '__file__' in globals() else os.getcwd())
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here,
                                                             "entry.png")
    render(out)
    print("wrote", out)
`;

function fail(message: string): never {
  console.error(`news-image-20261205: ${message}`);
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? here;
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.png");

const run = spawnSync("python3", ["-", outPath], {
  input: RENDERER,
  encoding: "utf8",
});
if (run.error) fail(`could not start python3: ${run.error.message}`);
if (run.status !== 0) {
  process.stderr.write(run.stderr ?? "");
  fail(`renderer exited with status ${run.status}`);
}

// Verify the result really is a 1024x1024 PNG within the 1 MiB limit.
const bytes = readFileSync(outPath);
const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
if (bytes.length < 33 || signature.some((b, i) => bytes[i] !== b)) {
  fail("output is not a PNG file");
}
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  fail(`expected 1024x1024, got ${width}x${height}`);
}
const size = statSync(outPath).size;
if (size > 1024 * 1024) fail(`entry.png is ${size} bytes, over 1 MiB`);

console.log(`wrote ${outPath} (${width}x${height}, ${size} bytes)`);
