# Neidi Cred

Site estático em https://neidicred.com.br, publicado no Cloudflare Pages com `wrangler pages deploy` (o push não publica). Todo contato é pelo WhatsApp.

- Textos: `src/paginas/*.html`. Menu, rodapé, depoimentos e entregas: `src/build.py`.
- Depois de editar, rode `python3 src/build.py` e `python3 src/checar.py`, e faça commit do resultado.
- Modelos de moto do pedido de simulação: `MOTOS` em `src/build.py`. O site não mostra preço nem parcela.
- Animações: `js/anima.js` e o fim de `css/site.css`. Ficam desligadas para quem pede menos movimento no aparelho.
- Busca: título e descrição ficam no topo de cada `src/paginas/*.html`; endereço canônico, dados estruturados e `sitemap.xml` saem do `src/build.py`. Mudou endereço ou telefone da loja, mude também em `dados()`.
