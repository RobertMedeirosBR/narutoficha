'use strict';
// Ler/escrever a ficha, importar/exportar JSON, limpar ficha e lista de fichas do Mestre.
// Faz parte da Ficha Shinobi: todos os arquivos em js/ compartilham as mesmas
// variáveis e funções globais (carregados em ordem pelo index.html).

// ================= SERIALIZATION, JSON IMPORT/EXPORT & MASTER RENDER =================
function getCharacterData() {
    let skillsData = {};
    for (const skills of Object.values(window.skillsConfig)) {
        skills.forEach(skill => {
            const safeId = getSafeSkillId(skill);
            const input = document.getElementById(safeId);
            skillsData[safeId] = input ? parseInt(input.value, 10) || 0 : 0;
        });
    }

    return {
        charName: document.getElementById('char-name').value,
        pinHash: window.currentPinHash || '', // só o hash; o PIN nunca é salvo
        playerName: document.getElementById('player-name').value,
        charClan: document.getElementById('char-clan').value,
        clanNoTalent: document.getElementById('clan-no-talent').checked,
        charPortrait: getPortraitUrl(),
        charElement: document.getElementById('char-element').value,
        elementSource: window.elementSource || '',
        currentPv: document.getElementById('current-pv').value,
        currentPp: document.getElementById('current-pp').value,
        statusEffects: window.activeStatusEffects,
        attrVigor: document.getElementById('attr-vigor').value,
        attrDestreza: document.getElementById('attr-destreza').value,
        attrMente: document.getElementById('attr-mente').value,
        attrDeterminacao: document.getElementById('attr-determinacao').value,
        skills: skillsData,
        ninjaArts: getNinjaArtsData(),
        jutsus: (window.jutsus || []).filter(j => j.name.trim() || j.desc.trim()),
        talents: (window.talents || []).filter(t => t.name.trim() || t.desc.trim() || t.cost),
        rollHistory: window.rollHistory,
        inventoryItems: window.inventoryItems.filter(i => i.name.trim() || i.desc.trim()),
        inventory: document.getElementById('char-inventory').value,
        notes: document.getElementById('char-notes').value
    };
}

function loadCharacterData(data) {
    if (!data) return;
    document.getElementById('char-name').value = data.charName || '';
    window.currentPinHash = typeof data.pinHash === 'string' ? data.pinHash : '';
    document.getElementById('player-name').value = data.playerName || '';
    document.getElementById('char-clan').value = data.charClan || '';
    document.getElementById('clan-no-talent').checked = !!data.clanNoTalent;
    setPortraitSource(data.charPortrait || '');
    setElement(data.charElement || '', data.elementSource || '');

    document.getElementById('attr-vigor').value = data.attrVigor !== undefined ? data.attrVigor : '1';
    document.getElementById('attr-destreza').value = data.attrDestreza !== undefined ? data.attrDestreza : '1';
    document.getElementById('attr-mente').value = data.attrMente !== undefined ? data.attrMente : '1';
    document.getElementById('attr-determinacao').value = data.attrDeterminacao !== undefined ? data.attrDeterminacao : '1';

    // Perícias antes dos vitais: Vida usa Fortitude e Chakra usa a perícia Chakra.
    renderSkillsInputs();
    if (data.skills) {
        for (const [sId, sVal] of Object.entries(data.skills)) {
            const input = document.getElementById(sId);
            if (input) input.value = sVal;
        }
    }
    setNinjaArtsData(data.ninjaArts);
    calculateVitals();

    document.getElementById('current-pv').value = data.currentPv !== undefined ? data.currentPv : document.getElementById('max-pv').innerText;
    document.getElementById('current-pp').value = data.currentPp !== undefined ? data.currentPp : document.getElementById('max-pp').innerText;

    window.activeStatusEffects = Array.isArray(data.statusEffects) ? data.statusEffects : [];
    renderStatusEffects();

    window.rollHistory = Array.isArray(data.rollHistory) ? data.rollHistory.slice(0, ROLL_HISTORY_LIMIT) : [];
    renderRollHistory();

    window.inventoryItems = Array.isArray(data.inventoryItems)
        ? data.inventoryItems.map(normalizeInventoryItem)
        : inventoryFromLegacyText(data.inventory);
    renderInventory();
    syncInventoryMirror();
    window.jutsus = Array.isArray(data.jutsus) ? data.jutsus.map(normalizeJutsu) : [];
    renderJutsus();
    window.talents = Array.isArray(data.talents) ? data.talents.map(normalizeTalent) : [];
    renderTalents();
    document.getElementById('char-notes').value = data.notes || '';

    validateAttributes();
    validateSkills();
    updateVitalProgressBars();
}

