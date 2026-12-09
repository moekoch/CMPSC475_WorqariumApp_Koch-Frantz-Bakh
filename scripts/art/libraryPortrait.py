"""The Kelp Library room for the mobile app (assets/images/backgrounds/libraryPortrait.jpg).

Flat vector, same mint / lavender / cream palette as the other rooms. The picture is 900 x 1800 and the
Library screen crops it top and bottom to fit the phone, then lays the focus timer over the top of the
room. So the picture is planned around that layout:

  y    0 -  700   calm: the top of the big window and the hanging lamps (the timer sits here)
  y  600 - 1180   the library itself: two tall bookcases, a ladder and a window seat
  y 1180 - 1560   the reading floor: a table, an armchair and a rug (fish swim here)
  y 1560 - 1800   plain floor (only seen on tall phones)

Run:  python scripts/art/libraryPortrait.py            -> writes scripts/art/out/libraryPortrait.svg
Then render the SVG at 900 x 1800 (any browser) and save it as the JPG above.
"""
import os
import random

W, H = 900, 1800
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
INK = '#2f6b68'
BOOKS = ['#cdbdf0', '#b9a6ec', '#a9dfd0', '#7fcabf', '#f3e6bf', '#f2b9cf', '#ffd2b0', '#e6f5f0', '#9fd0e6']
FLOOR_Y = 1180

DEFS = '''
<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2f7f1"/><stop offset="1" stop-color="#c3eae1"/></linearGradient>
<linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b4efe6"/><stop offset=".45" stop-color="#7fd3cf"/><stop offset="1" stop-color="#3f9aa6"/></linearGradient>
<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d3ece3"/><stop offset=".55" stop-color="#e2f0e4"/><stop offset="1" stop-color="#f1f0dc"/></linearGradient>
<linearGradient id="case" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f4fcf9"/><stop offset="1" stop-color="#d4efe8"/></linearGradient>
<linearGradient id="caseIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb0ae"/><stop offset="1" stop-color="#3f8f93"/></linearGradient>
<linearGradient id="mint" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eefaf6"/><stop offset="1" stop-color="#a9d8cd"/></linearGradient>
<linearGradient id="lav" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ece4ff"/><stop offset="1" stop-color="#b9a6ec"/></linearGradient>
<linearGradient id="cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d8"/><stop offset="1" stop-color="#f0d99a"/></linearGradient>
<linearGradient id="leafA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8dc6c"/><stop offset="1" stop-color="#4fae64"/></linearGradient>
<linearGradient id="leafB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cc08a"/><stop offset="1" stop-color="#23806a"/></linearGradient>
<linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6ecc9"/><stop offset="1" stop-color="#dcc591"/></linearGradient>
<radialGradient id="halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3c4" stop-opacity=".9"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient>
<radialGradient id="globe" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#fff3c9"/><stop offset="1" stop-color="#f3dc98"/></radialGradient>
<clipPath id="win"><path d="M96,1180 L96,520 A354,394 0 0 1 804,520 L804,1180 Z"/></clipPath>
'''


def shadow(cx, cy, rx, ry, o=.12):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#12403f" opacity="{o}"/>'


def blade(x, base, h, lean, w=16, fill='url(#leafA)', o=1):
    tx, ty = x + lean, base - h
    return (f'<path d="M{x - w / 2},{base} C{x - w / 2 + lean * .3},{base - h * .5} {tx - w * .3},{ty + h * .2} {tx},{ty} '
            f'C{tx + w * .1},{ty + h * .25} {x + w / 2 + lean * .3},{base - h * .45} {x + w / 2},{base} Z" fill="{fill}" opacity="{o}"/>')


def fish(x, y, s=1, flip=False, o=.35):
    t = f'translate({x},{y}) scale({-s if flip else s},{s})'
    return (f'<g transform="{t}" fill="#2f7f8a" opacity="{o}"><path d="M0,0 C10,-12 34,-12 46,0 C34,12 10,12 0,0 Z"/>'
            f'<path d="M0,0 L-14,-10 L-14,10 Z"/></g>')


