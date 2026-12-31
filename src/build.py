#!/usr/bin/env python3
"""Gera as páginas do site a partir de src/paginas. Uso: python3 src/build.py"""
import html as texto_html
import json
import re
from pathlib import Path
from urllib.parse import quote

RAIZ = Path(__file__).resolve().parent.parent
SITE = "https://neidicred.com.br/"
MAPA = "https://maps.app.goo.gl/8YCXU3nrsQveVsVv7"
MENU = [("honda", "Motos Honda"), ("carros", "Carros"), ("casas", "Imóveis"), ("emprestimo", "Empréstimo")]
ZAP_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.05 4.94A9.77 9.77 0 0 0 12.09 2C6.65 2 2.2 6.42 2.2 11.88c0 1.74.46 3.44 1.33 4.94L2 22l5.32-1.39a9.9 9.9 0 0 0 4.77 1.22h.01c5.44 0 9.9-4.42 9.9-9.88a9.8 9.8 0 0 0-2.95-7.01Zm-6.95 15.22h-.01a8.22 8.22 0 0 1-4.19-1.15l-.3-.17-3.16.83.84-3.07-.19-.31a8.16 8.16 0 0 1-1.27-4.39c0-4.53 3.72-8.22 8.28-8.22a8.19 8.19 0 0 1 5.85 2.42 8.12 8.12 0 0 1 2.43 5.79c0 4.53-3.72 8.22-8.28 8.22Zm4.51-6.15c-.25-.12-1.47-.72-1.69-.8-.23-.08-.39-.12-.56.12-.16.24-.65.8-.8.96-.15.16-.29.18-.54.06-.25-.12-1.05-.38-2-1.22-.74-.66-1.23-1.47-1.38-1.72-.15-.24-.01-.37.11-.49.11-.11.25-.29.37-.43.12-.14.16-.24.25-.39.08-.16.04-.29-.02-.41-.06-.12-.56-1.34-.77-1.83-.2-.48-.41-.41-.56-.42h-.48c-.16 0-.41.06-.63.29-.22.24-.84.82-.84 2s.87 2.32.99 2.48c.12.16 1.71 2.61 4.14 3.66.58.25 1.03.4 1.38.51.58.18 1.11.16 1.53.1.47-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.15-1.18-.06-.1-.23-.16-.48-.29Z"/></svg>'

# Falas originais dos clientes.
FALAS = {
    "vilma": ("Vilma Nogueira", "quatro motos contempladas", "Há anos sou cliente da Neidi Cred, são minha empresa preferida para adquirir meus bens no consórcio. Sempre me ajudam a tomar a melhor decisão."),
    "heber": ("Heber", "primeira contemplação", "Peguei uma XRE 190, mas assim que quitar esse consórcio vou fazer de uma CB 500X."),
    "luiz": ("Luiz", "três cartas contempladas", "São muito competentes e dedicados. Depois de pegar três motos com eles, decidi fazer uma carta de imóvel."),
    "maria": ("Maria", "contemplada em três meses", "Na minha cidade ninguém oferece um serviço melhor, sempre me atendem com um sorriso no rosto."),
    "wilma": ("Wilma", "cliente há mais de 10 anos", "Sinto que sou valorizada com eles. Sempre fui muito bem tratada pela Neide, que me ajuda e explica direitinho tudo que preciso."),
}


def zap(texto):
    return "https://wa.me/5563984152652?text=" + quote(texto)


def botao(rotulo, texto):
    return f'<a class="bt bt-zap" href="{zap(texto)}">{ZAP_SVG}{rotulo}</a>'


def falas(nomes):
    itens = "".join(
        f'<figure><img src="img/{n}.webp" alt="{FALAS[n][0]}" width="120" height="152" loading="lazy"><div><blockquote>“{FALAS[n][2]}”</blockquote>'
        f"<figcaption><b>{FALAS[n][0]}</b>, {FALAS[n][1]}</figcaption></div></figure>"
        for n in nomes.split(",")
    )
    return f'<section class="claro"><div class="cx"><h2>Quem já é cliente conta</h2><div class="falas">{itens}</div></div></section>'


