'use strict';
// Aba Talentos: os talentos que formam o personagem.
// Ficam dentro da ficha (campo "talents" em getCharacterData), então salvam
// junto com ela, na nuvem e no rascunho local.
// As categorias são provisórias: trocar quando o sistema do Discord chegar.

window.talentCategories = ['Origem', 'Treinamento', 'Dom', 'Técnica', 'Outro'];
window.talents = [];
let talentFilter = 'Todos';

function normalizeTalent(t) {
    t = t || {};
    return {
        name: String(t.name || ''),
        category: window.talentCategories.includes(t.category) ? t.category : window.talentCategories[0],
        requirement: String(t.requirement || ''),
        desc: String(t.desc || '')
    };
}

window.addTalent = function() {
    const category = talentFilter !== 'Todos' ? talentFilter : window.talentCategories[0];
    window.talents.unshift(normalizeTalent({ category }));
    renderTalents();
    markDirtyAndSave();
    const first = document.querySelector('[data-talent-name="0"]');
    if (first) first.focus();
};

window.updateTalent = function(idx, field, value) {
    const t = window.talents[idx];
    if (!t) return;
    t[field] = value;
    if (field === 'category') renderTalents();
    else updateTalentCount();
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

window.setTalentFilter = function(cat) {
    talentFilter = cat;
    renderTalents();
};

function updateTalentCount() {
    const el = document.getElementById('talent-count');
    if (el) el.textContent = `${window.talents.length} talento${window.talents.length === 1 ? '' : 's'}`;
}

window.renderTalents = function() {
    const list = document.getElementById('talent-list');
    const filterBar = document.getElementById('talent-filter');
    if (!list) return;
    updateTalentCount();

    const counts = {};
    window.talents.forEach(t => { counts[t.category] = (counts[t.category] || 0) + 1; });
    filterBar.innerHTML = ['Todos', ...window.talentCategories].map(cat => {
        const n = cat === 'Todos' ? window.talents.length : (counts[cat] || 0);
        const on = cat === talentFilter;
        return `<button type="button" onclick="setTalentFilter('${cat}')" class="talent-chip${on ? ' on' : ''}">${escapeHtml(cat)} <span>${n}</span></button>`;
    }).join('');

    const shown = window.talents
        .map((t, idx) => ({ t, idx }))
        .filter(({ t }) => talentFilter === 'Todos' || t.category === talentFilter);

    if (!shown.length) {
        list.innerHTML = `<p class="text-sm italic text-zinc-500 md:col-span-2">${window.talents.length
            ? 'Nenhum talento nessa categoria.'
            : 'Nenhum talento ainda. Clique em "+ Adicionar Talento" para começar a montar o seu ninja.'}</p>`;
        return;
    }

    list.innerHTML = shown.map(({ t, idx }) => `
        <article class="inv-card talent-card">
            <header class="flex items-start gap-3">
                <input type="text" value="${escapeHtml(t.name)}" placeholder="Nome do talento" aria-label="Nome do talento" class="inv-name" data-talent-name="${idx}" oninput="updateTalent(${idx}, 'name', this.value)">
                <button type="button" onclick="removeTalent(${idx})" aria-label="Remover talento" title="Remover talento" class="inv-remove">✕</button>
            </header>
            <div class="flex flex-wrap gap-2 items-center">
                <select aria-label="Categoria" class="text-xs p-1" onchange="updateTalent(${idx}, 'category', this.value)">
                    ${window.talentCategories.map(c => `<option${c === t.category ? ' selected' : ''}>${escapeHtml(c)}</option>`).join('')}
                </select>
                <input type="text" value="${escapeHtml(t.requirement)}" placeholder="Requisito / custo" aria-label="Requisito ou custo" class="text-xs flex-1 min-w-[120px]" oninput="updateTalent(${idx}, 'requirement', this.value)">
            </div>
            <textarea rows="3" placeholder="O que o talento faz, de onde veio, como entra na história..." aria-label="Descrição do talento" class="inv-desc" oninput="updateTalent(${idx}, 'desc', this.value); autoGrowTextarea(this)">${escapeHtml(t.desc)}</textarea>
        </article>
    `).join('');
    list.querySelectorAll('.inv-desc').forEach(autoGrowTextarea);
};