def window():
    shafts = ''.join(f'<polygon points="{a},100 {a + w},100 {a + w - 190},1180 {a - 190},1180" fill="#ffffff" opacity="{o}"/>'
                     for a, w, o in [(330, 90, .2), (560, 60, .14), (760, 110, .16)])
    kelp = ''.join(f'<path d="M{x},1070 C{x - 40},{1070 - h * .3} {x + 44},{1070 - h * .6} {x + lean},{1070 - h}" fill="none" stroke="#2f8f8f" stroke-width="{w}" stroke-linecap="round" opacity=".5"/>'
                   for x, h, lean, w in [(330, 250, -18, 20), (366, 330, 14, 24), (404, 200, 24, 16), (512, 300, -22, 22), (552, 230, 12, 16), (584, 340, -8, 24)])
    school = (fish(240, 330, 1.1) + fish(330, 380, .8) + fish(600, 250, 1.3, True, .3) + fish(690, 420, .9, True)
              + fish(420, 760, 1.0, False, .4) + fish(500, 850, .7, True, .4) + fish(380, 900, .6, False, .3))
    bubbles = ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="#ffffff" stroke-width="3" opacity=".6"/>'
                      for x, y, r in [(470, 700, 9), (486, 660, 5), (540, 930, 7), (352, 610, 6), (640, 560, 8), (250, 500, 5)])
    hills = ('<path d="M96,1010 C200,960 300,1000 420,985 C540,970 660,1010 804,970 L804,1180 L96,1180 Z" fill="#2f8f95" opacity=".45"/>')
    return f'''
<path d="M70,1180 L70,520 A380,420 0 0 1 830,520 L830,1180 Z" fill="#effcf8"/>
<path d="M96,1180 L96,520 A354,394 0 0 1 804,520 L804,1180 Z" fill="url(#water)"/>
<g clip-path="url(#win)">{shafts}{hills}{kelp}{school}{bubbles}</g>
<rect x="443" y="128" width="14" height="1052" fill="#effcf8"/>
<path d="M130,470 A322,350 0 0 1 400,176" fill="none" stroke="#ffffff" stroke-width="8" opacity=".6" stroke-linecap="round"/>'''


def lamps():
    out = ''
    for x, y in [(170, 236), (450, 96), (730, 236)]:
        out += (f'<line x1="{x}" y1="0" x2="{x}" y2="{y - 30}" stroke="#6fb1ab" stroke-width="3"/>'
                f'<circle cx="{x}" cy="{y}" r="74" fill="url(#halo)"/>'
                f'<circle cx="{x}" cy="{y}" r="32" fill="url(#globe)" stroke="#f1e2ad" stroke-width="2"/>')
    return out


def shelf_books(rnd, x0, x1, base, h):
    """One shelf of books standing on y = base, at most h tall."""
    out, x = '', x0 + 8
    while x < x1 - 12:
        roll = rnd.random()
        if roll < .07 and x < x1 - 80:                       # a little pile lying flat
            for i in range(rnd.randint(2, 3)):
                w = rnd.randint(54, 66)
                out += f'<rect x="{x + rnd.randint(0, 6)}" y="{base - 16 * (i + 1)}" width="{w}" height="15" rx="3" fill="{rnd.choice(BOOKS)}"/>'
            x += 74
        elif roll < .11 and x < x1 - 60:                    # a small plant in a pot
            cx = x + 24
            out += ''.join(blade(cx + dx, base - 26, hh, lean, 10, f) for dx, hh, lean, f in
                           [(-6, 40, -12, 'url(#leafB)'), (0, 54, 2, 'url(#leafA)'), (6, 38, 14, 'url(#leafB)')])
            out += f'<path d="M{cx - 18},{base - 28} L{cx + 18},{base - 28} L{cx + 13},{base} L{cx - 13},{base} Z" fill="url(#mint)"/>'
            x += 54
        else:                                               # a standing book (now and then leaning)
            w, bh, c = min(rnd.randint(15, 27), x1 - 6 - x), int(h * rnd.uniform(.62, .95)), rnd.choice(BOOKS)
            lean = f' transform="rotate(-11 {x} {base})"' if roll > .93 else ''
            out += (f'<g{lean}><rect x="{x}" y="{base - bh}" width="{w}" height="{bh}" rx="3" fill="{c}"/>'
                    f'<rect x="{x + 3}" y="{base - bh + 12}" width="{w - 6}" height="5" rx="2" fill="#ffffff" opacity=".65"/>'
                    f'<rect x="{x}" y="{base - bh}" width="4" height="{bh}" rx="2" fill="#12403f" opacity=".08"/></g>')
            x += w + (14 if lean else 3)
    return out


