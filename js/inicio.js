'use strict';
// Início da página.
// Faz parte da Ficha Shinobi: todos os arquivos em js/ compartilham as mesmas
// variáveis e funções globais (carregados em ordem pelo index.html).

// Inicia o login e prepara a página depois de todos os arquivos carregarem.
startAuthListener();

// ================= INITIALIZATION =================
window.addEventListener('DOMContentLoaded', async () => {
    renderSkillsInputs();
    renderNinjaArts();
    setElement('', '');
    calculateVitals();
    document.getElementById('current-pv').value = document.getElementById('max-pv').innerText;
    document.getElementById('current-pp').value = document.getElementById('max-pp').innerText;
    renderStatusEffects();
    renderRollHistory();
    renderInventory();
    renderJutsus();
    renderTalents();
    validateAttributes();
    validateSkills();
    updateVitalProgressBars();
    // Espera saber se é o Mestre (para abrir o painel ao vivo).
    await authReady;
    restoreLocalDraft();
    loadGlobalSettings();
    if (isMasterSession) masterLoadAllCloud(true);
});
