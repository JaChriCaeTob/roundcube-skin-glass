#!/usr/bin/env python3
"""Make the compiled Elastic palette follow the runtime CSS variables.

Every purple/navy colour in styles.css is rewritten to hsl(from var(--g-...) ...),
keeping its original lightness and (relative) saturation. The original value is kept
as a fallback declaration right before it, for browsers without relative colours.
"""
import colorsys, re, sys

HEADER = '''/*! Glass skin for Roundcube Webmail
 * Derived from the Elastic skin by Aleksander Machniak and the Roundcube Dev Team.
 * Licensed under CC BY-SA 3.0: https://creativecommons.org/licenses/by-sa/3.0/
 * Modified: custom palette, glass effects and runtime colour variables.
 */
'''

NAVY_REF = (0.2, 0.48)    # sat of #232b66 (--g-bg1 default) -> used to scale saturation
ACC_REF = (0.0, 0.44)     # sat of #5b46b8 (--g-accent default)
FORCE_ACCENT = {'#3a3f8f'}  # selected rows should follow the accent

def classify(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    h *= 360
    if s < 0.18 or l < 0.04 or l > 0.97:
        return None
    if 215 <= h < 246:
        return 'bg1', h, s, l
    if 246 <= h <= 300:
        return 'accent', h, s, l
    return None

def expr(kind, s, l, alpha=None):
    ref = NAVY_REF[1] if kind == 'bg1' else ACC_REF[1]
    k = round(s / ref, 3)
    a = '' if alpha is None else ' / %s' % alpha
    return 'hsl(from var(--g-%s) h calc(s * %s) %s%%%s)' % (kind, k, round(l * 100, 1), a)

HEX = re.compile(r'#([0-9a-fA-F]{6})\b')
RGBA = re.compile(r'rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)')

def convert(value):
    def hexrep(m):
        hx = m.group(0).lower()
        r, g, b = (int(m.group(1)[i:i + 2], 16) for i in (0, 2, 4))
        c = classify(r, g, b)
        if not c:
            return m.group(0)
        kind, h, s, l = c
        if hx in FORCE_ACCENT:
            kind = 'accent'
        return expr(kind, s, l)

    def rgbarep(m):
        r, g, b = int(m.group(1)), int(m.group(2)), int(m.group(3))
        a = m.group(4)
        c = classify(r, g, b)
        if not c:
            return m.group(0)
        kind, h, s, l = c
        return expr(kind, s, l, a)

    return RGBA.sub(rgbarep, HEX.sub(hexrep, value))

DECL = re.compile(r'^(\s*)([a-z-]+)\s*:\s*(.+);\s*$')

def main(src, dst):
    out, changed = [], 0
    for line in open(src, encoding='utf8').read().split('\n'):
        m = DECL.match(line)
        if m and not m.group(2).startswith('--') and 'url(' not in line and 'var(--g-' not in line:
            new = convert(m.group(3))
            if new != m.group(3):
                out.append(line)
                out.append('%s%s: %s;' % (m.group(1), m.group(2), new))
                changed += 1
                continue
        out.append(line)
    text = '\n'.join(out)
    if not text.startswith('/*! Glass skin'):
        text = HEADER + text
    open(dst, 'w', encoding='utf8').write(text)
    print('rewrote %d declarations' % changed)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
