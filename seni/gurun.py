# Latar gurun Yuzui: pasir ungu, langit toska, dan satu bus tua yang dijadikan rumah.
# Jalankan: python3 seni/gurun.py  (menulis public/banner.svg dan public/luar.svg)
import random
from pathlib import Path

INK = '#141021'
PUBLIC = Path(__file__).resolve().parent.parent / 'public'


def jendela(x, tirai, isi='#ffd96a'):
    return (f'<rect x="{x}" y="42" width="50" height="50" rx="9" fill="{isi}"/>'
            f'<path d="M{x} 44h50q-6 20-24 20t-26-6Z" fill="{tirai}" stroke-width="4"/>')


BUS = f'''<g stroke="{INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
<path d="M92 12V-34l-14-8" fill="none" stroke-width="20"/><path d="M92 12V-34l-14-8" fill="none" stroke="#8d93a8" stroke-width="8"/>
<path d="M212 12V-62" fill="none"/><path d="M142-52Q208-118 282-58Q262-66 246-55Q230-68 212-56Q194-68 178-53Q160-62 142-52Z" fill="#f6adcf"/><path d="M178-53Q186-84 210-91Q206-72 212-56M246-55Q240-82 210-91" fill="none" stroke-width="4"/>
<path d="M330 12l6-34M336-22l-24-26M336-22l30-22" fill="none" stroke-width="5"/>
<path d="M22 186L12 62Q12 14 64 12L356 10Q402 12 414 74L424 122Q430 184 404 186Z" fill="#f2efd8"/>
<path d="M16 112L421 108Q434 184 404 186L22 186Z" fill="#ef6f6c"/>
<path d="M22 186l-3-34q16-10 28 4t26-2 22 18 20 14ZM330 186q8-22 26-18t22-20 40-8q8 44-14 46ZM150 14q10 16 26 8t26 6 24-16Z" fill="#9c5a3c" stroke-width="4"/>
{jendela(36, '#8a5fc0')}{jendela(98, '#8a5fc0')}{jendela(242, '#4bb8ae')}{jendela(304, '#4bb8ae', '#26314a')}
<path d="M372 42h16q14 8 18 50h-34Z" fill="#a9e3dc"/>
<path d="M168 184V52q0-12 12-12h34q12 0 12 12v132Z" fill="#ffc93c"/><path d="M197 42v142" stroke-width="4"/><rect x="177" y="56" width="12" height="42" rx="5" fill="#26314a" stroke-width="4"/><rect x="205" y="56" width="12" height="42" rx="5" fill="#26314a" stroke-width="4"/>
<path d="M156 186h82l8 18h-98Z" fill="#8d93a8"/>
<path d="M254 134h52M254 150h38" stroke-width="5"/>
<path d="M412 140q22 2 16 22t12 18" fill="none" stroke-width="4"/><circle cx="440" cy="186" r="13" fill="#fff1b8"/><circle cx="396" cy="142" r="12" fill="#fff1b8"/>
<circle cx="84" cy="188" r="32" fill="#2e2a40"/><circle cx="84" cy="188" r="13" fill="#8d93a8"/>
<path d="M322 178h60v14h-60ZM328 192h62v14h-62ZM318 206h66v14h-66Z" fill="#4bb8ae" stroke-width="5"/></g>
<circle cx="320" cy="78" r="6" fill="#f7e27a"/><circle cx="337" cy="78" r="6" fill="#f7e27a"/>'''

# Halte yang tidak pernah didatangi siapa pun, tersambung ke bus dengan lampu hias
def halte(x, y):
    kabel = f'M330 16Q{(330 + x) / 2} 74 {x} {y - 118}'
    lampu = ''
    for i, warna in enumerate(['#ffc93c', '#f6adcf', '#b6e36a', '#ffc93c'], 1):
        t = i / 5
        px = (1 - t) ** 2 * 330 + 2 * t * (1 - t) * (330 + x) / 2 + t * t * x
        py = (1 - t) ** 2 * 16 + 2 * t * (1 - t) * 74 + t * t * (y - 118)
        lampu += f'<circle cx="{px:.0f}" cy="{py + 8:.0f}" r="8" fill="{warna}" stroke-width="4"/>'
    return (f'<g stroke="{INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><path d="{kabel}" fill="none" stroke-width="4"/>{lampu}'
            f'<path d="M{x} {y}V{y - 150}" fill="none" stroke-width="10"/><circle cx="{x}" cy="{y - 150}" r="30" fill="#ffc93c"/>'
            f'<path d="M{x - 15} {y - 162}h30v18h-30ZM{x - 8} {y - 140}v2M{x + 8} {y - 140}v2" fill="#fff" stroke-width="5"/></g>')


