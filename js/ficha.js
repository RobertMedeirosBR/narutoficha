'use strict';
// Ficha do jogador: inventário, histórico de rolagens, condições, PV/PP, retrato, atributos e perícias.
// Faz parte da Ficha Shinobi: todos os arquivos em js/ compartilham as mesmas
// variáveis e funções globais (carregados em ordem pelo index.html).

// ================= INVENTÁRIO EM LISTA =================
// Itens { qty, name, desc }. O campo de texto antigo (char-inventory) continua a ser
// preenchido como espelho, para fichas antigas e para o painel do Mestre.
window.inventoryItems = [];

// Fichas antigas: cada linha do texto vira um item ("2x Poção" -> quantidade 2).
function inventoryFromLegacyText(text) {
    return String(text || '')
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean)
        .map(line => {
            const m = line.match(/^(\d+)\s*x\s+(.+)$/i);
            return m ? { qty: parseInt(m[1], 10), name: m[2], desc: '' } : { qty: 1, name: line, desc: '' };
        });
}

function normalizeInventoryItem(item) {
    item = item && typeof item === 'object' ? item : {};
    const qty = parseInt(item.qty, 10);
    return {
        qty: Number.isFinite(qty) ? Math.min(9999, Math.max(0, qty)) : 1,
        name: String(item.name || ''),
        desc: String(item.desc || '')
    };
}

function syncInventoryMirror() {
    document.getElementById('char-inventory').value = window.inventoryItems
        .filter(i => i.name.trim())
        .map(i => `${i.qty !== 1 ? i.qty + 'x ' : ''}${i.name}${i.desc ? ' — ' + i.desc : ''}`)
        .join('\n');
}

function renderInventory() {
    const list = document.getElementById('inventory-list');
    if (!list) return;
    if (!window.inventoryItems.length) {
        list.innerHTML = '<p class="text-sm italic text-zinc-500">Mochila vazia. Clique em "+ Adicionar Item".</p>';
        return;
    }
    // Cada item é um cartão: nome grande, quantidade com −/+ e descrição longa que cresce.
    list.innerHTML = window.inventoryItems.map((item, idx) => `
        <article class="inv-card">
            <header class="flex items-start gap-3">
                <input type="text" value="${escapeHtml(item.name)}" placeholder="Nome do item" aria-label="Nome do item" class="inv-name" data-inv-name="${idx}" oninput="updateInventoryItem(${idx}, 'name', this.value)">
                <div class="inv-qty" role="group" aria-label="Quantidade">
                    <button type="button" onclick="adjustInventoryQty(${idx}, -1)" aria-label="Diminuir quantidade">−</button>
                    <input type="number" min="0" max="9999" value="${item.qty}" aria-label="Quantidade" data-inv-qty="${idx}" oninput="updateInventoryItem(${idx}, 'qty', this.value)">
                    <button type="button" onclick="adjustInventoryQty(${idx}, 1)" aria-label="Aumentar quantidade">+</button>
                </div>
                <button type="button" onclick="removeInventoryItem(${idx})" aria-label="Remover item" title="Remover item" class="inv-remove">✕</button>
            </header>
            <textarea rows="3" placeholder="Descrição, efeitos, dano, história do item..." aria-label="Descrição do item" class="inv-desc" oninput="updateInventoryItem(${idx}, 'desc', this.value); autoGrowTextarea(this)">${escapeHtml(item.desc)}</textarea>
        </article>
    `).join('');
    list.querySelectorAll('.inv-desc').forEach(autoGrowTextarea);
}

// A descrição cresce com o texto, para ler tudo sem barra de rolagem.
function autoGrowTextarea(el) {
    if (!el.offsetParent) return; // escondida (outra aba): ajusta quando voltar à Ficha
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 2 + 'px';
}

