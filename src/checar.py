#!/usr/bin/env python3
"""Checks do site: páginas geradas em dia, JS válido, referências locais e contato só por WhatsApp."""
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
erros = []
antes = {p.name: p.read_text(encoding="utf-8") for p in RAIZ.glob("*.html")}
subprocess.run([sys.executable, RAIZ / "src/build.py"], check=True, stdout=subprocess.DEVNULL)
for p in RAIZ.glob("*.html"):
    html = p.read_text(encoding="utf-8")
    if antes.get(p.name) != html:
        erros.append(f"{p.name}: estava desatualizado, rode src/build.py")
    if re.search(r"<form[^>]*action=|mailto:|tel:|emailjs|\{\{", html):
        erros.append(f"{p.name}: contato fora do WhatsApp ou marcador sem trocar")
    for ref in re.findall(r'(?:src|href)="([^"]+)"', html):
        if re.match(r"https?:", ref):
            continue
        arquivo, _, ancora = ref.lstrip("/").partition("#")
        alvo = RAIZ / (arquivo or p.name)
        if not alvo.is_file():
            erros.append(f"{p.name}: não existe {ref}")
        elif ancora and f'id="{ancora}"' not in alvo.read_text(encoding="utf-8"):
            erros.append(f"{p.name}: âncora quebrada {ref}")
for js in (RAIZ / "js").glob("*.js"):
    r = subprocess.run(["node", "--check", js], capture_output=True, text=True)
    if r.returncode:
        erros.append(f"{js.name}: {r.stderr.strip()}")
print("\n".join(erros) or "ok")
sys.exit(bool(erros))