def kaktus(x, y, s, mata=False):
    m = ('<circle cx="-9" cy="-104" r="10" fill="#fff" stroke-width="4"/><circle cx="13" cy="-104" r="10" fill="#fff" stroke-width="4"/>'
         f'<circle cx="-6" cy="-103" r="3" fill="{INK}" stroke="none"/><circle cx="16" cy="-103" r="3" fill="{INK}" stroke="none"/><path d="M-4-82h12" stroke-width="4"/>') if mata else '<path d="M-8-110v24M8-70v26" stroke-width="4"/>'
    return (f'<g transform="translate({x} {y}) scale({s})" stroke="{INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" fill="#2f9c86">'
            '<path d="M-24-44h-20q-22 0-22-24v-18q0-11 11-11t11 11v16h20ZM24-60h18q20 0 20-22v-22q0-10-10-10t-10 10v20H24Z"/>'
            f'<path d="M-26 0V-118q0-28 26-28t26 28V0Z"/>{m}<path d="M0-146q-22-4-14-20 10 2 14 10 4-12 14-10 8 16-14 20Z" fill="#f6adcf" stroke-width="5"/></g>')


def bulan(x, y, s):
    return (f'<g transform="translate({x} {y}) scale({s})" stroke-linecap="round"><circle r="76" fill="#fff1b8" stroke="{INK}" stroke-width="7"/>'
            '<path d="M-38-10q14 12 28 0M8-12q14 12 28 0" fill="none" stroke="#b58f36" stroke-width="6"/><ellipse cx="2" cy="24" rx="9" ry="12" fill="#b58f36"/>'
            f'<path d="M-72 22Q-128 44-118 58 -100 78 8 44T122-24Q124-42 72-24" fill="none" stroke="{INK}" stroke-width="20"/><path d="M-72 22Q-128 44-118 58 -100 78 8 44T122-24Q124-42 72-24" fill="none" stroke="#f6adcf" stroke-width="8"/></g>')


def bintang(n, w, h, biji):
    r = random.Random(biji)
    return '<g fill="#e9fff5" opacity=".8">' + ''.join(
        f'<circle cx="{r.randrange(w)}" cy="{r.randrange(h)}" r="{r.choice([2, 3, 3, 5])}"/>' for _ in range(n)) + '</g>'


def riak(garis, warna, lebar=6):
    return f'<path d="{garis}" fill="none" stroke="{warna}" stroke-width="{lebar}" stroke-linecap="round"/>'


# Batu berlubang di kejauhan
BATU = f'<path d="M0 0q6-80 44-96 66-26 118 4 40 24 46 92h-52q-4-52-46-54T62 0Z" fill="#7d5bb5" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'


def svg(w, h, isi):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="s" x2="0" y2="1">'
            '<stop stop-color="#0d4a58"/><stop offset=".55" stop-color="#22958f"/><stop offset="1" stop-color="#a5e6cf"/></linearGradient></defs>\n'
            f'<rect width="{w}" height="{h}" fill="url(#s)"/>\n{isi}</svg>\n')


banner = svg(1600, 480, '\n'.join([
    bintang(46, 1600, 230, 4), bulan(1420, 118, .9),
    f'<g transform="translate(640 372) scale(.55)">{BATU}</g>',
    '<path d="M0 372q240-56 520-14t520-22 560 6v138H0Z" fill="#8d68c4"/>',
    f'<path d="M0 424q340-46 660-14 130 8 250-14 190-30 380 4 160 26 310 0v80H0Z" fill="#6a479f" stroke="{INK}" stroke-width="6"/>',
    riak('M470 440q50-12 100 0t100 0M1290 432q40-10 80 0t80 0M1080 444q36-9 72 0t72 0M90 436q40-10 80 0', '#8d68c4'),
    kaktus(1500, 424, .8), kaktus(560, 424, .55),
    f'<g transform="translate(884 250) rotate(-5) scale(.84)">{BUS}{halte(500, 214)}</g>',
    f'<path d="M880 442q40-28 90-16t110 0 130-18 130 32Z" fill="#6a479f"/>',
    '<path d="M0 456q300-24 700 0t900 0v24H0Z" fill="#4a2f78"/>']))

luar = svg(1600, 900, '\n'.join([
    bintang(70, 1600, 460, 9), bulan(520, 190, 1.25),
    f'<g transform="translate(150 640)">{BATU}</g>',
    '<path d="M0 640q240-70 520-20t520-60 560 20v320H0Z" fill="#8d68c4"/>',
    f'<path d="M0 760q260-60 440-60c150 0 200-210 380-226q240-30 480 0c140 24 160 140 300 160v266H0Z" fill="#6a479f" stroke="{INK}" stroke-width="7"/>',
    riak('M200 780q50-14 100 0t100 0M1290 690q50-14 100 0t100 0M760 640q50-14 100 0t100 0', '#8d68c4', 8),
    kaktus(330, 760, 1.3, True), kaktus(1500, 640, 1),
    f'<g transform="translate(770 235) rotate(-5) scale(1.12)">{BUS}{halte(500, 214)}</g>',
    '<path d="M770 497q60-42 130-24t150-4 150-24 170 40Z" fill="#6a479f"/>',
    '<path d="M0 850q300-40 700 0t900 0v50H0Z" fill="#4a2f78"/>']))

(PUBLIC / 'banner.svg').write_text(banner)
(PUBLIC / 'luar.svg').write_text(luar)
