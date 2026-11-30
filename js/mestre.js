'use strict';
// Painel do Mestre: fichas ao vivo, iniciativa, inimigos e feed de rolagens.
// Faz parte da Ficha Shinobi: todos os arquivos em js/ compartilham as mesmas
// variáveis e funções globais (carregados em ordem pelo index.html).

// ================= MASTER FUNCTIONS & COMBAT TRACKER =================
window.masterLoadAllCloud = async function(silent = false) {
    await authReady;
    if (!requireMaster()) return;
    try {
        startMasterRealtimeFeed();
        subscribeMasterCombatState();

        const settingsRef = doc(db, "config", "settings");
        const settingsSnap = await getDoc(settingsRef);
        if (settingsSnap.exists()) {
            const sData = settingsSnap.data();
            // Remove a senha antiga em texto puro que ficava salva na nuvem.
            if (sData.masterPass !== undefined) {
                await updateDoc(settingsRef, { masterPass: deleteField() });
            }
            if (sData.maxAttr !== undefined) document.getElementById('master-max-attr').value = sData.maxAttr;
            if (sData.maxSkill !== undefined) document.getElementById('master-max-skill').value = sData.maxSkill;
        }

        if (masterPlayersUnsubscribe) masterPlayersUnsubscribe();
        masterPlayersUnsubscribe = onSnapshot(collection(db, "characters"), (querySnapshot) => {
            window.importedPlayers = [];
            querySnapshot.forEach((docSnap) => {
                let d = docSnap.data();
                d.firestoreId = docSnap.id;
                window.importedPlayers.push(d);
            });
            renderMasterPlayersList();
        }, (e) => console.error("Erro ao ouvir fichas dos jogadores:", e));

        if (!silent) showToast("Painel do Mestre autenticado e sincronizado em tempo real!", "success");
    } catch (e) {
        console.error(e);
        if (!silent) showToast("Erro ao carregar painel do mestre.", "error");
    }
};

function subscribeMasterCombatState() {
    if (combatStateUnsubscribe) return;
    const ref = doc(db, "config", "combat_state");
    combatStateUnsubscribe = onSnapshot(ref, (snap) => {
        // Eco das próprias gravações: a tela já está atualizada (e redesenhar tiraria o cursor do campo).
        if (snap.metadata.hasPendingWrites) return;
        if (snap.exists()) {
            const data = snap.data();
            if (data.initiativeState) window.initiativeState = data.initiativeState;
            if (Array.isArray(data.masterNpcs)) window.masterNpcs = data.masterNpcs;
            if (Array.isArray(data.bestiary)) window.masterBestiary = data.bestiary;
        }
        renderInitiativeList();
        renderMasterNpcsList();
        renderBestiary();
    }, (e) => console.error("Erro ao ouvir estado de combate:", e));
}

async function saveMasterCombatState() {
    if (!isMasterSession) return;
    try {
        await setDoc(doc(db, "config", "combat_state"), {
            initiativeState: window.initiativeState,
            masterNpcs: window.masterNpcs
        }, { merge: true });
    } catch (e) {
        console.error("Erro ao salvar estado de combate:", e);
    }
}

window.updateMasterSettings = async function() {
    if (!requireMaster()) return;
    const maxAttr = parseInt(document.getElementById('master-max-attr').value, 10) || 5;
    const maxSkill = parseInt(document.getElementById('master-max-skill').value, 10) || 20;

    try {
        await setDoc(doc(db, "config", "settings"), { maxAttr, maxSkill }, { merge: true });
        showToast("Limites globais atualizados para todos os jogadores!", "success");
    } catch (e) {
        console.error(e);
        showToast("Erro ao salvar limites.", "error");
    }
};

window.masterDeleteCharacter = async function(charId) {
    if (!requireMaster()) return;
    const ok = await askConfirm(`Apagar a ficha '${charId}' permanentemente?`);
    if (ok) {
        try {
            await deleteDoc(doc(db, "characters", charId));
            showToast(`Ficha '${charId}' apagada.`, "info");
        } catch (e) {
            console.error(e);
            showToast("Erro ao apagar ficha.", "error");
        }
    }
};

// Ajuste rápido de Vida / Chakra de um jogador.
window.masterQuickAdjustVitals = async function(charId, field, delta) {
    if (!requireMaster()) return;
    const playerObj = window.importedPlayers.find(p => p.firestoreId === charId);
    if (!playerObj) return;
    const { maxPv, maxPp } = maxVitalsOfSavedCharacter(playerObj);
    const max = field === 'currentPv' ? maxPv : maxPp;
    const current = playerObj[field] !== undefined ? (parseInt(playerObj[field], 10) || 0) : max;
    const newVal = Math.max(0, Math.min(max, current + delta));
    const label = field === 'currentPv' ? 'Vida' : 'Chakra';
    try {
        await updateDoc(doc(db, 'characters', charId), { [field]: String(newVal) });
        showToast(`${charId}: ${label} ${current} → ${newVal}`, 'info');
    } catch (e) {
        console.error('Erro ao atualizar vitais:', e);
    }
};