window.addInventoryItem = function() {
    window.inventoryItems.push({ qty: 1, name: '', desc: '' });
    renderInventory();
    const input = document.querySelector(`[data-inv-name="${window.inventoryItems.length - 1}"]`);
    if (input) input.focus();
};

window.adjustInventoryQty = function(idx, delta) {
    const item = window.inventoryItems[idx];
    if (!item) return;
    item.qty = Math.min(9999, Math.max(0, item.qty + delta));
    const input = document.querySelector(`[data-inv-qty="${idx}"]`);
    if (input) input.value = item.qty;
    syncInventoryMirror();
    markDirtyAndSave();
};

// Sem redesenhar a lista enquanto se escreve, para não perder o foco do campo.
window.updateInventoryItem = function(idx, field, value) {
    const item = window.inventoryItems[idx];
    if (!item) return;
    if (field === 'qty') {
        const qty = parseInt(value, 10);
        item.qty = Number.isFinite(qty) ? Math.min(9999, Math.max(0, qty)) : 0;
    } else if (field === 'name' || field === 'desc') {
        item[field] = value;
    }
    syncInventoryMirror();
    markDirtyAndSave();
};

window.removeInventoryItem = async function(idx) {
    const item = window.inventoryItems[idx];
    if (!item) return;
    // Itens com texto pedem confirmação, para não perder uma descrição longa sem querer.
    if (item.name.trim() || item.desc.trim()) {
        const ok = await askConfirm(`Remover "${item.name.trim() || 'item sem nome'}" do inventário?`);
        if (!ok) return;
    }
    window.inventoryItems.splice(idx, 1);
    renderInventory();
    syncInventoryMirror();
    markDirtyAndSave();
};

// ================= HISTÓRICO DE ROLAGENS DO JOGADOR =================
// Guardado na própria ficha (últimas ROLL_HISTORY_LIMIT), além de ir para o feed do Mestre.
const ROLL_HISTORY_LIMIT = 15;
window.rollHistory = [];

function logPlayerRoll(entry) {
    window.rollHistory.unshift({
        type: String(entry.type || ''),
        title: String(entry.title || ''),
        total: String(entry.total ?? ''),
        details: String(entry.details || ''),
        timestamp: Date.now()
    });
    window.rollHistory = window.rollHistory.slice(0, ROLL_HISTORY_LIMIT);
    renderRollHistory();
    markDirtyAndSave();
    pushRollLogToCloud(entry);
}