def bookcase(rnd, x, top=600, w=262):
    inner_x0, inner_x1 = x + 20, x + w - 20
    rows, board = 4, 14
    row_h = (FLOOR_Y - 24 - (top + 40)) / rows
    out = shadow(x + w / 2, FLOOR_Y + 6, w * .56, 16)
    out += f'<path d="M{x},{FLOOR_Y} L{x},{top + 46} Q{x},{top} {x + 46},{top} L{x + w - 46},{top} Q{x + w},{top} {x + w},{top + 46} L{x + w},{FLOOR_Y} Z" fill="url(#case)"/>'
    out += f'<rect x="{inner_x0}" y="{top + 30}" width="{inner_x1 - inner_x0}" height="{FLOOR_Y - 30 - (top + 30)}" rx="14" fill="url(#caseIn)"/>'
    for r in range(rows):
        base = top + 40 + row_h * (r + 1) - board
        out += shelf_books(rnd, inner_x0, inner_x1, base, row_h - board - 12)
        out += f'<rect x="{inner_x0 - 6}" y="{base}" width="{inner_x1 - inner_x0 + 12}" height="{board}" rx="5" fill="#f4fcf9"/>'
        out += f'<rect x="{inner_x0}" y="{base + board}" width="{inner_x1 - inner_x0}" height="8" fill="#12403f" opacity=".12"/>'
    out += f'<rect x="{x - 8}" y="{FLOOR_Y - 26}" width="{w + 16}" height="26" rx="8" fill="#f4fcf9"/>'
    return out


def trailing_plant(x, y):
    vines = ''.join(f'<path d="M{x + dx},{y} C{x + dx + bend},{y + drop * .5} {x + dx - bend},{y + drop * .8} {x + dx + bend * .4},{y + drop}" fill="none" stroke="#4fae64" stroke-width="5" stroke-linecap="round"/>'
                    + ''.join(f'<ellipse cx="{x + dx + (bend * .5 if i % 2 else -bend * .5)}" cy="{y + drop * (i + 1) / 5}" rx="10" ry="6" fill="{"#7cc46a" if i % 2 else "#4fae64"}"/>' for i in range(4))
                    for dx, bend, drop in [(-22, -14, 92), (0, 12, 128), (22, 16, 78)])
    leaves = ''.join(blade(x + dx, y - 6, hh, lean, 16, f) for dx, hh, lean, f in
                     [(-16, 54, -22, 'url(#leafB)'), (0, 72, 0, 'url(#leafA)'), (16, 50, 22, 'url(#leafB)')])
    pot = f'<path d="M{x - 34},{y - 34} L{x + 34},{y - 34} L{x + 26},{y + 2} L{x - 26},{y + 2} Z" fill="url(#mint)" stroke="{INK}" stroke-opacity=".25" stroke-width="2"/>'
    return leaves.replace(f'{y - 6}', f'{y - 34}') + vines + pot


def ladder(x, top=640):
    """Rolling ladder leaning on the left bookcase."""
    x0, x1, lean = x, x + 62, 34
    rails = ''.join(f'<line x1="{a}" y1="{FLOOR_Y + 4}" x2="{a + lean}" y2="{top}" stroke="url(#wood)" stroke-width="12" stroke-linecap="round"/>'
                    f'<line x1="{a}" y1="{FLOOR_Y + 4}" x2="{a + lean}" y2="{top}" stroke="#b79a5e" stroke-width="12" stroke-linecap="round" opacity=".18"/>' for a in (x0, x1))
    rungs = ''
    for i in range(1, 8):
        t = i / 8
        y = FLOOR_Y + 4 - (FLOOR_Y + 4 - top) * t
        rungs += f'<line x1="{x0 + lean * t}" y1="{y}" x2="{x1 + lean * t}" y2="{y}" stroke="#ead9a8" stroke-width="9" stroke-linecap="round"/>'
    wheels = ''.join(f'<circle cx="{a}" cy="{FLOOR_Y + 8}" r="9" fill="#7fb5ae"/>' for a in (x0, x1))
    return shadow(x + 40, FLOOR_Y + 12, 60, 9, .1) + rungs + rails + wheels