function renderMasterPlayersList() {
    const listDiv = document.getElementById('master-players-list');
    if (!window.importedPlayers || window.importedPlayers.length === 0) {
        listDiv.innerHTML = '<p class="text-zinc-500 text-sm italic">Nenhuma ficha encontrada na nuvem.</p>';
        return;
    }

    listDiv.innerHTML = '';
    // IDs antigos com caracteres perigosos (aspas, <, >) não são mostrados: iriam parar dentro de onclick.
    window.importedPlayers.filter(p => isValidCharId(p.firestoreId)).forEach(p => {
        const { maxPv, maxPp } = maxVitalsOfSavedCharacter(p);
        const curPv = p.currentPv !== undefined ? p.currentPv : maxPv;
        const curPp = p.currentPp !== undefined ? p.currentPp : maxPp;
        const stepId = `step-${p.firestoreId}`;
        const statusInputId = `master-st-${p.firestoreId}`;
        const talentsUsed = Array.isArray(p.talents) ? p.talents.reduce((s, t) => s + (parseInt(t.cost, 10) || 0), 0) : 0;

        const statusTags = Array.isArray(p.statusEffects) && p.statusEffects.length > 0
            ? p.statusEffects.map((s, idx) => `
                <span class="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] border border-zinc-700 bg-zinc-900 rounded text-white">
                    ${escapeHtml(s)}
                    <button type="button" onclick="masterRemoveStatusFromPlayer('${p.firestoreId}', ${idx})" class="text-red-400 hover:text-white font-bold">✕</button>
                </span>
            `).join(' ')
            : '<span class="text-[11px] text-zinc-600 italic">Sem condições ativas</span>';

        const card = document.createElement('div');
        card.className = 'border border-zinc-800 p-4 rounded bg-black space-y-3';
        card.innerHTML = `
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-zinc-900 pb-2">
                <div class="flex items-center gap-3 min-w-0">
                ${isImageSource(p.charPortrait) ? `<img ${imgSrcAttr(p.charPortrait)} alt="" class="w-10 h-12 object-cover border border-zinc-800 shrink-0" onerror="this.remove()">` : ''}
                <div class="min-w-0">
                    <p class="font-bold text-white text-base">${escapeHtml(p.charName || 'Sem Nome')} <span class="text-xs text-zinc-400 font-normal">• ID: ${escapeHtml(p.firestoreId)}</span></p>
                    <p class="text-xs text-zinc-400 flex flex-wrap items-center gap-x-1">Jogador: ${escapeHtml(p.playerName || 'N/A')} | Clã: ${escapeHtml(p.charClan || '—')} | ${p.charElement ? icon(p.charElement, 12) + ' ' + escapeHtml(p.charElement) : 'sem elemento'} | Talentos: ${talentsUsed}/${window.talentPointsStart}</p>
                </div>
                </div>
                <div class="flex flex-wrap gap-2 w-full sm:w-auto">
                    <button type="button" onclick="fetchAndLoadCharacterById('${p.firestoreId}', 'player')" class="flex-1 sm:flex-none px-3 py-1 text-xs uppercase tracking-wider border border-zinc-600 bg-zinc-900 hover:border-white rounded font-bold">Ficha</button>
                    <button type="button" onclick="fetchAndLoadCharacterById('${p.firestoreId}', 'jutsus')" class="flex-1 sm:flex-none px-3 py-1 text-xs uppercase tracking-wider border border-zinc-600 bg-zinc-900 hover:border-white rounded font-bold">Jutsus</button>
                    <button type="button" onclick="masterDeleteCharacter('${p.firestoreId}')" class="px-3 py-1 text-xs uppercase tracking-wider border border-red-900 text-red-400 bg-red-950/40 hover:bg-red-950 rounded font-bold">Apagar</button>
                </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap gap-1 items-center">
                    <span class="text-[10px] uppercase text-zinc-500 mr-1">Condições:</span>
                    ${statusTags}
                </div>
                <form class="flex gap-1" onsubmit="event.preventDefault(); masterAddStatusToPlayer('${p.firestoreId}', '${statusInputId}');">
                    <input type="text" id="${statusInputId}" maxlength="40" placeholder="+ Condição..." class="text-xs p-1 w-32">
                    <button type="submit" class="px-2 py-1 text-xs border border-zinc-700 hover:border-white rounded font-bold">OK</button>
                </form>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center pt-1">
                <div class="border border-zinc-900 p-2 rounded flex justify-between items-center">
                    <span class="text-xs text-red-400 font-bold uppercase">Vida: ${escapeHtml(String(curPv))}/${maxPv}</span>
                    <div class="flex gap-1">
                        <button type="button" onclick="masterQuickAdjustVitals('${p.firestoreId}', 'currentPv', -(parseInt(document.getElementById('${stepId}').value,10)||1))" class="px-2 py-1 text-xs border border-red-900 text-red-300 hover:bg-red-950 rounded font-bold">−</button>
                        <button type="button" onclick="masterQuickAdjustVitals('${p.firestoreId}', 'currentPv', (parseInt(document.getElementById('${stepId}').value,10)||1))" class="px-2 py-1 text-xs border border-green-900 text-green-300 hover:bg-green-950 rounded font-bold">+</button>
                    </div>
                </div>
                <div class="border border-zinc-900 p-2 rounded flex justify-between items-center">
                    <span class="text-xs text-blue-400 font-bold uppercase">Chakra: ${escapeHtml(String(curPp))}/${maxPp}</span>
                    <div class="flex gap-1">
                        <button type="button" onclick="masterQuickAdjustVitals('${p.firestoreId}', 'currentPp', -(parseInt(document.getElementById('${stepId}').value,10)||1))" class="px-2 py-1 text-xs border border-blue-900 text-blue-300 hover:bg-blue-950 rounded font-bold">−</button>
                        <button type="button" onclick="masterQuickAdjustVitals('${p.firestoreId}', 'currentPp', (parseInt(document.getElementById('${stepId}').value,10)||1))" class="px-2 py-1 text-xs border border-zinc-700 text-zinc-200 hover:border-white rounded font-bold">+</button>
                    </div>
                </div>
                <div class="flex items-center gap-1.5 justify-end">
                    <label class="text-[10px] uppercase text-zinc-400">Valor:</label>
                    <input type="number" id="${stepId}" value="10" min="1" class="w-16 p-1 text-center text-xs border rounded">
                </div>
            </div>
        `;
        listDiv.appendChild(card);
    });
}