function renderRollHistory() {
    const list = document.getElementById('roll-history-list');
    if (!list) return;
    if (!window.rollHistory.length) {
        list.innerHTML = '<p class="text-sm italic text-zinc-500">Nenhuma rolagem ainda. Role um atributo, uma perícia ou use um jutsu.</p>';
        return;
    }
    list.innerHTML = window.rollHistory.map(r => {
        const isCrit = /CRÍTICO/.test(r.type);
        const time = new Date(r.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        return `
            <div class="flex items-baseline gap-3 border-b border-zinc-900 py-2">
                <span class="text-2xl w-12 text-right shrink-0 ${isCrit ? 'text-accent' : 'text-white'}">${escapeHtml(r.total)}</span>
                <div class="min-w-0 flex-1">
                    <p class="text-sm text-white">${escapeHtml(r.title)} <span class="text-xs uppercase ${isCrit ? 'text-accent' : 'text-zinc-500'}">${escapeHtml(r.type.replace('🔥 ', ''))}</span></p>
                    <p class="text-xs italic text-zinc-500 truncate">${escapeHtml(r.details)}</p>
                </div>
                <span class="text-xs text-zinc-600 shrink-0">${time}</span>
            </div>
        `;
    }).join('');
}

window.clearRollHistory = async function() {
    if (!window.rollHistory.length) return;
    const ok = await askConfirm("Limpar o histórico de rolagens desta ficha?");
    if (!ok) return;
    window.rollHistory = [];
    renderRollHistory();
    markDirtyAndSave();
};

function startMasterRealtimeFeed() {
    if (rollsUnsubscribe) return;
    const q = query(collection(db, "roll_logs"), orderBy("timestamp", "desc"), limit(30));
    rollsUnsubscribe = onSnapshot(q, (snapshot) => {
        const logs = [];
        snapshot.forEach((docSnap) => logs.push({ id: docSnap.id, ...docSnap.data() }));
        renderMasterRollLogs(logs);
    }, (e) => console.error("Erro ao ouvir feed de rolagens:", e));
}

window.clearMasterRollLogs = async function() {
    if (!requireMaster()) return;
    try {
        const snap = await getDocs(collection(db, "roll_logs"));
        const promises = [];
        snap.forEach((d) => promises.push(deleteDoc(doc(db, "roll_logs", d.id))));
        await Promise.all(promises);
        showToast("Histórico de rolagens limpo!", "info");
    } catch (e) {
        console.error(e);
    }
};

// ================= CONDIÇÕES / EFEITOS =================
window.addStatusFromInput = function() {
    const input = document.getElementById('status-new');
    const val = input.value.trim().slice(0, 40);
    if (!val) return;
    if (!window.activeStatusEffects.includes(val)) {
        window.activeStatusEffects.push(val);
        renderStatusEffects();
        markDirtyAndSave();
    }
    input.value = "";
};

window.removeStatusEffect = function(idx) {
    window.activeStatusEffects.splice(idx, 1);
    renderStatusEffects();
    markDirtyAndSave();
};

function renderStatusEffects() {
    const container = document.getElementById('active-status-list');
    if (!container) return;
    if (!window.activeStatusEffects || window.activeStatusEffects.length === 0) {
        container.innerHTML = '<span class="text-xs text-zinc-500 italic">Nenhuma condição ativa no momento.</span>';
        return;
    }
    container.innerHTML = window.activeStatusEffects.map((st, idx) => `
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border border-zinc-700 bg-zinc-900 text-white rounded">
            ${escapeHtml(st)}
            <button type="button" onclick="removeStatusEffect(${idx})" class="text-red-400 hover:text-red-200 font-bold">✕</button>
        </span>
    `).join('');
}

// ================= UI, VITAL BARS & HELPERS =================
function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function updateVitalProgressBars() {
    const curPv = parseInt(document.getElementById('current-pv')?.value, 10) || 0;
    const maxPv = parseInt(document.getElementById('max-pv')?.innerText, 10) || 1;
    const curPp = parseInt(document.getElementById('current-pp')?.value, 10) || 0;
    const maxPp = parseInt(document.getElementById('max-pp')?.innerText, 10) || 1;

    const pvPct = Math.max(0, Math.min(100, Math.round((curPv / maxPv) * 100)));
    const ppPct = Math.max(0, Math.min(100, Math.round((curPp / maxPp) * 100)));

    const pvBar = document.getElementById('pv-bar-fill');
    const ppBar = document.getElementById('pp-bar-fill');
    if (pvBar) pvBar.style.width = `${pvPct}%`;
    if (ppBar) ppBar.style.width = `${ppPct}%`;

    const pvBox = document.getElementById('pv-card-box');
    if (pvBox) {
        if (curPv <= 20 || pvPct <= 20) {
            pvBox.classList.add('low-hp-warning');
        } else {
            pvBox.classList.remove('low-hp-warning');
        }
    }
}

function formatMultilineText(text) {
    if (!text) return '';
    const lines = String(text).split('\n');
    let html = '';
    let inList = false;

    lines.forEach(rawLine => {
        const line = rawLine.trim();
        if (line.startsWith('•') || line.startsWith('-') || line.startsWith('*')) {
            if (!inList) {
                html += '<ul class="list-disc pl-6 space-y-1.5 my-2">';
                inList = true;
            }
            const cleanItem = line.replace(/^[•\-*]\s*/, '');
            html += `<li class="text-zinc-100 kit-editorial-text">${escapeHtml(cleanItem)}</li>`;
        } else {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            if (line === '') {
                html += '<div class="h-3"></div>';
            } else {
                html += `<p class="text-zinc-100 kit-editorial-text">${escapeHtml(rawLine)}</p>`;
            }
        }
    });
    if (inList) html += '</ul>';
    return html;
}

function getSafeSkillId(skill) {
    return 'skill-' + skill.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '');
}

