document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {
    const botao = document.querySelector('.abre');
    const menu = document.querySelector('.menu');
    botao.addEventListener('click', () => {
        const aberto = menu.classList.toggle('aberto');
        botao.setAttribute('aria-expanded', aberto);
    });
    const sim = document.querySelector('.sim');
    if (sim) iniciarSimulador(sim);
});

const reais = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const PLANOS = {
    normal: { nome: 'Sem lance embutido', embutido: 0 },
    embutido30: { nome: 'Embutido de 30%', embutido: 0.3 },
    embutido50: { nome: 'Embutido de 50%', embutido: 0.5 },
};

// Mesmas regras de lance das calculadoras originais.
function calcular({ tipo, plano, bem, parcela, meses, lance, uso }) {
    const total = parcela * meses;
    lance = Math.min(Math.max(lance || 0, 0), total);
    const base = tipo === 'moto' ? total : bem;
    const percentual = PLANOS[plano].embutido * 100 + (lance / base) * 100;
    let nova = parcela;
    let restantes = meses;

    if (lance && uso === 'prazo') {
        restantes = meses - lance / parcela;
    } else if (lance && tipo === 'moto' && percentual >= 30) {
        // Honda: a parcela cai no máximo 30%; o que passar disso reduz o prazo.
        nova = parcela * 0.7;
        restantes = meses - meses * ((percentual - 30) / 100);
    } else if (lance) {
        nova = parcela - lance / meses;
    }
    return { total, lance, percentual, nova, restantes: Math.ceil(restantes - 1e-9), saldo: total - lance };
}

function iniciarSimulador(raiz) {
    const form = raiz.querySelector('form');
    const el = (nome) => raiz.querySelector(`[data-${nome}]`);
    const valor = (nome) => new FormData(form).get(nome);
    const opcoes = (nome, itens, marcado) => itens.map(([v, texto]) =>
        `<label><input type="radio" name="${nome}" value="${v}"${v === marcado ? ' checked' : ''}><span>${texto}</span></label>`).join('');
    const tipoAtual = () => valor('tipo') || raiz.dataset.tipo;
    const lista = () => TABELAS[tipoAtual()].planos[valor('plano') || 'normal'];

    function montarPlanos() {
        const planos = Object.keys(TABELAS[tipoAtual()].planos);
        el('planos').innerHTML = opcoes('plano', planos.map((p) => [p, PLANOS[p].nome]), 'normal');
        el('grupo-plano').hidden = planos.length < 2;
        el('rotulo-bem').textContent = tipoAtual() === 'moto' ? 'Qual moto?' : 'Valor da carta';
        montarBens();
    }

    function montarBens() {
        const antes = form.bem.selectedOptions[0]?.text;
        form.bem.innerHTML = lista().map(([b], i) => `<option value="${i}">${typeof b === 'number' ? reais(b) : b}</option>`).join('');
        const igual = [...form.bem.options].find((o) => o.text === antes);
        if (igual) igual.selected = true;
        montarMeses();
    }

    function montarMeses() {
        const antes = valor('meses');
        const prazos = Object.keys(lista()[form.bem.value][1]);
        el('meses').innerHTML = opcoes('meses', prazos.map((m) => [m, m]), prazos.includes(antes) ? antes : prazos.at(-1));
        mostrar();
    }

    function mostrar() {
        const tipo = tipoAtual();
        const plano = valor('plano');
        const [bem, parcelas] = lista()[form.bem.value];
        const meses = Number(valor('meses'));
        const parcela = parcelas[meses];
        const uso = valor('uso');
        const lance = Number(form.lance.value.replace(/\D/g, ''));
        const r = calcular({ tipo, plano, bem, parcela, meses, lance, uso });
        const nomeBem = typeof bem === 'number' ? reais(bem) : bem;

        el('grupo-uso').hidden = !r.lance;
        el('parcela').textContent = reais(r.nova);
        el('antes').textContent = r.lance && r.nova < parcela ? `Antes do lance: ${reais(parcela)}` : 'por mês';

        const linhas = [];
        if (PLANOS[plano].embutido) linhas.push(['Crédito que você recebe', reais(bem * (1 - PLANOS[plano].embutido))]);
        linhas.push([r.lance ? 'Parcelas após o lance' : 'Parcelas', r.restantes]);
        if (r.lance || PLANOS[plano].embutido) linhas.push(['Lance total', `${r.percentual.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`]);
        linhas.push([r.lance ? 'Saldo após o lance' : 'Total do plano', reais(r.saldo)]);
        el('linhas').innerHTML = linhas.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');

        const texto = [
            'Olá! Fiz uma simulação no site da Neidi Cred:',
            '',
            `${TABELAS[tipo].nome}: ${nomeBem}`,
            TABELAS[tipo].planos.embutido30 && `Plano: ${PLANOS[plano].nome}`,
            `Prazo: ${meses} meses`,
            `Parcela: ${reais(parcela)}`,
            r.lance && `Lance: ${reais(r.lance)} (${uso === 'prazo' ? 'para reduzir o prazo' : 'para reduzir a parcela'})`,
            r.lance && `Depois do lance: ${r.restantes}x de ${reais(r.nova)}`,
            '',
            'Pode me passar os valores atualizados?',
        ].filter((l) => l || l === '').join('\n');
        el('zap').href = 'https://wa.me/5563984152652?text=' + encodeURIComponent(texto);
    }

    form.addEventListener('submit', (e) => e.preventDefault());
    form.addEventListener('input', (e) => {
        if (e.target.name === 'lance') {
            const n = e.target.value.replace(/\D/g, '').slice(0, 7);
            e.target.value = n ? Number(n).toLocaleString('pt-BR') : '';
        }
        ({ tipo: montarPlanos, plano: montarBens, bem: montarMeses }[e.target.name] || mostrar)();
    });
    montarPlanos();
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.moto').forEach(iniciarGiro);

    const trilho = document.querySelector('.trilho');
    document.querySelectorAll('.setas button').forEach((b, i) => b.addEventListener('click', () => {
        const passo = trilho.querySelector('figure').offsetWidth + 16;
        trilho.scrollBy({ left: (i ? 1 : -1) * passo * 2, behavior: 'smooth' });
    }));
});

