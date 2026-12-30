// Animações do site. Só roda com a classe "anima" no <html> (ver site.js), que não existe
// para quem pede menos movimento. Sem este arquivo o conteúdo aparece normalmente.
(() => {
    const raiz = document.documentElement;
    if (!raiz.classList.contains('anima')) return;

    const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
    let impulso = 0; // sobe com a velocidade da rolagem e acelera os raios

    /* ---------- raios de luz em canvas ---------- */

    // Curvas de Bézier num quadro de 1440x800: [x0,y0, x1,y1, x2,y2, x3,y3, espessura, brilho]
    const CURVAS = {
        palco: [
            [-40, 640, 330, 830, 900, 800, 1500, 420, 2.2, 1],
            [-40, 690, 380, 850, 980, 800, 1500, 500, 1.2, .65],
            [-40, 610, 300, 860, 960, 760, 1500, 330, 1, .4],
            [620, -20, 900, 130, 1220, 150, 1500, 40, 1.3, .7],
            [700, -30, 960, 90, 1240, 110, 1500, -10, 1, .45],
        ],
        capa: [
            [-40, 720, 420, 830, 900, 760, 1500, 560, 2, .9],
            [-40, 760, 460, 850, 960, 790, 1500, 630, 1.1, .5],
            [760, -30, 980, 90, 1240, 120, 1500, 70, 1.2, .5],
        ],
        fim: [
            [-40, 420, 360, 860, 980, 820, 1500, 260, 2, .85],
            [-40, 500, 380, 880, 1020, 850, 1500, 380, 1.2, .55],
            [-40, 330, 330, 850, 960, 780, 1500, 130, 1, .35],
        ],
    };
    // Faróis em pixels da imagem cena.webp (1558x972): [x, y, tamanho, ordem em que acende]
    const FAROIS = [
        [315, 577, 1, 0], [605, 575, .7, 0], [300, 682, .6, 0],
        [755, 597, .9, 1], [1018, 594, .7, 1], [765, 684, .5, 1],
        [857, 433, .9, 2], [1060, 436, .8, 2],
        [1370, 370, .55, 3], [1440, 370, .55, 3],
        [1370, 618, 1.15, 4],
    ];
    const PONTOS = 96;

    function brilhoRedondo() {
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const x = c.getContext('2d');
        const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(.12, 'rgba(205,229,255,.75)');
        g.addColorStop(.4, 'rgba(80,155,255,.22)');
        g.addColorStop(1, 'rgba(30,100,240,0)');
        x.fillStyle = g;
        x.fillRect(0, 0, 128, 128);
        return c;
    }
    const brilho = brilhoRedondo();

    function raios(secao, curvas, cena) {
        const tela = document.createElement('canvas');
        tela.className = 'raios';
        tela.setAttribute('aria-hidden', 'true');
        secao.prepend(tela);
        const c = tela.getContext('2d');
        let w = 0, h = 0, esc = 1, dx = 0, dy = 0, tinta;
        const alvo = { x: 0, y: 0, f: 0 };
        const mao = { x: 0, y: 0, f: 0 };
        const pulsos = curvas.flatMap((k, i) => (i % 3 === 0 ? [0, .5] : [.3]).map((d) => ({ i, t: -d - i * .13, v: .16 + .05 * ((i * 7) % 3), n: .2 + .05 * (i % 2) })));

        function medir() {
            const r = secao.getBoundingClientRect();
            const d = Math.min(devicePixelRatio || 1, 1.5);
            w = r.width; h = r.height;
            tela.width = w * d; tela.height = h * d;
            c.setTransform(d, 0, 0, d, 0, 0);
            esc = Math.max(w / 1440, h / 800);
            dx = (w - 1440 * esc) / 2; dy = (h - 800 * esc) / 2;
            tinta = c.createLinearGradient(0, 0, w, 0);
            tinta.addColorStop(0, 'rgba(23,102,230,.05)');
            tinta.addColorStop(.6, 'rgba(63,146,255,.8)');
            tinta.addColorStop(1, 'rgba(207,229,255,1)');
        }

        function tracar(k, seg, ordem) {
            const pts = [];
            for (let n = 0; n <= PONTOS; n++) {
                const t = n / PONTOS, u = 1 - t;
                const a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
                const x = (a * k[0] + b * k[2] + d * k[4] + e * k[6]) * esc + dx;
                let y = (a * k[1] + b * k[3] + d * k[5] + e * k[7]) * esc + dy;
                y += Math.sin(seg * .7 + t * 4 + ordem) * 5 * esc;
                if (mao.f > .01) { // o raio se curva na direção do mouse
                    const g = Math.exp(-(((x - mao.x) / 230) ** 2)) * Math.exp(-(((y - mao.y) / 260) ** 2));
                    y += (mao.y - y) * g * .45 * mao.f;
                }
                pts.push(x, y);
            }
            return pts;
        }

        function linha(pts, de, ate) {
            c.beginPath();
            c.moveTo(pts[de * 2], pts[de * 2 + 1]);
            for (let n = de + 1; n <= ate; n++) c.lineTo(pts[n * 2], pts[n * 2 + 1]);
            c.stroke();
        }

        let inicio = 0, antes = 0, visivel = false, pedido = 0;
        function quadro(agora) {
            pedido = 0;
            if (!visivel) return;
            inicio ||= agora;
            const seg = (agora - inicio) / 1000;
            const dt = Math.min(.05, (agora - (antes || agora)) / 1000);
            antes = agora;
            for (const q of ['x', 'y', 'f']) mao[q] += (alvo[q] - mao[q]) * Math.min(1, dt * 6);

            c.clearRect(0, 0, w, h);
            c.globalCompositeOperation = 'lighter';
            c.lineCap = 'round';
            const linhas = curvas.map((k, i) => tracar(k, seg, i));

            linhas.forEach((pts, i) => {
                const chega = limitar((seg - .1 - i * .14) / 1.3);
                const ate = Math.round((1 - (1 - chega) ** 3) * PONTOS);
                if (!ate) return;
                const [esp, luz] = curvas[i].slice(8);
                c.strokeStyle = tinta;
                for (const [l, a] of [[esp * 9, .07], [esp * 4, .13], [esp, .62]]) {
                    c.globalAlpha = a * luz;
                    c.lineWidth = l;
                    linha(pts, 0, ate);
                }
                if (chega < 1) {
                    c.globalAlpha = luz;
                    c.drawImage(brilho, pts[ate * 2] - 60, pts[ate * 2 + 1] - 60, 120, 120);
                }
            });

            for (const p of pulsos) { // luzes correndo, como carros em longa exposição
                if (seg > 1) p.t += dt * p.v * (1 + impulso * 5);
                if (p.t > 1 + p.n) p.t = -.1 - Math.random() * .5;
                const cauda = p.n * (1 + impulso);
                const [esp, luz] = curvas[p.i].slice(8);
                const a0 = Math.max(0, Math.floor((p.t - cauda) * PONTOS));
                const a1 = Math.min(PONTOS, Math.ceil(p.t * PONTOS));
                c.strokeStyle = '#d8eaff';
                c.lineCap = 'butt'; // pontas redondas somariam luz nas emendas
                for (let n = a0; n < a1; n++) {
                    const f = limitar(1 - (p.t - n / PONTOS) / cauda) ** 2 * luz;
                    c.globalAlpha = f * .28; c.lineWidth = esp * 5; linha(linhas[p.i], n, n + 1);
                    c.globalAlpha = f; c.lineWidth = esp * 1.5; linha(linhas[p.i], n, n + 1);
                }
                if (p.t > 0 && p.t < 1) {
                    const n = Math.floor(p.t * PONTOS), r = 26 * luz + 10;
                    c.globalAlpha = .8 * luz;
                    c.drawImage(brilho, linhas[p.i][n * 2] - r, linhas[p.i][n * 2 + 1] - r, r * 2, r * 2);
                }
            }

            if (cena && cena.naturalWidth) {
                const s = secao.getBoundingClientRect(), r = cena.getBoundingClientRect();
                const z = Math.max(r.width / 1558, r.height / 972);
                const ox = r.left - s.left + (r.width - 1558 * z) / 2, oy = r.top - s.top + (r.height - 972 * z) / 2;
                for (const [x, y, tam, ordem] of FAROIS) {
                    const t = seg - .7 - ordem * .24;
                    if (t < 0) continue;
                    const pisca = t < .3 ? (Math.floor(t * 20) % 2 ? .25 : 1) : 1;
                    const estouro = 1 + 1.6 * Math.exp(-t * 3.2);
                    const vivo = .5 + .06 * Math.sin(seg * 1.6 + ordem * 2) + impulso * .35;
                    const raio = 95 * tam * z * estouro;
                    const px = ox + x * z, py = oy + y * z;
                    c.globalAlpha = limitar(vivo * pisca * estouro);
                    c.drawImage(brilho, px - raio, py - raio, raio * 2, raio * 2);
                    c.globalAlpha *= .5; // risco horizontal da lente
                    c.drawImage(brilho, px - raio * 2.6, py - raio * .07, raio * 5.2, raio * .14);
                }
            }
            c.globalAlpha = 1;
            pedido = requestAnimationFrame(quadro);
        }

        new ResizeObserver(medir).observe(secao);
        new IntersectionObserver(([e]) => {
            visivel = e.isIntersecting;
            antes = 0;
            if (visivel && !pedido) pedido = requestAnimationFrame(quadro);
        }).observe(secao);

        if (mouse) {
            secao.addEventListener('pointermove', (e) => {
                const r = secao.getBoundingClientRect();
                alvo.x = e.clientX - r.left; alvo.y = e.clientY - r.top; alvo.f = 1;
                if (mao.f < .02) { mao.x = alvo.x; mao.y = alvo.y; }
                secao.style.setProperty('--px', (alvo.x / r.width - .5).toFixed(3));
                secao.style.setProperty('--py', (alvo.y / r.height - .5).toFixed(3));
            });
            secao.addEventListener('pointerleave', () => {
                alvo.f = 0;
                secao.style.setProperty('--px', 0);
                secao.style.setProperty('--py', 0);
            });
        }
    }

    /* ---------- título da abertura, palavra por palavra ---------- */

    function separarPalavras(titulo) {
        let ordem = 0;
        for (const no of [...titulo.childNodes]) {
            if (no.nodeType !== Node.TEXT_NODE) continue;
            const partes = no.textContent.split(/(\s+)/).map((p) => {
                if (!p.trim()) return p;
                const s = document.createElement('span');
                s.className = 'pal';
                s.style.setProperty('--i', ordem++);
                s.textContent = p;
                return s;
            });
            no.replaceWith(...partes);
        }
        titulo.style.setProperty('--n', ordem);
    }

    /* ---------- galeria que anda de lado com a rolagem ---------- */

    function galeria(secao) {
        const trilho = secao.querySelector('.trilho');
        const larga = matchMedia('(min-width: 62.01rem) and (min-height: 36rem)');
        let folga = 0;

        function medir() {
            secao.classList.toggle('presa', larga.matches);
            folga = larga.matches ? trilho.scrollWidth - trilho.clientWidth : 0;
            secao.style.height = folga ? `${innerHeight + folga}px` : '';
            if (folga) trilho.removeAttribute('tabindex'); else trilho.tabIndex = 0;
        }
        medir();
        addEventListener('resize', medir);

        secao.querySelectorAll('.setas button').forEach((b, i) => b.addEventListener('click', (e) => {
            if (!folga) return; // sem prender, valem as setas de site.js
            e.stopImmediatePropagation();
            scrollBy({ top: (i ? 1 : -1) * (trilho.querySelector('figure').offsetWidth + 16) * 2, behavior: 'smooth' });
        }, true));

        return () => {
            if (!folga) return;
            const p = limitar(-secao.getBoundingClientRect().top / folga);
            trilho.scrollLeft = p * folga;
            secao.style.setProperty('--p', p.toFixed(4));
        };
    }

    /* ---------- cartões que inclinam e acendem sob o mouse ---------- */

    function inclinar(cartao) {
        cartao.addEventListener('pointermove', (e) => {
            const r = cartao.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
            cartao.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
            cartao.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
            cartao.style.setProperty('--ry', `${((x - .5) * 7).toFixed(2)}deg`);
            cartao.style.setProperty('--rx', `${((.5 - y) * 7).toFixed(2)}deg`);
        });
        cartao.addEventListener('pointerleave', () => {
            cartao.style.setProperty('--rx', '0deg');
            cartao.style.setProperty('--ry', '0deg');
        });
    }

    function contarAnos(el) {
        const total = parseInt(el.textContent, 10);
        const inicio = performance.now();
        (function passo(agora) {
            const t = limitar((agora - inicio) / 1500);
            const n = Math.max(1, Math.round((1 - (1 - t) ** 3) * total));
            el.textContent = `${n} ${n === 1 ? 'ano' : 'anos'}`;
            if (t < 1) requestAnimationFrame(passo);
        })(inicio);
    }

    document.addEventListener('DOMContentLoaded', () => {
        for (const nome of Object.keys(CURVAS)) {
            const secao = document.querySelector(`.${nome}`);
            if (secao) raios(secao, CURVAS[nome], secao.querySelector('.cena'));
        }
        document.querySelectorAll('main h1').forEach(separarPalavras);

        // Entra em cena uma vez só, quando chega na tela (ou já ficou para trás). Medido pela
        // caixa do elemento: o IntersectionObserver desconta o clip-path e perderia os títulos.
        let espera = [...document.querySelectorAll('h2, .anos, .passos li, .faixa ul, .sim, .falas figure')];
        function revelar() {
            if (!espera.length) return;
            const linha = innerHeight * .88;
            const chegou = espera.filter((el) => el.getBoundingClientRect().top < linha);
            if (!chegou.length) return;
            espera = espera.filter((el) => !chegou.includes(el));
            for (const el of chegou) {
                el.classList.add('viu');
                if (el.matches('.anos')) contarAnos(el);
            }
        }

        if (mouse) document.querySelectorAll('.serv a').forEach(inclinar);

        const sim = document.querySelector('.sim');
        if (sim) {
            const balao = sim.querySelector('.balao');
            sim.addEventListener('change', () => {
                balao.animate([{ transform: 'scale(.94)', opacity: .5 }, { transform: 'scale(1.02)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
                sim.classList.remove('viu');
                void sim.offsetWidth; // reinicia a luz que corre na borda
                sim.classList.add('viu');
            });
        }

        const entregas = document.querySelector('.entregas');
        const andar = entregas ? galeria(entregas) : () => {};
        const palco = document.querySelector('.palco, .capa');
        const fotos = [...document.querySelectorAll('.serv a')];
        let topo = scrollY, marcado = false;

        function rolar() {
            marcado = false;
            const y = scrollY, alto = innerHeight;
            impulso = limitar(impulso + Math.abs(y - topo) / 900);
            topo = y;
            raiz.style.setProperty('--rolagem', limitar(y / (raiz.scrollHeight - alto || 1)).toFixed(4));
            if (palco) palco.style.setProperty('--sai', limitar(y / palco.offsetHeight).toFixed(4));
            for (const f of fotos) {
                const r = f.getBoundingClientRect();
                if (r.bottom > -100 && r.top < alto + 100) f.style.setProperty('--v', limitar((r.top + r.height / 2) / alto - .5, -1, 1).toFixed(4));
            }
            andar();
            revelar();
        }
        const marcar = () => { if (!marcado) { marcado = true; requestAnimationFrame(rolar); } };
        addEventListener('scroll', marcar, { passive: true });
        new ResizeObserver(marcar).observe(document.body);
        addEventListener('resize', marcar);
        rolar();
        impulso = 0;
        setInterval(() => { impulso = impulso < .01 ? 0 : impulso * .82; }, 60);
    });
})();