function parseAttrValue(val) {
    const parsed = parseInt(val, 10);
    return isNaN(parsed) ? 0 : Math.max(0, parsed);
}

// ================= RETRATO DO PERSONAGEM =================
// O retrato pode ser um link (http/https) ou uma imagem enviada do aparelho, guardada na
// coleção "images" do Firestore (a ficha guarda "img:<id>"). window.charPortraitSrc é a fonte.
window.charPortraitSrc = '';

function getPortraitUrl() {
    return isImageSource(window.charPortraitSrc) ? window.charPortraitSrc : '';
}

// Mostra no campo de texto só links; imagens enviadas aparecem como "imagem enviada".
function setPortraitSource(src) {
    window.charPortraitSrc = isImageSource(src) ? src : '';
    const input = document.getElementById('char-portrait');
    const uploaded = isUploadedImage(window.charPortraitSrc);
    input.value = uploaded ? '' : window.charPortraitSrc;
    input.placeholder = uploaded ? 'imagem enviada do aparelho ✓' : 'link da imagem (https://...)';
    document.getElementById('portrait-remove').classList.toggle('hidden', !window.charPortraitSrc);
    updatePortraitUI();
}

window.onPortraitFileChosen = async function(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = ''; // permite escolher o mesmo arquivo de novo
    if (!file) return;
    const status = document.getElementById('portrait-upload-status');
    status.textContent = 'Enviando imagem...';
    try {
        const { ref, bytes } = await uploadImageFile(file, { maxWidth: 600, maxHeight: 800, maxBytes: 150 * 1024 });
        setPortraitSource(ref);
        markDirtyAndSave();
        status.textContent = `Imagem enviada (${Math.round(bytes / 1024)} KB).`;
    } catch (e) {
        console.error(e);
        status.textContent = imageUploadErrorMessage(e);
    }
};

window.removePortrait = function() {
    setPortraitSource('');
    document.getElementById('portrait-upload-status').textContent = '';
    markDirtyAndSave();
};

function updatePortraitUI() {
    const img = document.getElementById('portrait-img');
    const placeholder = document.getElementById('portrait-placeholder');
    const error = document.getElementById('portrait-error');
    const url = getPortraitUrl();
    error.classList.add('hidden');
    if (!url) {
        img.removeAttribute('src');
        img.classList.add('hidden');
        placeholder.classList.remove('hidden');
        return;
    }
    // Ignora respostas de um link antigo se o jogador já trocou por outro.
    img.onload = () => {
        if (getPortraitUrl() !== url) return;
        img.classList.remove('hidden');
        placeholder.classList.add('hidden');
    };
    img.onerror = () => {
        if (getPortraitUrl() !== url) return;
        img.classList.add('hidden');
        placeholder.classList.remove('hidden');
        error.classList.remove('hidden');
    };
    resolveImageSource(url)
        .then(src => { if (getPortraitUrl() === url) img.src = src; })
        .catch(() => { if (getPortraitUrl() === url) img.onerror(); });
}

window.togglePortraitEditor = function() {
    const editor = document.getElementById('portrait-editor');
    const opening = editor.classList.contains('hidden');
    editor.classList.toggle('hidden', !opening);
    if (opening) document.getElementById('char-portrait').focus();
};

