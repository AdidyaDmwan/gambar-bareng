"""Mengecilkan hasil render menjadi WebP dan menulis letak mata. Pakai: python3 seni/pasang.py <folder hasil>"""
import glob, json, os, sys
from PIL import Image
d, out = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/tokoh'); os.makedirs(out, exist_ok=True)
for f in sorted(glob.glob(f'{d}/*-*.png')): Image.open(f).save(f'{out}/{os.path.basename(f)[:-4]}.webp', quality=84, alpha_quality=90, method=6)
mata = {os.path.basename(f)[5:-5]: json.load(open(f)) for f in sorted(glob.glob(f'{d}/mata-*.json'))}
isi = ',\n'.join(f"  {n}: {{ " + ', '.join(f'{m}: {json.dumps(v)}' for m, v in ms.items()) + ' }' for n, ms in mata.items())
open(f'{out}/mata.js', 'w').write('// Dibuat oleh seni/pasang.py: [x, y, jari-jari] manik mata dalam satuan viewBox.\nexport const MATA = {\n' + isi + ',\n};\n')