window.masterAddStatusToPlayer = async function(charId, selectId) {
    if (!requireMaster()) return;
    const selectEl = document.getElementById(selectId);
    if (!selectEl || !selectEl.value) return;
    const statusVal = selectEl.value.trim().slice(0, 40);
    selectEl.value = "";

    const playerObj = window.importedPlayers.find(p => p.firestoreId === charId);
    if (!playerObj) return;

    const currentList = Array.isArray(playerObj.statusEffects) ? [...playerObj.statusEffects] : [];
    if (!currentList.includes(statusVal)) {
        currentList.push(statusVal);
        try {
            await updateDoc(doc(db, "characters", charId), { statusEffects: currentList });
            showToast(`Condição '${statusVal}' aplicada em ${charId}`, "info");
        } catch (e) {
            console.error(e);
        }
    }
};

window.masterRemoveStatusFromPlayer = async function(charId, statusIndex) {
    if (!requireMaster()) return;
    const playerObj = window.importedPlayers.find(p => p.firestoreId === charId);
    if (!playerObj || !Array.isArray(playerObj.statusEffects)) return;

    const currentList = [...playerObj.statusEffects];
    currentList.splice(statusIndex, 1);
    try {
        await updateDoc(doc(db, "characters", charId), { statusEffects: currentList });
    } catch (e) {
        console.error(e);
    }
};

window.masterSearchById = function() {
    const searchId = document.getElementById('master-search-id').value.trim();
    if (!searchId) {
        showToast("Digite um ID para procurar.", "error");
        return;
    }
    fetchAndLoadCharacterById(searchId);
};

// ================= INITIATIVE TRACKER FUNCTIONS =================
window.addInitiativeCombatant = function() {
    const nameInp = document.getElementById('init-new-name');
    const valInp = document.getElementById('init-new-val');
    const name = nameInp.value.trim();
    const val = parseInt(valInp.value, 10) || 0;
    if (!name) return;

    window.initiativeState.list.push({ name, init: val });
    nameInp.value = '';
    valInp.value = '';
    renderInitiativeList();
    saveMasterCombatState();
};

window.importPlayersToInitiative = function() {
    if (!window.importedPlayers || window.importedPlayers.length === 0) {
        showToast("Carrega as fichas primeiro!", "error");
        return;
    }
    window.importedPlayers.forEach(p => {
        const cName = p.charName || p.firestoreId;
        const exists = window.initiativeState.list.some(item => item.name === cName);
        if (!exists) {
            window.initiativeState.list.push({ name: cName, init: 10 });
        }
    });
    renderInitiativeList();
    saveMasterCombatState();
    showToast("Jogadores adicionados à fila de iniciativa!", "success");
};

window.sortInitiativeList = function() {
    window.initiativeState.list.sort((a, b) => b.init - a.init);
    window.initiativeState.turnIndex = 0;
    renderInitiativeList();
    saveMasterCombatState();
};

window.moveInitiativeItem = function(idx, dir) {
    const list = window.initiativeState.list;
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const temp = list[idx];
    list[idx] = list[target];
    list[target] = temp;
    renderInitiativeList();
    saveMasterCombatState();
};

window.removeInitiativeItem = function(idx) {
    window.initiativeState.list.splice(idx, 1);
    if (window.initiativeState.turnIndex >= window.initiativeState.list.length) {
        window.initiativeState.turnIndex = 0;
    }
    renderInitiativeList();
    saveMasterCombatState();
};

window.nextInitiativeTurn = function() {
    const len = window.initiativeState.list.length;
    if (len === 0) return;
    window.initiativeState.turnIndex++;
    if (window.initiativeState.turnIndex >= len) {
        window.initiativeState.turnIndex = 0;
        window.initiativeState.round = (window.initiativeState.round || 1) + 1;
    }
    renderInitiativeList();
    saveMasterCombatState();
};

window.clearInitiativeTracker = async function() {
    const ok = await askConfirm("Limpar toda a fila de iniciativa e reiniciar para a Rodada 1?");
    if (ok) {
        window.initiativeState = { round: 1, turnIndex: 0, list: [] };
        renderInitiativeList();
        saveMasterCombatState();
    }
};