window.onPortraitInput = function() {
    const raw = document.getElementById('char-portrait').value.trim();
    window.charPortraitSrc = /^https?:\/\/\S+$/i.test(raw) ? raw : '';
    document.getElementById('portrait-remove').classList.toggle('hidden', !window.charPortraitSrc);
    document.getElementById('char-portrait').placeholder = 'link da imagem (https://...)';
    document.getElementById('portrait-upload-status').textContent = '';
    updatePortraitUI();
    markDirtyAndSave();
};

window.onCharacterInput = function() {
    markDirtyAndSave();
};

// Calculadora da ficha: dano/cura na Vida, gastar/recuperar Chakra.
window.applyVitalsCalc = function(action) {
    const amountInput = document.getElementById('vitals-calc-amount');
    const feedback = document.getElementById('vitals-calc-feedback');
    const amount = Math.floor(Number(amountInput.value));
    if (!Number.isFinite(amount) || amount <= 0) {
        feedback.textContent = 'Digite um valor maior que zero.';
        amountInput.focus();
        return;
    }

    const pvInput = document.getElementById('current-pv');
    const ppInput = document.getElementById('current-pp');
    const maxPv = parseInt(document.getElementById('max-pv').innerText, 10) || 0;
    const maxPp = parseInt(document.getElementById('max-pp').innerText, 10) || 0;
    let pv = parseInt(pvInput.value, 10) || 0;
    let pp = parseInt(ppInput.value, 10) || 0;
    let message = '';

    if (action === 'damage') {
        const before = pv;
        pv = Math.max(0, pv - amount);
        message = `Sofreu ${amount} de dano. Vida ${before} → ${pv}.`;
        if (pv === 0) message += ' Caído!';
    } else if (action === 'heal') {
        const before = pv;
        pv = Math.min(maxPv, pv + amount);
        message = `Curou ${pv - before}. Vida ${before} → ${pv}${pv === maxPv ? ' (cheia)' : ''}.`;
    } else if (action === 'spend-pp') {
        if (amount > pp) {
            feedback.textContent = `Chakra insuficiente: você tem ${pp}, precisa de ${amount}.`;
            return;
        }
        pp -= amount;
        message = `Gastou ${amount} de chakra. Chakra agora: ${pp}.`;
    } else if (action === 'restore-pp') {
        const before = pp;
        pp = Math.min(maxPp, pp + amount);
        message = `Recuperou ${pp - before} de chakra. Chakra agora: ${pp}.`;
    } else {
        return;
    }

    pvInput.value = pv;
    ppInput.value = pp;
    amountInput.value = '';
    feedback.textContent = message;
    onVitalsInput();
};

window.onVitalsInput = function() {
    updateVitalProgressBars();
    if (typeof updateJutsuChakra === 'function') updateJutsuChakra();
    markDirtyAndSave();
};

// ================= ELEMENTO =================
// Sorteado no dado (com o narrador presente: vai para o feed do Mestre)
// ou definido pelo clã. window.elementSource: 'sorteio' | 'clã' | ''.
const elementAccentColors = window.elementColors;
const icon = (name, size) => window.ShinobiIcons.element(name, size);
window.elementSource = '';

function renderElementOptions() {
    const select = document.getElementById('char-element');
    if (!select || select.options.length) return;
    select.innerHTML = '<option value="">—</option>' +
        window.allElementsList.map(el => `<option value="${el}">${el}</option>`).join('');
}

function setElement(name, source) {
    renderElementOptions();
    document.getElementById('char-element').value = name || '';
    window.elementSource = name ? (source || '') : '';
    updateElementInfoUI();
}

function updateElementInfoUI() {
    renderElementOptions();
    const elName = document.getElementById('char-element').value;
    document.documentElement.style.setProperty('--ac', elementAccentColors[elName] || '#F47B20');
    const display = document.getElementById('ficha-element-display');
    if (display) display.innerHTML = elName ? `${icon(elName, 22)} ${escapeHtml(elName)}` : '<span class="text-zinc-500">Não definido</span>';
    const source = document.getElementById('element-source');
    if (source) {
        source.textContent = !elName ? 'Sorteie com o narrador presente, ou escolha o elemento fixo do clã.'
            : window.elementSource === 'sorteio' ? 'Sorteado no dado.'
            : window.elementSource === 'clã' ? 'Definido pelo clã.' : '';
    }
}

