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
});

// Monta a mensagem do WhatsApp com o modelo da moto ou o valor da carta.
function iniciarPedido(raiz) {
    const form = raiz.querySelector('form');
    const campo = (nome) => raiz.querySelector(`[data-campo="${nome}"]`);
    const artigo = { carro: 'consórcio de carro', imovel: 'consórcio de imóvel' };

    function mostrar() {
        const tipo = new FormData(form).get('tipo') || raiz.dataset.tipo;
        const moto = tipo === 'moto';
        const outro = moto && form.modelo.value === 'outro';
        campo('moto').hidden = !moto;
        campo('outro').hidden = !outro;
        campo('carta').hidden = moto;
        form.valor.placeholder = tipo === 'imovel' ? '200.000' : '60.000';

        let texto;
        if (moto) {
            const modelo = outro ? form.outro.value.trim() : form.modelo.value;
            texto = `Olá! Vim pelo site e quero uma simulação de consórcio Honda${modelo ? ` para a ${modelo}` : ''}.`;
        } else {
            texto = `Olá! Vim pelo site e quero uma simulação de ${artigo[tipo]}${form.valor.value ? ` com carta de R$ ${form.valor.value}` : ''}.`;
        }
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
