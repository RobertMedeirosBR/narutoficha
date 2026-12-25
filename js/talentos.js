'use strict';
// Aba Talentos: os talentos que formam o personagem.
// Todo personagem começa com 10 pontos (data.js > talentPointsStart) e cada talento tem um custo.
// Ficam dentro da ficha (campo "talents" em getCharacterData).
// A lista do sistema fica em data.js > talentCatalog; também dá para escrever um talento à mão.

window.talents = [];

function normalizeTalent(t) {
    t = t || {};
    return {
        name: String(t.name || ''),
        cost: Math.max(0, parseInt(t.cost, 10) || 0),
        desc: String(t.desc || '')
    };
}

// Imagem do talento na lista do sistema (data.js > img). Os GIFs do Discord são .mp4 sem som.
function talentImageHtml(name) {
    const base = window.talentCatalog.find(t => t.name === name);
    if (!base || !base.img) return '';
    const src = escapeHtml(base.img);
    return base.img.endsWith('.mp4')
        ? `<video class="talent-img" src="${src}" autoplay loop muted playsinline aria-hidden="true"></video>`
        : `<img class="talent-img" src="${src}" alt="" loading="lazy">`;
}

function talentPointsUsed() {
    return window.talents.reduce((sum, t) => sum + (t.cost || 0), 0);
}

function updateTalentPoints() {
    const total = window.talentPointsStart;
    const used = talentPointsUsed();
    const left = total - used;
    const el = document.getElementById('talent-points');
    if (!el) return;
    el.classList.toggle('over', left < 0);
    el.innerHTML = `
        <span class="talent-points-num">${left}</span>
        <span class="talent-points-label">${left < 0 ? 'pontos acima do limite' : `ponto${left === 1 ? '' : 's'} livre${left === 1 ? '' : 's'}`}<br><small>${used} de ${total} usados</small></span>
    `;
}

window.addTalent = function(fromCatalog) {
    const base = fromCatalog !== undefined ? window.talentCatalog[fromCatalog] : null;
    if (base && window.talents.some(t => t.name === base.name)) {
        showToast(`"${base.name}" já está na ficha.`, 'info');
        return;
    }
    window.talents.push(normalizeTalent(base || {}));
    renderTalents();
    markDirtyAndSave();
    if (!base) {
        const last = document.querySelector(`[data-talent-name="${window.talents.length - 1}"]`);
        if (last) last.focus();
    }
};

window.updateTalent = function(idx, field, value) {
    const t = window.talents[idx];
    if (!t) return;
    t[field] = field === 'cost' ? Math.max(0, parseInt(value, 10) || 0) : value;
    if (field === 'cost') updateTalentPoints();
    markDirtyAndSave();
};

window.removeTalent = async function(idx) {
    const t = window.talents[idx];
    if (!t) return;
    if ((t.name.trim() || t.desc.trim()) && !(await askConfirm(`Remover o talento "${t.name || 'sem nome'}"?`))) return;
    window.talents.splice(idx, 1);
    renderTalents();
    markDirtyAndSave();
};

function renderTalentCatalog() {
    const box = document.getElementById('talent-catalog');
    if (!box) return;
    if (!window.talentCatalog.length) {
        box.innerHTML = '<p class="text-sm italic text-zinc-500">A lista de talentos do sistema ainda não foi cadastrada. Por enquanto, use "+ Talento à mão" e escreva o nome e o custo.</p>';
        return;
    }
    const left = window.talentPointsStart - talentPointsUsed();
    box.innerHTML = window.talentCatalog.map((t, i) => {
        const owned = window.talents.some(x => x.name === t.name);
        const tooExpensive = !owned && t.cost > left;
        const newGroup = t.group && (i === 0 || window.talentCatalog[i - 1].group !== t.group);
        return `
            ${newGroup ? `<h4 class="rules-title talent-group">${escapeHtml(t.group === 'Clã' ? 'Talentos de Clã' : 'Talentos ' + t.group)}</h4>` : ''}
            <button type="button" class="talent-option${owned ? ' owned' : ''}" ${owned ? 'disabled' : ''} onclick="addTalent(${i})">
                ${talentImageHtml(t.name)}
                <span class="talent-option-cost">${t.cost}</span>
                <span class="talent-option-text">
                    <span class="block font-bold">${escapeHtml(t.name)}${owned ? ' ✓' : ''}</span>
                    ${t.desc ? `<span class="block text-xs text-zinc-400">${escapeHtml(t.desc)}</span>` : ''}
                    ${tooExpensive ? '<span class="block text-[11px] text-red-400">pontos insuficientes</span>' : ''}
                </span>
            </button>`;
    }).join('');
}

window.renderTalents = function() {
    updateTalentPoints();
    renderTalentCatalog();
    const list = document.getElementById('talent-list');
    if (!list) return;
    if (!window.talents.length) {
        list.innerHTML = '<p class="text-sm italic text-zinc-500">Nenhum talento escolhido ainda.</p>';
        return;
    }
    list.innerHTML = window.talents.map((t, idx) => `
        <article class="inv-card talent-card">
            ${talentImageHtml(t.name)}
            <div class="talent-card-body">
            <header class="flex items-start gap-3">
                <input type="text" value="${escapeHtml(t.name)}" placeholder="Nome do talento" aria-label="Nome do talento" class="inv-name" data-talent-name="${idx}" oninput="updateTalent(${idx}, 'name', this.value)">
                <label class="talent-cost" title="Custo em pontos de talento">
                    <input type="number" min="0" max="99" value="${t.cost}" aria-label="Custo" oninput="updateTalent(${idx}, 'cost', this.value)">
                    <span>pts</span>
                </label>
                <button type="button" onclick="removeTalent(${idx})" aria-label="Remover talento" title="Remover talento" class="inv-remove">✕</button>
            </header>
            <textarea rows="2" placeholder="O que o talento dá ao personagem..." aria-label="Descrição do talento" class="inv-desc" oninput="updateTalent(${idx}, 'desc', this.value); autoGrowTextarea(this)">${escapeHtml(t.desc)}</textarea>
            </div>
        </article>
    `).join('');
    list.querySelectorAll('.inv-desc').forEach(autoGrowTextarea);
};