window.rollElement = async function() {
    const current = document.getElementById('char-element').value;
    if (current && !(await askConfirm(`O elemento já é ${current}. Sortear de novo? A nova rolagem também vai para o feed do Mestre.`))) return;
    const list = window.basicElements;
    const roll = Math.floor(Math.random() * list.length) + 1;
    const el = list[roll - 1];
    setElement(el, 'sorteio');
    markDirtyAndSave();
    const charName = document.getElementById('char-name').value.trim() || 'Personagem';
    document.getElementById('dice-result-content').innerHTML = `
        <p class="text-sm text-zinc-500 italic">${escapeHtml(charName)}</p>
        <p class="text-base text-zinc-300 uppercase">Sorteio de Elemento</p>
        <p class="dice-number text-accent flex items-center justify-center gap-3">${icon(el, 56)} ${escapeHtml(el)}</p>
        <p class="text-sm text-zinc-500 italic">1d${list.length} = ${roll} · ${list.map((e, i) => `${i + 1} ${e}`).join(' · ')}</p>
    `;
    document.getElementById('dice-modal').classList.remove('hidden');
    applyDiceModalAnimation(false, false);
    logPlayerRoll({ charName, type: 'Elemento', title: 'Sorteio de Elemento', total: el, details: `1d${list.length} = ${roll} → ${el}` });
};

window.onElementChosenByClan = function() {
    const el = document.getElementById('char-element').value;
    window.elementSource = el ? 'clã' : '';
    updateElementInfoUI();
    markDirtyAndSave();
};

// ================= ARTES NINJA (Taijutsu, Ninjutsu, Genjutsu) =================
function artId(name) {
    return 'art-' + name.toLowerCase();
}

function renderNinjaArts() {
    const box = document.getElementById('ninja-arts');
    if (!box || box.children.length) return;
    box.innerHTML = window.ninjaArts.map(name => `
        <div class="border border-zinc-800 p-4 rounded flex justify-between items-center gap-2">
            <div class="flex items-center gap-2 min-w-0">
                <button type="button" onclick="rollNinjaArt('${name}')" title="Rolar ${name}" aria-label="Rolar ${name}" class="w-8 h-8 shrink-0 flex items-center justify-center border border-zinc-700 hover:border-white rounded text-sm transition bg-zinc-900">🎲</button>
                <div class="min-w-0">
                    <span class="block font-bold uppercase tracking-wider text-sm">${name}</span>
                    <span class="block text-[11px] text-zinc-400">${window.attrLabels[window.ninjaArtAttrs[name]]}</span>
                </div>
            </div>
            <div class="flex items-center gap-1.5">
                <button type="button" onclick="adjustArt('${name}', -1)" class="w-8 h-8 border border-zinc-700 hover:border-white font-bold rounded">-</button>
                <input type="number" id="${artId(name)}" value="0" min="0" max="99" onchange="markDirtyAndSave()" class="w-12 text-center p-1 border rounded text-sm">
                <button type="button" onclick="adjustArt('${name}', 1)" class="w-8 h-8 border border-zinc-700 hover:border-white font-bold rounded">+</button>
            </div>
        </div>
    `).join('');
}

window.adjustArt = function(name, delta) {
    const input = document.getElementById(artId(name));
    input.value = Math.max(0, Math.min(99, (parseInt(input.value, 10) || 0) + delta));
    markDirtyAndSave();
};

function getNinjaArtsData() {
    const out = {};
    window.ninjaArts.forEach(name => {
        const input = document.getElementById(artId(name));
        out[name] = input ? parseInt(input.value, 10) || 0 : 0;
    });
    return out;
}