# (arquivo, cliente, data). As da Neidiana vêm primeiro e são maioria, a pedido do dev. Sem nome confirmado, a foto fica sem legenda.
ENTREGAS = [("cliente-marinalva", "Marinalva", "novembro de 2026"), ("cliente-walter", "Walter", "novembro de 2026"), ("cliente-doralina", "Doralina", "novembro de 2026"), ("entrega-neide-1", "", ""), ("cliente-jucerlandio", "Jucerlandio", "novembro de 2026"),
            ("cliente-fabio-junior", "Fábio Júnior", "novembro de 2026"), ("entrega-neide-2", "", ""), ("cliente-ana-laura", "Ana Laura", "setembro de 2026"), ("entrega-neide-3", "", ""), ("cliente-renaldo", "Renaldo", "novembro de 2026"),
            ("entrega-neide-4", "", ""), ("cliente-nathalia", "Nathalia", "setembro de 2026"), ("entrega-neide-5", "", ""), ("cliente-ronald", "Ronald", "setembro de 2026"), ("entrega-neide-6", "", "")]
ICONES = {
    "moto": '<circle cx="5" cy="16.5" r="3"/><circle cx="19" cy="16.5" r="3"/><path d="M5 16.5 8.5 11H15l4 5.5M8 16.5h5l3-5.5-1.6-4H12M8.5 11 7 9H4.5"/>',
    "carro": '<path d="M3 16v-3.5l2-1 2-4.5h9l3 4.5 2 1V16h-2M8.5 16h7M3 16h1.5M7 11.500h11"/><circle cx="6.500" cy="16.500" r="1.900"/><circle cx="17.500" cy="16.500" r="1.900"/>',
    "casa": '<path d="m3 11 9-7 9 7M5.500 9.500V20h13V9.500M10 20v-5.500h4V20"/>',
    "agro": '<circle cx="7.500" cy="16" r="4"/><circle cx="18.500" cy="17.500" r="2.500"/><path d="M6.500 12V5.500h6l1.500 6h6v3.500M11.500 16.500H16M17 11.500V8"/>',
    "credito": '<circle cx="12" cy="12" r="9"/><path d="M15 9c-.5-1.200-1.600-1.700-3-1.700-1.700 0-3 .8-3 2.200 0 3.200 6 1.600 6 4.900 0 1.500-1.300 2.300-3 2.300-1.600 0-2.700-.7-3.200-1.900M12 5.700v12.600"/>',
}
RASTROS = ('<svg class="rastros" viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true"><defs><linearGradient id="r" x1="0" x2="1"><stop stop-color="#1766e6" stop-opacity="0"/><stop offset=".6" stop-color="#3f92ff"/><stop offset="1" stop-color="#cfe5ff"/></linearGradient><filter id="b" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="7"/></filter></defs>'
    '<g stroke="url(#r)"><path pathLength="1" d="M-40 640C330 830 900 800 1500 420" stroke-width="10" opacity=".5" filter="url(#b)"/><path pathLength="1" d="M-40 640C330 830 900 800 1500 420" stroke-width="2"/><path pathLength="1" d="M-40 690C380 850 980 800 1500 500" stroke-width="1.200" opacity=".7"/><path pathLength="1" d="M620 -20C900 130 1220 150 1500 40" stroke-width="1.200" opacity=".55"/><path pathLength="1" d="M700 -30C960 90 1240 110 1500 -10" stroke-width="6" opacity=".25" filter="url(#b)"/></g></svg>')


def faixa(_=""):
    itens = "".join(f'<li><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">{ICONES[i]}</svg>{t}</li>' for i, t in (("moto", "Motos"), ("carro", "Veículos"), ("casa", "Imóveis"), ("agro", "Agronegócio"), ("credito", "Empréstimos")))
    return f'<section class="faixa" aria-label="O que fazemos"><ul class="cx">{itens}</ul></section>'


