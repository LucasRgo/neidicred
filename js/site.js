document.documentElement.classList.add('js');
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('anima');

document.addEventListener('DOMContentLoaded', () => {
    const botao = document.querySelector('.abre');
    const menu = document.querySelector('.menu');
    botao.addEventListener('click', () => {
        const aberto = menu.classList.toggle('aberto');
        botao.setAttribute('aria-expanded', aberto);
    });
    const sim = document.querySelector('.sim');
    if (sim) iniciarPedido(sim);

    // O botão flutuante sai da frente enquanto houver botões de ação na tela.
    const fixo = document.querySelector('.zap-fixo');
    const naTela = new Set();
    const olho = new IntersectionObserver((lista) => {
        lista.forEach((e) => naTela[e.isIntersecting ? 'add' : 'delete'](e.target));
        fixo.classList.toggle('oculto', naTela.size > 0);
    });
    document.querySelectorAll('.acoes, .res .bt').forEach((el) => olho.observe(el));
});

// Monta a mensagem do WhatsApp com o que a pessoa quer, como quer pagar e o modelo ou valor.
function iniciarPedido(raiz) {
    const form = raiz.querySelector('form');
    const campo = (nome) => raiz.querySelector(`[data-campo="${nome}"]`);
    const BENS = {
        carro: { nome: 'carro', garantia: 'veículo', exemplo: '60.000' },
        imovel: { nome: 'imóvel', garantia: 'imóvel', exemplo: '200.000' },
    };

    function mensagemMoto(forma, modelo) {
        const moto = modelo ? `a Honda ${modelo}` : 'uma Honda 0 km';
        if (forma === 'avista') return `quero comprar ${moto} à vista`;
        if (forma === 'cartao') return `quero comprar ${moto} parcelando no cartão de crédito`;
        return `quero uma simulação de ${forma === 'financiamento' ? 'financiamento' : 'consórcio'} para ${moto}`;
    }

    function mensagemCarta(forma, bem, valor) {
        const quanto = valor && `R$ ${valor}`;
        if (forma === 'garantia') return `quero uma simulação de crédito com meu ${bem.garantia} como garantia${quanto && `, no valor de ${quanto}`}`;
        if (forma === 'financiamento') return `quero uma simulação de financiamento de ${bem.nome}${quanto && ` no valor de ${quanto}`}`;
        return `quero uma simulação de consórcio de ${bem.nome}${quanto && ` com carta de ${quanto}`}`;
    }

    function mostrar() {
        const dados = new FormData(form);
        const tipo = dados.get('tipo') || raiz.dataset.tipo;
        const forma = dados.get(`forma-${tipo}`);
        const moto = tipo === 'moto';
        const outro = moto && form.modelo.value === 'outro';
        raiz.querySelectorAll('[data-formas]').forEach((f) => { f.hidden = f.dataset.formas !== tipo; });
        campo('moto').hidden = !moto;
        campo('outro').hidden = !outro;
        campo('carta').hidden = moto;

        let pedido;
        if (moto) {
            pedido = mensagemMoto(forma, outro ? form.outro.value.trim() : form.modelo.value);
        } else {
            const bem = BENS[tipo];
            form.valor.placeholder = bem.exemplo;
            raiz.querySelector('[data-rotulo]').textContent = {
                garantia: 'De quanto você precisa?',
                financiamento: `Qual o valor do ${bem.nome}?`,
            }[forma] || 'Qual o valor da carta?';
            pedido = mensagemCarta(forma, bem, form.valor.value);
        }
        const texto = `Olá! Vim pelo site e ${pedido}.`;
        raiz.querySelector('[data-texto]').textContent = texto;
        raiz.querySelector('[data-zap]').href = 'https://wa.me/5563984152652?text=' + encodeURIComponent(texto);
    }

    form.addEventListener('submit', (e) => { e.preventDefault(); raiz.querySelector('[data-zap]').click(); });
    form.addEventListener('input', (e) => {
        if (e.target.name === 'valor') {
            const n = e.target.value.replace(/\D/g, '').slice(0, 8);
            e.target.value = n ? Number(n).toLocaleString('pt-BR') : '';
        }
        mostrar();
    });
    mostrar();
}

document.addEventListener('DOMContentLoaded', () => {
    const trilho = document.querySelector('.trilho');
    document.querySelectorAll('.setas button').forEach((b, i) => b.addEventListener('click', () => {
        const passo = trilho.querySelector('figure').offsetWidth + 16;
        trilho.scrollBy({ left: (i ? 1 : -1) * passo * 2, behavior: 'smooth' });
    }));
});