function setNinjaArtsData(data) {
    renderNinjaArts();
    window.ninjaArts.forEach(name => {
        const input = document.getElementById(artId(name));
        if (input) input.value = data && data[name] !== undefined ? data[name] : 0;
    });
}

window.switchTab = function(tab) {
    const activeClass = "flex-1 md:flex-none px-4 py-2 text-xs md:text-sm uppercase tracking-wider font-bold border border-white bg-white text-black transition";
    const inactiveClass = "flex-1 md:flex-none px-4 py-2 text-xs md:text-sm uppercase tracking-wider font-bold border border-zinc-700 bg-black text-white hover:border-white transition";

    // Cada aba: id da seção e do botão.
    const tabs = ['player', 'jutsus', 'talents', 'npcs', 'master'];
    if (tab === 'kit') tab = 'jutsus';
    if (!tabs.includes(tab)) tab = 'player';

    tabs.forEach(t => {
        const view = document.getElementById(`view-${t}`);
        const btn = document.getElementById(`btn-${t}`);
        if (view) view.classList.toggle('hidden', t !== tab);
        if (btn) btn.className = t === tab ? activeClass : inactiveClass;
    });

    if (tab === 'player') document.querySelectorAll('.inv-desc').forEach(autoGrowTextarea);
    else if (tab === 'jutsus' && typeof renderJutsus === 'function') renderJutsus();
    else if (tab === 'talents' && typeof renderTalents === 'function') renderTalents();
    else if (tab === 'npcs' && typeof startNpcSync === 'function') startNpcSync();
};

function renderSkillsInputs() {
    for (const [attr, skills] of Object.entries(window.skillsConfig)) {
        const container = document.getElementById(`skills-${attr}-container`);
        if (!container) continue;
        container.innerHTML = '';
        skills.forEach(skill => {
            const safeId = getSafeSkillId(skill);
            const maxSkill = window.currentGlobalMaxSkill || 20;
            const div = document.createElement('div');
            div.className = 'flex justify-between items-center bg-black/40 p-2 rounded border border-zinc-900 hover:border-zinc-700 transition gap-1';
            div.innerHTML = `
                <div class="flex items-center gap-1.5">
                    <button type="button" onclick="rollSkillDice('${skill}', '${attr}', '${safeId}')" title="Rolar ${skill}" class="w-6 h-6 flex items-center justify-center border border-zinc-700 hover:border-white rounded text-xs transition bg-zinc-900">🎲</button>
                    <span class="text-xs">${skill}</span>
                </div>
                <div class="flex items-center gap-1">
                    <button type="button" onclick="adjustSkill('${safeId}', -1)" class="w-6 h-6 border border-zinc-700 rounded text-xs font-bold hover:border-white">-</button>
                    <input type="number" id="${safeId}" value="0" min="0" max="${maxSkill}" onchange="validateSkills(); markDirtyAndSave();" class="w-10 text-center text-xs p-0.5 border rounded">
                    <button type="button" onclick="adjustSkill('${safeId}', 1)" class="w-6 h-6 border border-zinc-700 rounded text-xs font-bold hover:border-white">+</button>
                </div>
            `;
            container.appendChild(div);
        });
    }
}

// Vida = (Vigor + Fortitude) x 20 · Chakra = perícia Chakra x 100
function calculateMaxVitalsForData(vigor, fortitude, chakra) {
    const r = window.vitalRules;
    return {
        maxPv: (parseAttrValue(vigor) + parseAttrValue(fortitude)) * r.lifePerPoint,
        maxPp: parseAttrValue(chakra) * r.chakraPerPoint
    };
}

// Os mesmos valores a partir de uma ficha salva (painel do Mestre).
function maxVitalsOfSavedCharacter(p) {
    const skills = p.skills || {};
    return calculateMaxVitalsForData(p.attrVigor, skills[getSafeSkillId('Fortitude')], skills[getSafeSkillId('Chakra')]);
}

