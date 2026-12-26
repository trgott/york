"""Builds fonts/york.ttf with nothing but the standard library. Letters are drawn 5x7, then doubled with corner smoothing
(Scale2x), so the font has 16 fine pixels to the em. Run: python3 tools/font.py"""
import struct, os
T = """0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0000070000 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080603000 0808080808 0000606000 2010080402
3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906
3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E
7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43 007F414100 0204081020 0041417F00 0402010204 4040404040
0003070800 2054547840 7F28444438 3844444428 384444287F 3854545418 00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438
FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C 4428102844 4C9090907C 4464544C44 0008364100 0000770000 0041360800 0201020402""".split()
G = {32 + i: [int(h[j:j + 2], 16) for j in range(0, 10, 2)] for i, h in enumerate(T)}
G.update({0x2019: G[39], 0x2018: [0, 0, 7, 0, 0], 0x201C: [0x06, 0x05, 0, 0x06, 0x05], 0x201D: [0x05, 0x03, 0, 0x05, 0x03], 0x2026: [0x40, 0, 0x40, 0, 0x40], 0x2013: [8, 8, 8, 8, 0], 0x2212: [8, 8, 8, 8, 0], 0xA0: G[32], 0xB7: [0, 0, 8, 0, 0],
  0x25CF: [0x1C, 0x3E, 0x3E, 0x3E, 0x1C], 0x25CB: [0x1C, 0x22, 0x22, 0x22, 0x1C], 0x25A0: [0x3E] * 5, 0x25A1: [0x3E, 0x22, 0x22, 0x22, 0x3E], 0x2713: [0x10, 0x20, 0x10, 0x08, 0x04], 0x2717: [0x22, 0x14, 0x08, 0x14, 0x22], 0x25B6: [0x7F, 0x3E, 0x1C, 0x08, 0],
  0x2665: [0x0E, 0x1F, 0x3E, 0x1F, 0x0E], 0x2605: [0x04, 0x6C, 0x3C, 0x1F, 0x3C, 0x6C, 0x04], 0xE4: [0x20, 0x55, 0x54, 0x79, 0x40], 0xF6: [0x38, 0x45, 0x44, 0x45, 0x38], 0xFC: [0x3C, 0x41, 0x40, 0x21, 0x7C],
  0x2191: [4, 2, 0x7F, 2, 4], 0x2193: [0x10, 0x20, 0x7F, 0x20, 0x10], 0x2190: [8, 0x1C, 0x2A, 8, 8], 0x2192: [8, 8, 0x2A, 0x1C, 8], 0x25B3: [0x60, 0x58, 0x46, 0x58, 0x60], 0x2715: [0x22, 0x14, 0x08, 0x14, 0x22]})
U = 64  # font units per pixel, 16 pixels to the em
def fine(cols):  # Scale2x: every pixel becomes four, and stair-steps become slopes
    w = len(cols); at = lambda x, y: 0 <= x < w and 0 <= y < 8 and cols[x] >> y & 1; out = [0] * (2 * w)
    for x in range(w):
        for y in range(8):
            p, a, b, c, d = at(x, y), at(x, y - 1), at(x + 1, y), at(x - 1, y), at(x, y + 1)
            for dx, dy, v in ((0, 0, a if c == a and c != d and a != b else p), (1, 0, b if a == b and a != c and b != d else p), (0, 1, c if d == c and d != b and c != a else p), (1, 1, d if b == d and b != a and d != c else p)):
                if v: out[2 * x + dx] |= 1 << (2 * y + dy)
    return out
def outline(cols):
    if not any(cols): return b'', 6 * U, 0
    a = min(i for i, c in enumerate(cols) if c); cols = cols[a:]
    while not cols[-1]: cols = cols[:-1]
    cols = fine(cols)
    ends, xs, ys, n = [], [], [], 0
    for x, c in enumerate(cols):
        y = 0
        while y < 16:
            if not c >> y & 1: y += 1; continue
            y0 = y
            while y < 16 and c >> y & 1: y += 1
            t, b = (14 - y0) * U, (14 - y) * U; xs += [x * U, (x + 1) * U, (x + 1) * U, x * U]; ys += [t, t, b, b]; n += 4; ends.append(n - 1)
    d = struct.pack('>hhhhh', len(ends), min(xs), min(ys), max(xs), max(ys)) + b''.join(struct.pack('>H', e) for e in ends) + b'\0\0' + b'\1' * n
    for v in (xs, ys):
        p = 0
        for q in v: d += struct.pack('>h', q - p); p = q
    return d + b'\0' * (-len(d) % 4), (len(cols) + 2) * U, n
