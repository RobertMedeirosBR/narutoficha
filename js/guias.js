'use strict';
// Janela "Regras do Sistema": mostra as regras de data.js > systemRules.

window.toggleRulesModal = function() {
    const modal = document.getElementById('rules-modal');
    const opening = modal.classList.contains('hidden');
    if (opening) {
        document.getElementById('rules-content').innerHTML = window.systemRules.map(r => `
            <section class="space-y-1.5">
                <h4 class="rules-title">${escapeHtml(r.title)}</h4>
                ${r.text.split('\n\n').map(p => `<p class="text-sm leading-relaxed">${escapeHtml(p)}</p>`).join('')}
            </section>
        `).join('');
    }
    modal.classList.toggle('hidden', !opening);
};

document.addEventListener('keydown', e => {
    const modal = document.getElementById('rules-modal');
    if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) toggleRulesModal();
});