window.calculateVitals = function() {
    const vigor = document.getElementById('attr-vigor').value;
    const fortitude = (document.getElementById(getSafeSkillId('Fortitude')) || {}).value;
    const chakra = (document.getElementById(getSafeSkillId('Chakra')) || {}).value;
    const { maxPv, maxPp } = calculateMaxVitalsForData(vigor, fortitude, chakra);
    document.getElementById('max-pv').innerText = maxPv;
    document.getElementById('max-pp').innerText = maxPp;
    updateVitalProgressBars();
    if (typeof updateJutsuChakra === 'function') updateJutsuChakra();
};

// Quando o máximo cai (ex.: tirou um ponto de Vigor), a Vida/Chakra atual não passa dele.
function clampVitalsToMax() {
    const pv = document.getElementById('current-pv');
    const pp = document.getElementById('current-pp');
    const maxPv = parseInt(document.getElementById('max-pv').innerText, 10) || 0;
    const maxPp = parseInt(document.getElementById('max-pp').innerText, 10) || 0;
    if ((parseInt(pv.value, 10) || 0) > maxPv) pv.value = maxPv;
    if ((parseInt(pp.value, 10) || 0) > maxPp) pp.value = maxPp;
    updateVitalProgressBars();
}

window.adjustAttribute = function(attrName, amount) {
    const input = document.getElementById(`attr-${attrName}`);
    let val = parseAttrValue(input.value) + amount;
    if (val < 0) val = 0;
    const maxAttr = window.currentGlobalMaxAttr || 5;
    if (val > maxAttr) val = maxAttr;
    input.value = val;
    validateAttributes();
    calculateVitals();
    markDirtyAndSave();
};

window.validateAttributes = function() {
    const v = parseAttrValue(document.getElementById('attr-vigor').value);
    const d = parseAttrValue(document.getElementById('attr-destreza').value);
    const m = parseAttrValue(document.getElementById('attr-mente').value);
    const det = parseAttrValue(document.getElementById('attr-determinacao').value);

    const maxAttr = window.currentGlobalMaxAttr || 5;
    const mapVals = { vigor: v, destreza: d, mente: m, determinacao: det };

    ['vigor', 'destreza', 'mente', 'determinacao'].forEach(a => {
        const inp = document.getElementById(`attr-${a}`);
        if (inp) {
            inp.min = 0;
            inp.max = maxAttr;
            if (mapVals[a] > maxAttr) {
                inp.value = maxAttr;
                mapVals[a] = maxAttr;
            } else {
                inp.value = mapVals[a];
            }
        }
        const poolEl = document.getElementById(`pool-${a}`);
        if (poolEl) {
            poolEl.innerText = mapVals[a] === 0 ? "2d20 - Pior" : `${mapVals[a]}d20`;
        }
    });

    calculateVitals();
};

window.adjustSkill = function(skillId, amount) {
    const input = document.getElementById(skillId);
    if (!input) return;
    let val = (parseInt(input.value, 10) || 0) + amount;
    if (val < 0) val = 0;
    const maxSkill = window.currentGlobalMaxSkill || 20;
    if (val > maxSkill) val = maxSkill;
    input.value = val;
    validateSkills();
    clampVitalsToMax();
    markDirtyAndSave();
};

window.validateSkills = function() {
    const maxSkill = window.currentGlobalMaxSkill || 20;
    for (const skills of Object.values(window.skillsConfig)) {
        skills.forEach(skill => {
            const safeId = getSafeSkillId(skill);
            const input = document.getElementById(safeId);
            if (input) {
                input.max = maxSkill;
                let val = parseInt(input.value, 10) || 0;
                if (val > maxSkill) input.value = maxSkill;
            }
        });
    }
    calculateVitals();
};

function updateLimitsUI() {
    validateAttributes();
    validateSkills();
}