def window_seat():
    x0, x1, top = 310, 590, 1062
    books = ''.join(f'<rect x="{508 + dx}" y="{top - 30 - 15 * i}" width="{60 - dx}" height="14" rx="3" fill="{c}"/>'
                    for i, (c, dx) in enumerate([('#b9a6ec', 0), ('#f3e6bf', 4), ('#7fcabf', 2)]))
    return f'''
<rect x="{x0}" y="{top}" width="{x1 - x0}" height="{FLOOR_Y - top}" rx="12" fill="url(#case)"/>
<rect x="{x0 + 18}" y="{top + 40}" width="112" height="{FLOOR_Y - top - 54}" rx="8" fill="#12403f" opacity=".07"/>
<rect x="{x0 + 150}" y="{top + 40}" width="112" height="{FLOOR_Y - top - 54}" rx="8" fill="#12403f" opacity=".07"/>
<rect x="{x0 - 6}" y="{top - 30}" width="{x1 - x0 + 12}" height="44" rx="20" fill="url(#lav)"/>
<path d="M{x0 + 12},{top - 30} C{x0 + 6},{top - 96} {x0 + 96},{top - 100} {x0 + 92},{top - 30} Z" fill="#f2b9cf"/>
<path d="M{x0 + 78},{top - 30} C{x0 + 80},{top - 78} {x0 + 150},{top - 80} {x0 + 150},{top - 30} Z" fill="#fff0c9"/>
{books}'''


def floor():
    lines = ''.join(f'<line x1="450" y1="{FLOOR_Y - 420}" x2="{x}" y2="{H}" stroke="#ffffff" stroke-width="3" opacity=".55"/>'
                    for x in (-700, -330, 60, 450, 840, 1230, 1600))
    rows = ''.join(f'<line x1="0" y1="{y}" x2="{W}" y2="{y}" stroke="#ffffff" stroke-width="3" opacity=".55"/>' for y in (1268, 1392, 1560, 1760))
    return f'''
<rect x="0" y="{FLOOR_Y}" width="{W}" height="{H - FLOOR_Y}" fill="url(#floor)"/>
<g clip-path="url(#floorClip)">{lines}</g>{rows}
<rect x="0" y="{FLOOR_Y - 8}" width="{W}" height="14" fill="#effcf8"/>
<rect x="0" y="{FLOOR_Y + 6}" width="{W}" height="6" fill="#12403f" opacity=".08"/>'''


def rug():
    return ('<ellipse cx="430" cy="1500" rx="400" ry="118" fill="#f6f1d8"/>'
            '<ellipse cx="430" cy="1500" rx="364" ry="100" fill="none" stroke="#ffffff" stroke-width="4" opacity=".9"/>'
            '<ellipse cx="430" cy="1500" rx="330" ry="86" fill="none" stroke="#e3d9a8" stroke-width="3" stroke-dasharray="4 14" stroke-linecap="round"/>')


def desk_lamp(x, y):
    return (f'<circle cx="{x}" cy="{y - 58}" r="62" fill="url(#halo)"/>'
            f'<rect x="{x - 3}" y="{y - 52}" width="6" height="50" fill="#b9c79a"/>'
            f'<ellipse cx="{x}" cy="{y}" rx="24" ry="7" fill="#dfe9c8"/>'
            f'<path d="M{x - 40},{y - 44} C{x - 36},{y - 84} {x + 36},{y - 84} {x + 40},{y - 44} Z" fill="url(#cream)" stroke="#e9d28c" stroke-width="2"/>')


def open_book(x, y, s=1):
    return (f'<g transform="translate({x},{y}) scale({s})"><path d="M-44,0 C-30,-12 -12,-12 0,-2 C12,-12 30,-12 44,0 L44,10 C30,0 12,0 0,8 C-12,0 -30,0 -44,10 Z" fill="#fffaf0" stroke="#cdbb8a" stroke-width="2"/>'
            f'<path d="M0,-2 L0,8" stroke="#cdbb8a" stroke-width="2"/><path d="M-34,-2 C-24,-7 -14,-7 -6,-2 M8,-3 C16,-7 26,-7 34,-2" fill="none" stroke="#b9a6ec" stroke-width="2"/></g>')


def chair(x, y, fill, back_h=96):
    """Rounded reading chair standing on y."""
    return (shadow(x, y + 4, 84, 13)
            + f'<path d="M{x - 52},{y - 6} L{x - 62},{y + 2}" stroke="#7fb5ae" stroke-width="10" stroke-linecap="round"/>'
            + f'<path d="M{x + 52},{y - 6} L{x + 62},{y + 2}" stroke="#7fb5ae" stroke-width="10" stroke-linecap="round"/>'
            + f'<rect x="{x - 70}" y="{y - 60 - back_h}" width="140" height="{back_h + 40}" rx="46" fill="url(#mint)"/>'
            + f'<rect x="{x - 52}" y="{y - 46 - back_h}" width="104" height="{back_h}" rx="34" fill="{fill}"/>'
            + f'<rect x="{x - 78}" y="{y - 62}" width="156" height="56" rx="24" fill="url(#mint)"/>'
            + f'<rect x="{x - 58}" y="{y - 70}" width="116" height="34" rx="17" fill="{fill}"/>')


