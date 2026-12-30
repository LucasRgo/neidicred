// Contato só pelo WhatsApp: se o visitante preencheu a calculadora da página,
// a simulação vai junto na mensagem.
document.addEventListener('DOMContentLoaded', function() {
    const button = document.getElementById('whatsapp-contact');
    if (!button) return;

    const baseUrl = new URL(button.href);
    const baseText = baseUrl.searchParams.get('text');

    button.addEventListener('click', function() {
        const text = [baseText].concat(simulationLines()).join('\n');
        button.href = baseUrl.origin + baseUrl.pathname + '?text=' + encodeURIComponent(text);
    });
});

function simulationLines() {
    const model = document.getElementById('model');
    const months = document.getElementById('months');
    if (!model || !months || !model.value || !months.value) return [];

    // O label fica ao lado do campo; o atributo "for" nem sempre bate com o id.
    const label = (input) => input.parentElement.querySelector('label').textContent.trim();
    const lines = ['', 'Minha simulação:'];

    const plan = document.querySelector('input[name="lance-type"]:checked');
    if (plan) lines.push(`Plano: ${label(plan)}`);

    lines.push(`${label(model)} ${model.selectedOptions[0].textContent.trim()}`);
    lines.push(`Meses: ${months.value}`);
    lines.push(document.getElementById('parcel-value').textContent.trim());

    const lance = parseFloat(document.getElementById('lance').value);
    if (lance > 0) {
        lines.push(`Lance: R$ ${lance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
        const option = document.querySelector('input[name="lance-option"]:checked');
        if (option) lines.push(`Uso do lance: ${label(option)}`);
    }
    return lines;
}