function renderInitiativeList() {
    const roundEl = document.getElementById('init-round-display');
    if (roundEl) roundEl.innerText = window.initiativeState.round || 1;

    const container = document.getElementById('master-initiative-list');
    if (!container) return;

    const list = window.initiativeState.list || [];
    if (list.length === 0) {
        container.innerHTML = '<p class="text-xs text-zinc-500 italic">Fila vazia. Adicione combatentes ou clique em "+ Puxar Jogadores".</p>';
        return;
    }

    container.innerHTML = list.map((item, idx) => {
        const isCurrent = idx === window.initiativeState.turnIndex;
        return `
            <div class="flex justify-between items-center p-2 rounded border transition ${isCurrent ? 'border-white bg-zinc-900' : 'border-zinc-900 bg-black/60'}">
                <div class="flex items-center gap-2">
                    <span class="text-xs font-bold ${isCurrent ? 'text-amber-300' : 'text-zinc-500'}">${isCurrent ? '▶ TURNO' : `#${idx + 1}`}</span>
                    <span class="text-sm font-bold text-white">${escapeHtml(item.name)}</span>
                </div>
                <div class="flex items-center gap-1.5">
                    <input type="number" value="${item.init}" onchange="window.initiativeState.list[${idx}].init = parseInt(this.value,10)||0; saveMasterCombatState();" class="w-14 p-1 text-center text-xs border rounded">
                    <button type="button" onclick="moveInitiativeItem(${idx}, -1)" title="Avançar na fila" class="px-2 py-1 text-xs border border-zinc-700 hover:border-white rounded">▲</button>
                    <button type="button" onclick="moveInitiativeItem(${idx}, 1)" title="Atrasar na fila" class="px-2 py-1 text-xs border border-zinc-700 hover:border-white rounded">▼</button>
                    <button type="button" onclick="removeInitiativeItem(${idx})" class="px-2 py-1 text-xs border border-red-900 text-red-400 hover:bg-red-950 rounded">✕</button>
                </div>
            </div>
        `;
    }).join('');
}

// ================= INIMIGOS & CHEFES =================
window.addMasterNpc = function() {
    window.masterNpcs.push(normalizeNpc({
        name: `Inimigo ${window.masterNpcs.length + 1}`,
        pv: 100,
        maxPv: 100,
        pp: 100,
        maxPp: 100,
        statuses: []
    }));
    const added = window.masterNpcs[window.masterNpcs.length - 1];
    openMonsterSheets.add(added.id); // inimigo novo já abre a ficha para preencher
    renderMasterNpcsList();
    saveMasterCombatState();
};

window.removeMasterNpc = async function(idx) {
    const ok = await askConfirm("Remover este inimigo do combate?");
    if (ok) {
        window.masterNpcs.splice(idx, 1);
        renderMasterNpcsList();
        saveMasterCombatState();
    }
};

window.adjustNpcVital = function(idx, field, delta) {
    const npc = window.masterNpcs[idx];
    if (!npc) return;
    const maxField = field === 'pv' ? 'maxPv' : 'maxPp';
    const max = parseInt(npc[maxField], 10) || 0;
    let val = Math.max(0, (parseInt(npc[field], 10) || 0) + delta);
    if (max && val > max) val = max;
    npc[field] = val;
    renderMasterNpcsList();
    saveMasterCombatState();
};

window.addNpcStatus = function(idx, inputId) {
    const input = document.getElementById(inputId);
    const val = input ? input.value.trim().slice(0, 40) : '';
    const npc = window.masterNpcs[idx];
    if (!val || !npc) return;
    if (!npc.statuses) npc.statuses = [];
    if (!npc.statuses.includes(val)) {
        npc.statuses.push(val);
        renderMasterNpcsList();
        saveMasterCombatState();
    }
};

window.removeNpcStatus = function(npcIdx, stIdx) {
    window.masterNpcs[npcIdx].statuses.splice(stIdx, 1);
    renderMasterNpcsList();
    saveMasterCombatState();
};

function renderMasterNpcsList() {
    const container = document.getElementById('master-npcs-list');
    if (!container) return;
    if (!window.masterNpcs || window.masterNpcs.length === 0) {
        container.innerHTML = '<p class="text-xs text-zinc-500 italic">Nenhum inimigo ativo. Clique em "+ Criar Inimigo / Boss" para adicionar.</p>';
        return;
    }

    window.masterNpcs.forEach(normalizeNpc);
    container.innerHTML = window.masterNpcs.map((npc, idx) => {
        const stepId = `npc-step-${idx}`;
        const statusInputId = `npc-st-in-${idx}`;
        const sheetOpen = openMonsterSheets.has(npc.id);
        const maxPv = npc.maxPv || Math.max(npc.pv || 0, 1);
        const maxPp = npc.maxPp || 0;
        const pvPct = Math.max(0, Math.min(100, Math.round(((npc.pv || 0) / maxPv) * 100)));
        const ppPct = maxPp ? Math.max(0, Math.min(100, Math.round(((npc.pp || 0) / maxPp) * 100))) : 0;
        const meta = [npc.element, npc.kind, npc.rank ? 'Rank ' + npc.rank : ''].filter(Boolean).map(escapeHtml).join(' · ');

        const tagsHtml = (npc.statuses || []).map((st, sIdx) => `
            <span class="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] border border-red-900/60 bg-red-950/40 text-red-200 rounded">
                ${escapeHtml(st)}
                <button type="button" onclick="removeNpcStatus(${idx}, ${sIdx})" class="text-red-400 hover:text-white font-bold">✕</button>
            </span>
        `).join(' ');

        return `
            <div class="border border-zinc-800 p-4 rounded bg-black space-y-4">
                <div class="flex flex-wrap justify-between items-center gap-2 border-b border-zinc-900 pb-3">
                    <div class="flex items-center gap-3 flex-1 min-w-0">
                        <div class="monster-mini" style="border-color:${elementAccentColors[npc.element] || 'var(--line)'}">${isImageSource(npc.image) ? `<img ${imgSrcAttr(npc.image)} alt="">` : (icon(npc.element, 22) || '<span>?</span>')}</div>
                        <input type="text" value="${escapeHtml(npc.name)}" onchange="window.masterNpcs[${idx}].name = this.value; saveMasterCombatState();" class="monster-title p-1 text-2xl border rounded w-full sm:w-64">
                    </div>
                    <div class="flex items-center gap-2">
                        <label class="text-[10px] uppercase text-zinc-400">Vida Máx:</label>
                        <input type="number" value="${maxPv}" min="1" onchange="window.masterNpcs[${idx}].maxPv = parseInt(this.value,10)||1; renderMasterNpcsList(); saveMasterCombatState();" class="w-20 p-1 text-center text-xs border rounded">
                        <button type="button" onclick="removeMasterNpc(${idx})" class="px-2.5 py-1 text-xs border border-red-900 text-red-400 hover:bg-red-950 rounded font-bold">Apagar</button>
                    </div>
                </div>

                <div class="flex flex-wrap items-center gap-2">
                    <button type="button" onclick="toggleMonsterSheet('${npc.id}')" aria-expanded="${sheetOpen}" class="px-3 py-1.5 text-xs uppercase tracking-wider border ${sheetOpen ? 'border-white bg-white text-black' : 'border-zinc-600 hover:border-white'} rounded font-bold">${sheetOpen ? '▾ Fechar Ficha' : '▸ Ficha do Inimigo'}</button>
                    <button type="button" onclick="saveNpcToBestiary(${idx})" class="px-3 py-1.5 text-xs uppercase tracking-wider border border-zinc-700 hover:border-white rounded font-bold">${npc.bestiaryId && window.masterBestiary.some(b => b.id === npc.bestiaryId) ? '↻ Atualizar no Bestiário' : '＋ Salvar no Bestiário'}</button>
                    <span class="text-xs italic text-zinc-500 flex items-center gap-1">${meta ? meta + ' · ' : ''}${npc.abilities.length} habilidade(s)</span>
                </div>
                ${sheetOpen ? monsterSheetHtml(npc, idx) : ''}

                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap gap-1 items-center">
                        <span class="text-[10px] uppercase text-zinc-500">Condições:</span>
                        ${tagsHtml || '<span class="text-[11px] text-zinc-600 italic">Sem efeitos</span>'}
                    </div>
                    <form class="flex gap-1" onsubmit="event.preventDefault(); addNpcStatus(${idx}, '${statusInputId}');">
                        <input type="text" id="${statusInputId}" maxlength="40" placeholder="+ Condição..." class="text-xs p-1 w-32">
                        <button type="submit" class="px-2 py-1 text-xs border border-zinc-700 hover:border-white rounded font-bold">OK</button>
                    </form>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                    <div class="border border-zinc-900 p-2 rounded space-y-1.5">
                        <div class="flex justify-between items-center">
                            <span class="text-xs text-red-400 font-bold">Vida: ${npc.pv}/${maxPv}</span>
                            <div class="flex gap-1">
                                <button type="button" onclick="adjustNpcVital(${idx}, 'pv', -(parseInt(document.getElementById('${stepId}').value,10)||10))" class="px-2 py-0.5 text-xs border border-red-900 text-red-300 hover:bg-red-950 rounded font-bold">−</button>
                                <button type="button" onclick="adjustNpcVital(${idx}, 'pv', (parseInt(document.getElementById('${stepId}').value,10)||10))" class="px-2 py-0.5 text-xs border border-green-900 text-green-300 hover:bg-green-950 rounded font-bold">+</button>
                            </div>
                        </div>
                        <div class="vital-bar-bg"><div class="vital-bar-fill bg-red-600" style="width: ${pvPct}%;"></div></div>
                    </div>
                    <div class="border border-zinc-900 p-2 rounded space-y-1.5">
                        <div class="flex justify-between items-center">
                            <span class="text-xs text-blue-400 font-bold">Chakra: ${npc.pp || 0}/${maxPp}</span>
                            <div class="flex gap-1">
                                <button type="button" onclick="adjustNpcVital(${idx}, 'pp', -(parseInt(document.getElementById('${stepId}').value,10)||10))" class="px-2 py-0.5 text-xs border border-blue-900 text-blue-300 rounded">−</button>
                                <button type="button" onclick="adjustNpcVital(${idx}, 'pp', (parseInt(document.getElementById('${stepId}').value,10)||10))" class="px-2 py-0.5 text-xs border border-zinc-700 rounded">+</button>
                            </div>
                        </div>
                        <div class="vital-bar-bg"><div class="vital-bar-fill bg-blue-500" style="width: ${ppPct}%;"></div></div>
                    </div>
                    <div class="flex items-center justify-end gap-1.5">
                        <span class="text-[10px] uppercase text-zinc-400">Valor:</span>
                        <input type="number" id="${stepId}" value="10" min="1" class="w-16 p-1 text-center text-xs border rounded">
                    </div>
                </div>
            </div>
        `;
    }).join('');
    container.querySelectorAll('.monster-text').forEach(autoGrowTextarea);
}

// ================= FICHA DE MONSTRO & BESTIÁRIO =================
// Cada inimigo do combate pode abrir uma "Ficha do Monstro" com imagem, lore, atributos
// (com rolagem) e habilidades (com dados). O Bestiário guarda monstros prontos para
// colocar no combate com um clique. Tudo fica no documento config/combat_state
// (campos masterNpcs e bestiary), que só o Mestre lê e escreve.
window.masterBestiary = [];
const openMonsterSheets = new Set(); // ids dos inimigos com a ficha aberta
const NPC_ATTRS = [['vigor', 'Vigor'], ['destreza', 'Destreza'], ['mente', 'Mente'], ['determinacao', 'Determinação']];
const NPC_IMAGE_LIMITS = { maxWidth: 600, maxHeight: 800, maxBytes: 150 * 1024 };

// Completa inimigos antigos (sem ficha) com os campos novos.
function normalizeNpc(npc) {
    if (!npc.id) npc.id = randomImageId();
    if (typeof npc.rank !== 'string') npc.rank = '';
    if (!window.allElementsList.includes(npc.element)) npc.element = '';
    if (!Array.isArray(npc.statuses)) npc.statuses = [];
    if (typeof npc.kind !== 'string') npc.kind = '';
    if (typeof npc.image !== 'string') npc.image = '';
    if (typeof npc.lore !== 'string') npc.lore = '';
    if (!npc.attrs || typeof npc.attrs !== 'object') npc.attrs = {};
    NPC_ATTRS.forEach(([key]) => { if (npc.attrs[key] === undefined) npc.attrs[key] = 1; });
    if (!Array.isArray(npc.abilities)) npc.abilities = [];
    if (npc.maxPp === undefined) npc.maxPp = npc.pp || 0;
    return npc;
}

// Partes "de modelo" de um monstro (o que vai para o Bestiário, sem o estado do combate).
function npcTemplate(npc) {
    return JSON.parse(JSON.stringify({
        name: npc.name, kind: npc.kind, rank: npc.rank, element: npc.element,
        image: npc.image, lore: npc.lore, attrs: npc.attrs, abilities: npc.abilities,
        maxPv: npc.maxPv, maxPp: npc.maxPp
    }));
}

// Salvar texto sem redesenhar a lista (para não perder o cursor enquanto se escreve).
let npcSaveTimer = null;
function scheduleCombatSave() {
    clearTimeout(npcSaveTimer);
    npcSaveTimer = setTimeout(saveMasterCombatState, 700);
}

window.toggleMonsterSheet = function(id) {
    if (openMonsterSheets.has(id)) openMonsterSheets.delete(id);
    else openMonsterSheets.add(id);
    renderMasterNpcsList();
};

window.updateNpcField = function(idx, field, value) {
    const npc = window.masterNpcs[idx];
    if (!npc) return;
    if (field === 'maxPp') value = Math.max(0, parseInt(value, 10) || 0);
    npc[field] = value;
    if (field === 'element') renderMasterNpcsList(); // troca o ícone e a cor
    scheduleCombatSave();
};

window.adjustNpcAttr = function(idx, key, delta) {
    const npc = window.masterNpcs[idx];
    if (!npc) return;
    npc.attrs[key] = Math.max(0, Math.min(10, (parseInt(npc.attrs[key], 10) || 0) + delta));
    renderMasterNpcsList();
    saveMasterCombatState();
};

window.addNpcAbility = function(idx) {
    const npc = window.masterNpcs[idx];
    if (!npc) return;
    npc.abilities.push({ name: 'Novo Ataque', cost: 0, dice: '', effect: '' });
    renderMasterNpcsList();
    saveMasterCombatState();
};

window.updateNpcAbility = function(idx, aIdx, field, value) {
    const ab = window.masterNpcs[idx] && window.masterNpcs[idx].abilities[aIdx];
    if (!ab) return;
    ab[field] = field === 'cost' ? Math.max(0, parseInt(value, 10) || 0) : value;
    scheduleCombatSave();
};

window.removeNpcAbility = async function(idx, aIdx) {
    const npc = window.masterNpcs[idx];
    if (!npc || !npc.abilities[aIdx]) return;
    const ok = await askConfirm(`Remover "${npc.abilities[aIdx].name || 'habilidade'}" de ${npc.name}?`);
    if (!ok) return;
    npc.abilities.splice(aIdx, 1);
    renderMasterNpcsList();
    saveMasterCombatState();
};

// ---------- Imagem do monstro ----------
window.onNpcImageFile = async function(event, idx) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    const npc = window.masterNpcs[idx];
    if (!file || !npc) return;
    const status = document.getElementById(`npc-img-status-${npc.id}`);
    if (status) status.textContent = 'Enviando imagem...';
    try {
        const { ref } = await uploadImageFile(file, NPC_IMAGE_LIMITS);
        npc.image = ref;
        renderMasterNpcsList();
        saveMasterCombatState();
    } catch (e) {
        console.error(e);
        if (status) status.textContent = imageUploadErrorMessage(e);
    }
};

window.onNpcImageLink = function(input, idx) {
    const npc = window.masterNpcs[idx];
    if (!npc) return;
    npc.image = input.value.trim();
    const frame = document.getElementById(`npc-img-${npc.id}`);
    if (frame) frame.innerHTML = isImageSource(npc.image) ? `<img ${imgSrcAttr(npc.image)} alt="">` : '<span>sem imagem</span>';
    scheduleCombatSave();
};

window.removeNpcImage = function(idx) {
    const npc = window.masterNpcs[idx];
    if (!npc) return;
    npc.image = '';
    renderMasterNpcsList();
    saveMasterCombatState();
};

// ---------- Rolagens do monstro (vão para o feed do Mestre) ----------
function showMasterDiceModal(contentHtml, isCrit, isFumble) {
    document.getElementById('dice-result-content').innerHTML = contentHtml;
    document.getElementById('dice-modal').classList.remove('hidden');
    applyDiceModalAnimation(isCrit, isFumble);
}

function monsterCritBannerHtml() {
    return '';
}

window.rollNpcAttribute = function(idx, key) {
    const npc = window.masterNpcs[idx];
    if (!npc) return;
    const label = (NPC_ATTRS.find(([k]) => k === key) || [key, key])[1];
    const res = executeAttributePoolRoll(String(npc.attrs[key]));
    showMasterDiceModal(`
        <p class="text-sm text-zinc-500 italic">${escapeHtml(npc.name)}</p>
        <p class="text-base text-zinc-300 uppercase">${escapeHtml(label)}</p>
        ${buildDiceNumberHtml(res.chosen, res.isCrit, res.isFumble)}
        <p class="text-sm text-zinc-500 italic">${res.poolLabel} → ${res.isZeroAttr ? 'pior' : 'maior'}: ${res.chosen} [${res.rolls.join(', ')}]</p>
        
    `, res.isCrit, res.isFumble);
    pushRollLogToCloud({
        charName: npc.name,
        type: res.isCrit ? '🔥 CRÍTICO' : 'Monstro',
        title: label,
        total: res.chosen,
        details: `${res.poolLabel} → ${res.isZeroAttr ? 'Pior' : 'Maior'}: ${res.chosen} [${res.rolls.join(', ')}]`
    });
};

window.useNpcAbility = function(idx, aIdx) {
    const npc = window.masterNpcs[idx];
    const ab = npc && npc.abilities[aIdx];
    if (!ab) return;
    const cost = parseInt(ab.cost, 10) || 0;
    if (cost > (parseInt(npc.pp, 10) || 0)) {
        showToast(`${npc.name} não tem chakra suficiente (${npc.pp || 0}/${cost}).`, 'error');
        return;
    }
    npc.pp = (parseInt(npc.pp, 10) || 0) - cost;
    const roll = parseAndRollFormula(ab.dice || '');
    showMasterDiceModal(`
        <p class="text-sm text-zinc-500 italic">${escapeHtml(npc.name)}</p>
        <p class="text-xl text-white monster-title">${escapeHtml(ab.name || 'Habilidade')}</p>
        ${roll ? buildDiceNumberHtml(roll.total, false, false) + `<p class="text-sm text-zinc-500 italic">${escapeHtml(roll.formula)} [${roll.rolls.join(', ')}]${roll.mod ? ` ${roll.mod > 0 ? '+' : ''}${roll.mod}` : ''}</p>` : ''}
        ${cost ? `<p class="text-sm text-blue-300 mt-2">−${cost} chakra · restam ${npc.pp}</p>` : ''}
        ${ab.effect ? `<p class="text-sm text-zinc-300 mt-3 text-left whitespace-pre-line">${escapeHtml(ab.effect)}</p>` : ''}
    `, false, false);
    pushRollLogToCloud({
        charName: npc.name,
        type: 'Monstro',
        title: ab.name || 'Habilidade',
        total: roll ? roll.total : (cost ? `${cost} chakra` : '—'),
        details: roll ? `${roll.formula} [${roll.rolls.join(', ')}]` : (ab.effect || '').slice(0, 300)
    });
    renderMasterNpcsList();
    saveMasterCombatState();
};

// ---------- Bestiário ----------
async function saveBestiary() {
    if (!isMasterSession) return;
    try {
        await setDoc(doc(db, 'config', 'combat_state'), { bestiary: window.masterBestiary }, { merge: true });
    } catch (e) {
        console.error('Erro ao salvar o bestiário:', e);
        showToast('Erro ao salvar o bestiário.', 'error');
    }
}

window.saveNpcToBestiary = async function(idx) {
    const npc = window.masterNpcs[idx];
    if (!npc) return;
    const existing = npc.bestiaryId && window.masterBestiary.find(b => b.id === npc.bestiaryId);
    if (existing) {
        const ok = await askConfirm(`Atualizar "${existing.name}" no Bestiário com os dados atuais deste monstro?`);
        if (!ok) return;
        Object.assign(existing, npcTemplate(npc), { name: npc.name.replace(/\s+\d+$/, '') });
        showToast(`"${existing.name}" atualizado no Bestiário.`, 'success');
    } else {
        const entry = { id: randomImageId(), ...npcTemplate(npc), name: npc.name.replace(/\s+\d+$/, '') };
        window.masterBestiary.push(entry);
        npc.bestiaryId = entry.id;
        showToast(`"${entry.name}" salvo no Bestiário.`, 'success');
        saveMasterCombatState();
    }
    renderBestiary();
    saveBestiary();
};

window.spawnFromBestiary = function(id) {
    const entry = window.masterBestiary.find(b => b.id === id);
    if (!entry) return;
    const sameBase = window.masterNpcs.filter(n => n.bestiaryId === id).length;
    const npc = normalizeNpc({
        ...JSON.parse(JSON.stringify(entry)),
        id: randomImageId(),
        bestiaryId: id,
        name: sameBase > 0 ? `${entry.name} ${sameBase + 1}` : entry.name,
        pv: entry.maxPv || 100,
        pp: entry.maxPp || 0,
        statuses: []
    });
    window.masterNpcs.push(npc);
    renderMasterNpcsList();
    saveMasterCombatState();
    showToast(`${npc.name} entrou no combate.`, 'success');
};

window.deleteFromBestiary = async function(id) {
    const entry = window.masterBestiary.find(b => b.id === id);
    if (!entry) return;
    const ok = await askConfirm(`Apagar "${entry.name}" do Bestiário? Os monstros que já estão no combate continuam lá.`);
    if (!ok) return;
    window.masterBestiary = window.masterBestiary.filter(b => b.id !== id);
    renderBestiary();
    saveBestiary();
};

function renderBestiary() {
    const list = document.getElementById('master-bestiary-list');
    const count = document.getElementById('bestiary-count');
    if (count) count.textContent = window.masterBestiary.length;
    if (!list) return;
    if (!window.masterBestiary.length) {
        list.innerHTML = '<p class="text-sm italic text-zinc-500">Bestiário vazio. Monte um monstro no combate, abra a ficha dele e clique em "Salvar no Bestiário".</p>';
        return;
    }
    list.innerHTML = window.masterBestiary.map(b => `
        <div class="bestiary-card">
            <div class="bestiary-thumb">${isImageSource(b.image) ? `<img ${imgSrcAttr(b.image)} alt="">` : (icon(b.element, 26) || '?')}</div>
            <div class="min-w-0 flex-1">
                <p class="monster-title text-xl text-white truncate">${escapeHtml(b.name)}</p>
                <p class="text-xs italic text-zinc-400 flex items-center gap-1">${[b.element, b.kind, b.rank ? 'Rank ' + b.rank : ''].filter(Boolean).map(escapeHtml).join(' · ')}${b.element || b.kind || b.rank ? ' · ' : ''}${escapeHtml(String(b.maxPv || 0))} de vida</p>
                <div class="flex flex-wrap gap-2 mt-2">
                    <button type="button" onclick="spawnFromBestiary('${b.id}')" class="px-2.5 py-1 text-xs uppercase tracking-wider bg-white text-black font-bold rounded">+ Combate</button>
                    <button type="button" onclick="deleteFromBestiary('${b.id}')" class="px-2 py-1 text-xs text-zinc-500 hover:text-red-400 underline">Apagar</button>
                </div>
            </div>
        </div>
    `).join('');
}

function monsterSheetHtml(npc, idx) {
    const hasImage = isImageSource(npc.image);
    const uploaded = isUploadedImage(npc.image);
    const color = elementAccentColors[npc.element] || 'var(--nr-laranja)';
    const attrs = NPC_ATTRS.map(([key, label]) => `
        <div class="monster-attr">
            <span class="text-xs uppercase tracking-widest text-zinc-400">${label}</span>
            <div class="flex items-center gap-2 my-1">
                <button type="button" onclick="adjustNpcAttr(${idx}, '${key}', -1)" class="w-7 h-7 border border-zinc-700 hover:border-white rounded" aria-label="Diminuir ${label}">−</button>
                <span class="monster-title text-3xl w-8 text-center">${npc.attrs[key]}</span>
                <button type="button" onclick="adjustNpcAttr(${idx}, '${key}', 1)" class="w-7 h-7 border border-zinc-700 hover:border-white rounded" aria-label="Aumentar ${label}">+</button>
            </div>
            <button type="button" onclick="rollNpcAttribute(${idx}, '${key}')" class="w-full py-1 text-xs uppercase tracking-widest border border-zinc-700 hover:border-white rounded">Rolar</button>
        </div>
    `).join('');
    const abilities = npc.abilities.map((ab, aIdx) => `
        <div class="monster-ability">
            <div class="flex flex-wrap items-center gap-2">
                <input type="text" value="${escapeHtml(ab.name)}" placeholder="Nome do ataque / habilidade" oninput="updateNpcAbility(${idx}, ${aIdx}, 'name', this.value)" class="monster-title text-xl flex-1 min-w-[10rem] p-1 border rounded">
                <label class="text-xs text-zinc-400">Chakra <input type="number" min="0" value="${ab.cost || 0}" oninput="updateNpcAbility(${idx}, ${aIdx}, 'cost', this.value)" class="w-14 p-1 text-center border rounded"></label>
                <label class="text-xs text-zinc-400">Dados <input type="text" value="${escapeHtml(ab.dice || '')}" placeholder="3d8+10" oninput="updateNpcAbility(${idx}, ${aIdx}, 'dice', this.value)" class="w-24 p-1 text-center border rounded"></label>
                <button type="button" onclick="useNpcAbility(${idx}, ${aIdx})" class="px-3 py-1 text-xs uppercase tracking-wider bg-white text-black font-bold rounded">Usar</button>
                <button type="button" onclick="removeNpcAbility(${idx}, ${aIdx})" class="text-red-400 hover:text-white font-bold px-1" aria-label="Remover habilidade">✕</button>
            </div>
            <textarea rows="2" placeholder="Efeito, aplicação, condições..." oninput="updateNpcAbility(${idx}, ${aIdx}, 'effect', this.value); autoGrowTextarea(this)" class="monster-text mt-2">${escapeHtml(ab.effect || '')}</textarea>
        </div>
    `).join('');

    return `
        <div class="monster-sheet" style="--mc:${color}">
            <div class="flex flex-col sm:flex-row gap-4">
                <div class="sm:w-40 shrink-0 space-y-2">
                    <div id="npc-img-${npc.id}" class="monster-portrait">${hasImage ? `<img ${imgSrcAttr(npc.image)} alt="">` : '<span>sem imagem</span>'}</div>
                    <label class="block text-center px-2 py-1 text-xs uppercase tracking-wider border border-zinc-600 hover:border-white rounded font-bold cursor-pointer">
                        Enviar imagem
                        <input type="file" accept="image/*" class="hidden" onchange="onNpcImageFile(event, ${idx})">
                    </label>
                    <input type="text" value="${uploaded ? '' : escapeHtml(npc.image)}" placeholder="${uploaded ? 'imagem enviada ✓' : 'ou link (https://...)'}" oninput="onNpcImageLink(this, ${idx})" class="w-full p-1 text-xs border rounded">
                    ${npc.image ? `<button type="button" onclick="removeNpcImage(${idx})" class="text-[11px] text-zinc-500 hover:text-red-400 underline">Remover imagem</button>` : ''}
                    <p id="npc-img-status-${npc.id}" class="text-[11px] italic text-zinc-500"></p>
                </div>
                <div class="flex-1 min-w-0 space-y-3">
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <label class="text-xs uppercase tracking-widest text-zinc-400">Tipo
                            <input type="text" value="${escapeHtml(npc.kind)}" placeholder="Chefe, Renegado..." oninput="updateNpcField(${idx}, 'kind', this.value)" class="w-full p-1 mt-1 border rounded normal-case tracking-normal">
                        </label>
                        <label class="text-xs uppercase tracking-widest text-zinc-400">Rank
                            <input type="text" value="${escapeHtml(npc.rank)}" placeholder="Chūnin, S..." oninput="updateNpcField(${idx}, 'rank', this.value)" class="w-full p-1 mt-1 text-center border rounded">
                        </label>
                        <label class="text-xs uppercase tracking-widest text-zinc-400">Elemento
                            <select onchange="updateNpcField(${idx}, 'element', this.value)" class="w-full p-1 mt-1 border rounded normal-case tracking-normal">
                                <option value="">—</option>${window.allElementsList.map(el => `<option value="${el}" ${el === npc.element ? 'selected' : ''}>${el}</option>`).join('')}
                            </select>
                        </label>
                        <label class="text-xs uppercase tracking-widest text-zinc-400">Chakra Máx.
                            <input type="number" min="0" value="${npc.maxPp}" oninput="updateNpcField(${idx}, 'maxPp', this.value)" class="w-full p-1 mt-1 text-center border rounded">
                        </label>
                    </div>
                    <textarea rows="4" placeholder="Descrição, lore, comportamento, fraquezas narrativas..." oninput="updateNpcField(${idx}, 'lore', this.value); autoGrowTextarea(this)" class="monster-text">${escapeHtml(npc.lore)}</textarea>
                </div>
            </div>

            <div>
                <h3 class="monster-title text-2xl text-white mb-2">Atributos</h3>
                <div class="grid grid-cols-2 md:grid-cols-4 gap-3">${attrs}</div>
            </div>

            <div>
                <div class="flex justify-between items-center mb-2">
                    <h3 class="monster-title text-2xl text-white">Habilidades &amp; Ataques</h3>
                    <button type="button" onclick="addNpcAbility(${idx})" class="px-3 py-1 text-xs uppercase tracking-wider border border-zinc-600 hover:border-white rounded font-bold">+ Adicionar</button>
                </div>
                <div class="space-y-3">${abilities || '<p class="text-sm italic text-zinc-500">Nenhuma habilidade ainda.</p>'}</div>
            </div>
        </div>
    `;
}

// ================= REAL-TIME ROLL LOGS =================
window.pushRollLogToCloud = async function(logEntry) {
    await authReady;
    try {
        await addDoc(collection(db, "roll_logs"), {
            ...logEntry,
            timestamp: Date.now()
        });
    } catch (e) {
        console.error("Erro ao registrar rolagem:", e);
    }
};