codes = sorted(G); glyphs = [outline([0x7F, 0x41, 0x41, 0x41, 0x7F])] + [outline(G[c]) for c in codes]; N = len(glyphs)
glyf, loca = b'', [0]
for g in glyphs: glyf += g[0]; loca.append(len(glyf))
def cmap():
    segs = [(c, c, (i + 1 - c) & 0xFFFF) for i, c in enumerate(codes)] + [(0xFFFF, 0xFFFF, 1)]; n = len(segs); e = 1
    while e * 2 <= n: e *= 2
    body = struct.pack('>HHHH', n * 2, e * 2, e.bit_length() - 1, n * 2 - e * 2) + b''.join(struct.pack('>H', s[1]) for s in segs) + b'\0\0' + b''.join(struct.pack('>H', s[0]) for s in segs) + b''.join(struct.pack('>H', s[2]) for s in segs) + b'\0\0' * n
    return struct.pack('>HHHHL', 0, 1, 3, 1, 12) + struct.pack('>HHH', 4, len(body) + 6, 0) + body
def name():
    r = [(1, 'York Pixel'), (2, 'Regular'), (4, 'York Pixel'), (6, 'YorkPixel')]; s = b''; h = b''
    for i, t in r: b = t.encode('utf-16-be'); h += struct.pack('>HHHHHH', 3, 1, 0x409, i, len(b), len(s)); s += b
    return struct.pack('>HHH', 0, len(r), 6 + 12 * len(r)) + h + s
wide = max(g[1] for g in glyphs)
tabs = {'OS/2': struct.pack('>HhHHHhhhhhhhhhhh10sLLLL4sHHHhhhHHLL', 4, 640, 400, 5, 0, 512, 512, 0, 128, 512, 512, 0, 384, 64, 384, 0, b'\0' * 10, 3, 0, 0, 0, b'YORK', 64, 32, 0xFFFF, 896, -128, 128, 1024, 256, 1, 0) + struct.pack('>hhHHH', 640, 896, 0, 32, 1),
  'cmap': cmap(), 'glyf': glyf, 'head': struct.pack('>LLLLHHQQhhhhHHhhh', 0x10000, 0x10000, 0, 0x5F0F3CF5, 3, 1024, 0, 0, 0, -128, wide, 896, 0, 8, 2, 1, 0), 'hhea': struct.pack('>LhhhHhhhhhhhhhhhH', 0x10000, 896, -128, 128, wide, 0, 0, wide, 1, 0, 0, 0, 0, 0, 0, 0, N),
  'hmtx': b''.join(struct.pack('>Hh', g[1], 0) for g in glyphs), 'loca': b''.join(struct.pack('>L', o) for o in loca), 'maxp': struct.pack('>LHHHHHHHHHHHHHH', 0x10000, N, max(g[2] for g in glyphs), 32, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0), 'name': name(), 'post': struct.pack('>LLhhLLLLL', 0x30000, 0, -128, 64, 0, 0, 0, 0, 0)}
def total(b): b += b'\0' * (-len(b) % 4); return sum(struct.unpack('>%dL' % (len(b) // 4), b)) & 0xFFFFFFFF
k = len(tabs); e = 1
while e * 2 <= k: e *= 2
out = struct.pack('>LHHHH', 0x10000, k, e * 16, e.bit_length() - 1, k * 16 - e * 16); at = 12 + 16 * k; data = b''
for t in sorted(tabs): b = tabs[t]; out += struct.pack('>4sLLL', t.encode(), total(b), at + len(data), len(b)); data += b + b'\0' * (-len(b) % 4)
f = bytearray(out + data); h = bytes(f).index(b'head'); o = struct.unpack('>L', f[h + 8:h + 12])[0]; f[o + 8:o + 12] = struct.pack('>L', (0xB1B0AFBA - total(bytes(f))) & 0xFFFFFFFF)
open(os.path.join(os.path.dirname(__file__), '..', 'fonts', 'york.ttf'), 'wb').write(f); print(N, 'glyphs', len(f), 'bytes')