def entregas(_=""):
    fotos = "".join(
        f'<figure><img src="img/{a}.webp" alt="{n or "Cliente"} recebendo a moto na Neidi Cred" width="900" height="1100" loading="lazy"{' style="object-position:50% 0"' if a == "entrega-neide-5" else ""}>'
        + (f"<figcaption><b>{n}</b><span>{d}</span></figcaption>" if n else "") + "</figure>" for a, n, d in ENTREGAS)
    seta = lambda r, d: f'<button type="button" aria-label="{r}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="{d}"/></svg></button>'
    return (f'<section class="entregas"><div class="fixo"><div class="cx cab"><h2>Mais uma <span class="az">chave entregue</span></h2><div class="setas">{seta("Fotos anteriores", "M15 5l-7 7 7 7")}{seta("Próximas fotos", "M9 5l7 7-7 7")}</div></div>'
            f'<div class="trilho" tabindex="0" role="region" aria-label="Fotos de entregas">{fotos}</div></div></section>')


MOTOS = ["Pop 110", "Biz 125 ES", "Biz 125 EX", "Elite 125", "CG 160 Start", "CG 160 Fan", "CG 160 Titan", "Bros 160 ABS", "Bros 160 CBS", "XRE 190", "XRE 190 ADV", "XRE 300", "XRE 300 ADV", "Tornado 300", "CB 300F Twister CBS", "CB 300F Twister ABS", "PCX", "PCX ABS", "ADV", "CRF 250F", "TRX 420", "CB 500F", "CB 500X", "CB 650R", "CBR 650R", "NC 750X", "CB 1000R", "CRF 1100L Africa Twin"]


# Formas de pagamento por tipo de compra; a mensagem de cada uma é montada em js/site.js.
FORMAS = {
    "moto": [("consorcio", "Consórcio"), ("financiamento", "Financiamento"), ("avista", "À vista"), ("cartao", "Cartão de crédito")],
    "carro": [("consorcio", "Consórcio"), ("financiamento", "Financiamento"), ("garantia", "Usar meu veículo como garantia")],
    "imovel": [("consorcio", "Consórcio"), ("financiamento", "Financiamento"), ("garantia", "Usar meu imóvel como garantia")],
}


def formas(tipo, visivel):
    ops = "".join(f'<label><input type="radio" name="forma-{tipo}" value="{v}"{" checked" if v == "consorcio" else ""}><span>{t}</span></label>' for v, t in FORMAS[tipo])
    return f'<fieldset data-formas="{tipo}"{"" if visivel else " hidden"}><legend>Como você prefere?</legend><div class="ops">{ops}</div></fieldset>'


def pedido(tipo):
    tipos = list(FORMAS) if tipo == "todos" else [tipo]
    escolha = ""
    if tipo == "todos":
        ops = "".join(f'<label><input type="radio" name="tipo" value="{v}"{" checked" if v == "moto" else ""}><span>{t}</span></label>' for v, t in (("moto", "Moto"), ("carro", "Carro"), ("imovel", "Imóvel")))
        escolha = f'<fieldset><legend>O que você quer comprar?</legend><div class="ops">{ops}</div></fieldset>'
        tipo = "moto"
    blocos = "".join(formas(t, t == tipo) for t in tipos)
    motos = "".join(f"<option>{m}</option>" for m in MOTOS)
    return f"""<section class="sim-sec" id="simulacao"><div class="cx">
<h2>Peça sua <span class="az">simulação</span></h2>
<p class="sub">Diga o que você quer e a equipe responde no WhatsApp com os valores atuais.</p>
<div class="sim" data-tipo="{tipo}">
<form autocomplete="off">
{escolha}
{blocos}
<div data-campo="moto"{"" if tipo == "moto" else " hidden"}><label class="rot" for="modelo">Qual moto?</label><select id="modelo" name="modelo"><option value="">Escolha o modelo</option>{motos}<option value="outro">Outro modelo</option></select></div>
<div data-campo="outro" hidden><label class="rot" for="outro">Qual modelo?</label><input type="text" id="outro" name="outro" maxlength="60" placeholder="Digite o modelo"></div>
<div data-campo="carta"{"" if tipo != "moto" else " hidden"}><label class="rot" for="valor" data-rotulo>Qual o valor da carta?</label><div class="rs"><span aria-hidden="true">R$</span><input type="text" id="valor" name="valor" inputmode="numeric" placeholder="{'200.000' if tipo == 'imovel' else '60.000'}"></div></div>
</form>
<div class="res"><p class="rot">Sua mensagem</p><p class="balao" data-texto aria-live="polite"></p>
<a class="bt bt-zap" data-zap href="{zap('Olá! Vim pelo site e quero uma simulação.')}">{ZAP_SVG}Pedir no WhatsApp</a></div>
</div>
</div></section>"""