def reading_table():
    cx, top = 600, 1300
    legs = ''.join(f'<path d="M{cx + dx},{top + 22} L{cx + dx + lean},{top + 150}" stroke="#86bcb4" stroke-width="16" stroke-linecap="round"/>'
                   for dx, lean in [(-120, -22), (120, 22), (-40, -6), (40, 6)])
    return (chair(462, 1318, 'url(#lav)', 84) + chair(748, 1318, '#f2b9cf', 84)
            + shadow(cx, top + 156, 200, 22) + legs
            + f'<ellipse cx="{cx}" cy="{top + 16}" rx="214" ry="50" fill="#b7ded5"/>'
            + f'<ellipse cx="{cx}" cy="{top}" rx="214" ry="50" fill="#f1fbf8"/>'
            + f'<ellipse cx="{cx}" cy="{top - 2}" rx="186" ry="38" fill="#ffffff" opacity=".5"/>'
            + desk_lamp(cx - 110, top - 14) + open_book(cx + 96, top - 2, 1.1)
            + f'<g transform="rotate(-8 {cx} {top})"><rect x="{cx - 40}" y="{top + 2}" width="84" height="16" rx="4" fill="#b9a6ec"/><rect x="{cx - 34}" y="{top - 12}" width="76" height="14" rx="4" fill="#f2b9cf"/></g>')


def armchair_corner():
    x, y = 176, 1500
    side = (shadow(x + 150, y + 6, 54, 9) + f'<rect x="{x + 144}" y="{y - 62}" width="12" height="64" fill="#9fd0c7"/>'
            f'<ellipse cx="{x + 150}" cy="{y}" rx="32" ry="8" fill="#b7ded5"/>'
            f'<ellipse cx="{x + 150}" cy="{y - 60}" rx="62" ry="17" fill="#b7ded5"/><ellipse cx="{x + 150}" cy="{y - 66}" rx="62" ry="17" fill="#f1fbf8"/>'
            + open_book(x + 150, y - 70, .8))
    pile = ''.join(f'<rect x="{x - 168 + dx}" y="{y + 50 - 17 * i}" width="{84 - dx}" height="16" rx="4" fill="{c}"/>'
                   for i, (c, dx) in enumerate([('#7fcabf', 0), ('#f3e6bf', 6), ('#b9a6ec', 2), ('#f2b9cf', 10)]))
    return (f'<g transform="translate({x},{y}) scale(1.22) translate({-x},{-y})">' + chair(x, y, 'url(#lav)', 112) + '</g>'
            + side + shadow(x - 126, y + 68, 56, 8, .1) + pile)


def floor_plant(x, y):
    leaves = ''.join(blade(x + dx, y - 60, hh, lean, 22, f) for dx, hh, lean, f in
                     [(-22, 150, -44, 'url(#leafB)'), (-8, 210, -14, 'url(#leafA)'), (8, 240, 10, 'url(#leafB)'), (22, 170, 40, 'url(#leafA)'), (0, 120, -2, 'url(#leafA)')])
    return (shadow(x, y + 4, 64, 10) + leaves
            + f'<path d="M{x - 46},{y - 66} L{x + 46},{y - 66} L{x + 36},{y} L{x - 36},{y} Z" fill="url(#mint)"/>'
            + f'<rect x="{x - 52}" y="{y - 76}" width="104" height="18" rx="9" fill="#f4fcf9"/>')


def build():
    rnd = random.Random(475)
    body = (f'<rect width="{W}" height="{H}" fill="url(#wall)"/>'
            + window() + lamps()
            + floor()
            + window_seat()
            + bookcase(rnd, 22) + bookcase(rnd, 616)
            + trailing_plant(770, 600)
            + ladder(196)
            + rug() + reading_table() + armchair_corner()
            + floor_plant(846, 1640))
    defs = DEFS + f'<clipPath id="floorClip"><rect x="0" y="{FLOOR_Y}" width="{W}" height="{H - FLOOR_Y}"/></clipPath>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><defs>{defs}</defs>{body}</svg>'


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, 'libraryPortrait.svg')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(build())
    print(path)
