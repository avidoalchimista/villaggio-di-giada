# Dalle foto (nuovo/strumenti/icone.cjs) alle immagini del gioco: src/dati/icone/*.webp e il carattere icone.ttf,
# che mette le icone nuove al posto delle emoji del telefono ovunque compaiano nei testi. Servono pillow e fonttools.
import glob, io, json, os, sys
from PIL import Image
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import newTable
from fontTools.ttLib.tables.sbixStrike import Strike
from fontTools.ttLib.tables.sbixGlyph import Glyph
DA = os.environ.get('DOVE', '/tmp/icone'); QUI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/dati/icone')
segni = json.load(open(DA + '/segni.json'))
SOLO = ['villaggio', 'diario', 'storia', 'percorso', 'altro', 'costruisci', 'arreda', 'funghi', 'gita', 'piedi', 'stella', 'sposta', 'accetta', 'sentiero', 'pala', 'acqua', 'fila', 'aiuole', 'cose', 'castagna', 'lucchetto']
for n in SOLO: Image.open(f'{DA}/{n}.png').resize((144, 144), Image.LANCZOS).save(f'{QUI}/{n}.webp', quality=86, method=6)
for f in glob.glob(DA + '/c-*.png'): Image.open(f).resize((168, 168), Image.LANCZOS).save(f'{QUI}/{os.path.basename(f)[:-4]}.webp', quality=82, method=6)
# il carattere: figure a colori (sbix), una grandezza sola che il telefono rimpicciolisce
PPEM, UPM, L = 120, 1200, 116
mappa, nomi = {}, []
for n, s in segni.items():
    cp = [ord(c) for c in s if ord(c) not in (0xFE0F, 0x2605, 0x2665, 0x2726, 0x270E, 0x263E)]
    if cp: nomi.append(n); mappa.update({c: n for c in cp})
fb = FontBuilder(UPM, isTTF=True); fb.setupGlyphOrder(['.notdef', 'spazio'] + nomi)
fb.setupCharacterMap(mappa, uvs=[(c, 0xFE0F, None) for c in mappa])
def vuoto(r=None):
    p = TTGlyphPen(None)
    if r:
        p.moveTo((r[0], r[1])); p.lineTo((r[0], r[3])); p.lineTo((r[2], r[3])); p.lineTo((r[2], r[1])); p.closePath()
    return p.glyph()
fb.setupGlyf({g: vuoto((20, -200, 1180, 960) if g in nomi else None) for g in ['.notdef', 'spazio'] + nomi})
fb.setupHorizontalMetrics({g: (1240 if g in nomi else 600, 20 if g in nomi else 0) for g in ['.notdef', 'spazio'] + nomi})
fb.setupHorizontalHeader(ascent=1110, descent=-290); fb.setupNameTable({'familyName': 'Icone Villaggio', 'styleName': 'Regular'}); fb.setupOS2(sTypoAscender=1110, sTypoDescender=-290, usWinAscent=1110, usWinDescent=290); fb.setupPost()
t = newTable('sbix'); t.version = 1; t.flags = 1; t.strikes = {}; s = Strike(ppem=PPEM, resolution=72); s.glyphs = {}
for n in nomi:
    im = Image.open(f'{DA}/{n}.png').resize((L, L), Image.LANCZOS).quantize(160, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG); b = io.BytesIO(); im.save(b, 'PNG')
    s.glyphs[n] = Glyph(glyphName=n, graphicType='png ', originOffsetX=0, originOffsetY=0, imageData=b.getvalue())
for g in ['.notdef', 'spazio']: s.glyphs[g] = Glyph(glyphName=g)
t.strikes[PPEM] = s; fb.font['sbix'] = t; fb.save(QUI + '/icone.ttf')
print('U+' + ',U+'.join(f'{c:X}' for c in sorted(mappa)), os.path.getsize(QUI + '/icone.ttf') // 1024, 'KB')