function renderMasterRollLogs(logs) {
    const container = document.getElementById('master-roll-logs');
    if (!container) return;
    if (!logs || logs.length === 0) {
        container.innerHTML = '<p class="text-zinc-500 text-xs italic">Nenhuma rolagem registrada ainda.</p>';
        return;
    }
    container.innerHTML = '';
    logs.forEach(log => {
        const date = log.timestamp ? new Date(log.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '';
        const isHighlight = String(log.type || '').includes('CRÍTICO') || String(log.type || '').includes('QUEBRA');
        const div = document.createElement('div');
        div.className = `border-b border-zinc-900 pb-2 text-xs space-y-0.5 ${isHighlight ? 'bg-amber-950/20 p-1.5 rounded border border-amber-800/50' : ''}`;
        div.innerHTML = `
            <div class="flex justify-between text-zinc-400">
                <strong class="text-white">${escapeHtml(log.charName || 'Jogador')}</strong>
                <span>${date}</span>
            </div>
            <div class="text-zinc-300">
                <span class="uppercase text-[10px] px-1.5 py-0.5 ${isHighlight ? 'bg-amber-900/60 border-amber-500 text-amber-200' : 'bg-zinc-900 border-zinc-700'} border rounded mr-1">${escapeHtml(log.type || 'Rolagem')}</span>
                <strong>${escapeHtml(log.title || '')}</strong>
            </div>
            <div class="text-zinc-400 text-[11px]">${escapeHtml(log.details || '')}</div>
        `;
        container.appendChild(div);
    });
}

window.exportJSON = function() {
    const data = getCharacterData();
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", (data.charName || 'ficha') + ".json");
    dlAnchorElem.click();
    showToast("Arquivo JSON exportado!", "info");
};

window.triggerImportJSON = function() {
    document.getElementById('json-import-input').click();
};

window.handleImportJSON = function(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const imported = JSON.parse(e.target.result);
            loadCharacterData(imported);
            markDirtyAndSave();
            showToast("Ficha importada do arquivo JSON!", "success");
        } catch (err) {
            console.error(err);
            showToast("Arquivo JSON inválido.", "error");
        }
        event.target.value = '';
    };
    reader.readAsText(file);
};

