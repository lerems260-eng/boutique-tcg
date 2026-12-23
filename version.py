"""Donne le même numéro de version à tous les fichiers, pour qu'un téléphone ne mélange jamais deux versions.
Usage, avant chaque mise en ligne : python3 version.py 4"""
import re, sys, pathlib
v = str(int(sys.argv[1])); root = pathlib.Path(__file__).parent
for f in [*root.glob('js/*.js'), root / 'index.html', root / 'sw.js']:
    s = f.read_text()
    s = re.sub(r"(from '\./\w+\.js)(?:\?v=\d+)?'", rf"\1?v={v}'", s)
    s = re.sub(r'((?:href|src)="(?:style\.css|js/main\.js))(?:\?v=\d+)?"', rf'\1?v={v}"', s)
    s = re.sub(r"const V = '\d+'", f"const V = '{v}'", s)
    f.write_text(s)
print('version', v)