// A moto gira com a rolagem da página ou arrastando. Sem movimento, fica a primeira foto.
async function iniciarGiro(palco) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
    await new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));

    const total = Number(palco.dataset.giro);
    const quadros = await Promise.all(Array.from({ length: total }, async (_, i) => {
        const img = new Image();
        img.src = `img/giro/${String(i).padStart(2, '0')}.webp`;
        await img.decode();
        return img;
    })).catch(() => null);
    if (!quadros) return;

    const foto = palco.querySelector('img');
    const tela = Object.assign(document.createElement('canvas'), { width: 840, height: 900 });
    const ctx = tela.getContext('2d');
    ctx.drawImage(quadros[0], 0, 0);
    foto.after(tela);
    foto.style.visibility = 'hidden';

    let arrasto = 0;
    let atual = 0;
    let pintado = 0;
    let rodando = false;
    const alvo = () => {
        const rolagem = Math.min(scrollY / (innerHeight * 0.75), 1) * (total - 1);
        return Math.min(Math.max(rolagem + arrasto, 0), total - 1);
    };
    const quadro = () => {
        atual += (alvo() - atual) * 0.14;
        const n = Math.round(atual);
        if (n !== pintado) {
            ctx.clearRect(0, 0, 840, 900);
            ctx.drawImage(quadros[n], 0, 0);
            pintado = n;
        }
        rodando = Math.abs(alvo() - atual) > 0.3;
        if (rodando) requestAnimationFrame(quadro);
    };
    const acordar = () => {
        if (!rodando) { rodando = true; requestAnimationFrame(quadro); }
    };

    addEventListener('scroll', acordar, { passive: true });
    let x = null;
    palco.addEventListener('pointerdown', (e) => { x = e.clientX; palco.setPointerCapture(e.pointerId); });
    palco.addEventListener('pointermove', (e) => {
        if (x === null) return;
        const base = alvo() - arrasto;
        arrasto = Math.min(Math.max(arrasto - (e.clientX - x) / 7, -base), total - 1 - base);
        x = e.clientX;
        acordar();
    });
    ['pointerup', 'pointercancel'].forEach((t) => palco.addEventListener(t, () => { x = null; }));
    acordar();
}