window.resetData = async function(skipConfirm = false) {
    const ok = skipConfirm ? true : await askConfirm("Tem certeza que quer limpar todos os campos da ficha?");
    if (ok) {
        if (charRealtimeUnsubscribe) {
            charRealtimeUnsubscribe();
            charRealtimeUnsubscribe = null;
        }
        const indicator = document.getElementById('live-sync-indicator');
        if (indicator) {
            indicator.classList.add('hidden');
            indicator.classList.remove('flex');
        }

        document.querySelectorAll('input[type="text"], input[type="number"], textarea').forEach(el => {
            // O ID também é limpo: senão o salvamento automático gravaria a ficha vazia por cima da da nuvem.
            if (!['master-email', 'master-pass', 'master-search-id', 'master-max-attr', 'master-max-skill'].includes(el.id)) {
                el.value = '';
            }
        });
        document.getElementById('attr-vigor').value = '1';
        document.getElementById('attr-destreza').value = '1';
        document.getElementById('attr-mente').value = '1';
        document.getElementById('attr-determinacao').value = '1';
        document.getElementById('clan-no-talent').checked = false;
        window.activeStatusEffects = [];
        // Ficha nova: sem PIN e sem ligação a nenhuma ficha da nuvem.
        window.currentPinHash = '';
        window.cloudLinkedId = '';
        setPortraitSource('');
        setElement('', '');
        document.getElementById('portrait-upload-status').textContent = '';
        window.rollHistory = [];
        renderRollHistory();
        window.inventoryItems = [];
        renderInventory();
        window.jutsus = [];
        renderJutsus();
        window.talents = [];
        renderTalents();
        localStorage.removeItem('naruto_rpg_draft');
        renderSkillsInputs();
        setNinjaArtsData({});
        renderStatusEffects();
        calculateVitals();
        document.getElementById('current-pv').value = document.getElementById('max-pv').innerText;
        document.getElementById('current-pp').value = document.getElementById('max-pp').innerText;
        validateAttributes();
        validateSkills();
        updateVitalProgressBars();
        updatePinUI();
        if (!skipConfirm) showToast("Campos limpos!", "info");
    }
};