def endereco(nome):
    """O endereço público, sem .html: é nele que o Cloudflare responde sem redirecionar."""
    return SITE + ("" if nome == "index" else nome)


SERVICOS = {"honda": "Consórcio e financiamento de motos Honda", "carros": "Consórcio e financiamento de carros", "casas": "Consórcio e financiamento de imóveis", "emprestimo": "Empréstimo consignado"}


def dados(nome, meta, corpo):
    """Dados estruturados (schema.org). Só repete o que já está escrito no site."""
    empresa = {
        "@type": "FinancialService", "@id": SITE + "#empresa", "name": "Neidi Cred", "url": SITE,
        "description": "Consórcios, financiamentos e empréstimos em Palmeirópolis, Tocantins.",
        "logo": SITE + "img/apple-touch-icon.png", "image": [SITE + "img/og.jpg", SITE + "img/equipe.webp"],
        "telephone": "+55 63 98415-2652", "foundingDate": "2006", "founder": {"@type": "Person", "name": "Neidiana"},
        "address": {"@type": "PostalAddress", "streetAddress": "Av. das Palmeiras, 178, Centro", "addressLocality": "Palmeirópolis", "addressRegion": "TO", "postalCode": "77365-000", "addressCountry": "BR"},
        "hasMap": MAPA, "sameAs": ["https://www.instagram.com/neidicred/"],
        "areaServed": [{"@type": "City", "name": "Palmeirópolis"}, {"@type": "State", "name": "Tocantins"}],
        "makesOffer": [{"@type": "Offer", "itemOffered": {"@type": "Service", "name": t, "url": endereco(n)}} for n, t in SERVICOS.items()],
    }
    grafo = [empresa, {"@type": "WebSite", "@id": SITE + "#site", "name": "Neidi Cred", "url": SITE, "inLanguage": "pt-BR", "publisher": {"@id": SITE + "#empresa"}}]
    if nome in SERVICOS:
        grafo.append({"@type": "Service", "name": SERVICOS[nome], "description": meta["descricao"], "url": endereco(nome), "provider": {"@id": SITE + "#empresa"}, "areaServed": {"@type": "City", "name": "Palmeirópolis"}})
        grafo.append({"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Início", "item": SITE}, {"@type": "ListItem", "position": 2, "name": dict(MENU)[nome], "item": endereco(nome)}]})
    duvidas = re.findall(r"<summary>(.*?)</summary><p>(.*?)</p>", corpo)
    if duvidas:
        grafo.append({"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": texto_html.unescape(p), "acceptedAnswer": {"@type": "Answer", "text": texto_html.unescape(r)}} for p, r in duvidas]})
    return json.dumps({"@context": "https://schema.org", "@graph": grafo}, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def pagina(arq):
    cab, corpo = arq.read_text(encoding="utf-8").split("\n---\n", 1)
    meta = dict(l.split(": ", 1) for l in cab.splitlines())
    nome, fala = arq.stem, meta["zap"]
    acoes = {"pedido": pedido, "falas": falas, "entregas": entregas, "faixa": faixa, "rastros": lambda _: RASTROS, "zap": zap, "botao": lambda a: botao(*a.split("|"))}
    corpo = re.sub(r"\{\{(\w+)(?::([^}]*))?\}\}", lambda m: acoes[m[1]](m[2] or ""), corpo)
    corpo = corpo.replace("[zap-svg]", ZAP_SVG)
    menu = "".join(f'<a href="{h}.html"{" aria-current=page" if h == nome else ""}>{t}</a>' for h, t in MENU)
    url = endereco(nome)
    return f"""<!DOCTYPE html>
<!-- Gerado por src/build.py. Edite src/paginas/{nome}.html -->
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{meta['titulo']}</title>
<meta name="description" content="{meta['descricao']}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#030b22">
<meta property="og:site_name" content="Neidi Cred">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="{meta['titulo']}">
<meta property="og:description" content="{meta['descricao']}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}img/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{dados(nome, meta, corpo)}</script>
<link rel="icon" href="favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="96x96" href="img/favicon-96.png">
<link rel="icon" type="image/png" sizes="192x192" href="img/favicon-192.png">
<link rel="apple-touch-icon" href="img/apple-touch-icon.png">
<link rel="preload" href="fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/site.css">
<script src="js/site.js"></script>
<script src="js/anima.js" onerror="document.documentElement.classList.remove('anima')"></script>
</head>
<body>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<header class="topo"><div class="cx">
<a class="marca" href="index.html"><img src="img/logo-inteira.svg" alt="Neidi Cred Financeira" width="152" height="46"></a>
<button class="abre" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
<nav class="menu" id="menu" aria-label="Principal">{menu}{botao('WhatsApp', fala)}</nav>
</div></header>
<main id="conteudo">
{corpo.strip()}
</main>
<section class="fim" id="contato"><div class="cx">
<div><h2>{meta['chamada']}</h2><p class="sub">Conte o que você quer comprar e quanto cabe no seu mês. A resposta vem direto da nossa equipe.</p><div class="acoes">{botao('Chamar no WhatsApp', fala)}</div></div>
<address><b>(63) 98415-2652</b>Av. das Palmeiras, 178, Centro<br>Palmeirópolis, TO, 77365-000<br><a href="{MAPA}">Ver no mapa</a></address>
</div></section>
<footer><div class="cx"><span>© 2026 Neidi Cred. Site por <a href="https://lucasrgoveia.com.br/">Lucas R Goveia</a></span><nav aria-label="Rodapé"><a href="index.html#sobre">Sobre nós</a><a href="https://www.instagram.com/neidicred/">Instagram</a></nav></div></footer>
<a class="zap-fixo" href="{zap(fala)}" aria-label="Chamar no WhatsApp">{ZAP_SVG}</a>
</body>
</html>
"""


paginas = sorted((RAIZ / "src/paginas").glob("*.html"))
for arq in paginas:
    html = pagina(arq)
    # Os links entre páginas vão direto ao endereço final, sem passar pelo redirecionamento do .html.
    html = re.sub(r'href="(\w+)\.html(#\w+)?"', lambda m: f'href="{"/" if m[1] == "index" else m[1]}{m[2] or ""}"', html)
    if arq.stem == "404":  # aparece em qualquer caminho, então os links partem da raiz
        html = re.sub(r'(href|src)="(?!https?:|#|/)', r'\1="/', html)
        html = re.sub(r'<link rel="canonical".*\n|<script type="application/ld\+json">.*\n', "", html).replace("<title>", '<meta name="robots" content="noindex">\n<title>', 1)
    (RAIZ / arq.name).write_text(html, encoding="utf-8")
    print("ok", arq.name)

urls = "".join(f"<url><loc>{endereco(n)}</loc></url>\n" for n in ["index", *(h for h, _ in MENU)])
(RAIZ / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n', encoding="utf-8")
