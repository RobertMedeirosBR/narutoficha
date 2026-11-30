'use strict';
// Aba Jutsus: as técnicas do personagem (Taijutsu, Ninjutsu, Genjutsu...).
// Ficam dentro da ficha (campo "jutsus" em getCharacterData).
// "Usar" gasta o chakra da ficha e rola a fórmula de dados do jutsu (ex.: 2d6+3).

window.jutsuCategories = ['Taijutsu', 'Ninjutsu', 'Genjutsu', 'Outro'];
window.jutsus = [];
let jutsuFilter = 'Todos';

function normalizeJutsu(j) {
    j = j || {};
    return {
        name: String(j.name || ''),
        category: window.jutsuCategories.includes(j.category) ? j.category : 'Ninjutsu',
        rank: String(j.rank || ''),
        cost: Math.max(0, parseInt(j.cost, 10) || 0),
        dice: String(j.dice || ''),
        desc: String(j.desc || '')
    };
}

function currentChakra() {
    return parseInt(document.getElementById('current-pp').value, 10) || 0;
}

window.updateJutsuChakra = function() {
    const el = document.getElementById('jutsu-chakra');
    if (el) el.textContent = `${currentChakra()} / ${document.getElementById('max-pp').innerText}`;
};

window.addJutsu = function() {
    const category = jutsuFilter !== 'Todos' ? jutsuFilter : 'Ninjutsu';
    window.jutsus.unshift(normalizeJutsu({ category }));
    renderJutsus();
    markDirtyAndSave();
    const first = document.querySelector('[data-jutsu-name="0"]');
    if (first) first.focus();
};

window.updateJutsu = function(idx, field, value) {
    const j = window.jutsus[idx];
    if (!j) return;
    j[field] = field === 'cost' ? Math.max(0, parseInt(value, 10) || 0) : value;
    if (field === 'category') renderJutsus();
    markDirtyAndSave();
};

window.removeJutsu = async function(idx) {
    const j = window.jutsus[idx];
    if (!j) return;
    if ((j.name.trim() || j.desc.trim()) && !(await askConfirm(`Remover o jutsu "${j.name || 'sem nome'}"?`))) return;
    window.jutsus.splice(idx, 1);
    renderJutsus();
    markDirtyAndSave();
};

window.setJutsuFilter = function(cat) {
    jutsuFilter = cat;
    renderJutsus();
};

window.renderJutsus = function() {
    updateJutsuChakra();
    const list = document.getElementById('jutsu-list');
    const filterBar = document.getElementById('jutsu-filter');
    if (!list) return;

    const counts = {};
    window.jutsus.forEach(j => { counts[j.category] = (counts[j.category] || 0) + 1; });
    filterBar.innerHTML = ['Todos', ...window.jutsuCategories].map(cat => {
        const n = cat === 'Todos' ? window.jutsus.length : (counts[cat] || 0);
        return `<button type="button" onclick="setJutsuFilter('${cat}')" class="talent-chip${cat === jutsuFilter ? ' on' : ''}">${cat} <span>${n}</span></button>`;
    }).join('');

    const shown = window.jutsus.map((j, idx) => ({ j, idx }))
        .filter(({ j }) => jutsuFilter === 'Todos' || j.category === jutsuFilter);
    if (!shown.length) {
        list.innerHTML = `<p class="text-sm italic text-zinc-500 md:col-span-2">${window.jutsus.length
            ? 'Nenhum jutsu nessa categoria.' : 'Nenhum jutsu ainda. Clique em "+ Novo Jutsu".'}</p>`;
        return;
    }

    list.innerHTML = shown.map(({ j, idx }) => `
        <article class="inv-card jutsu-card" data-cat="${j.category}">
            <header class="flex items-start gap-3">
                <input type="text" value="${escapeHtml(j.name)}" placeholder="Nome do jutsu" aria-label="Nome do jutsu" class="inv-name" data-jutsu-name="${idx}" oninput="updateJutsu(${idx}, 'name', this.value)">
                <button type="button" onclick="removeJutsu(${idx})" aria-label="Remover jutsu" title="Remover jutsu" class="inv-remove">✕</button>
            </header>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
                <label class="text-[11px] uppercase tracking-wider text-zinc-400">Tipo
                    <select class="w-full text-xs p-1 mt-0.5" onchange="updateJutsu(${idx}, 'category', this.value)">
                        ${window.jutsuCategories.map(c => `<option${c === j.category ? ' selected' : ''}>${c}</option>`).join('')}
                    </select>
                </label>
                <label class="text-[11px] uppercase tracking-wider text-zinc-400">Rank
                    <input type="text" value="${escapeHtml(j.rank)}" placeholder="D, C, B..." class="w-full text-sm" oninput="updateJutsu(${idx}, 'rank', this.value)">
                </label>
                <label class="text-[11px] uppercase tracking-wider text-zinc-400">Chakra
                    <input type="number" min="0" value="${j.cost}" class="w-full text-sm" oninput="updateJutsu(${idx}, 'cost', this.value)">
                </label>
                <label class="text-[11px] uppercase tracking-wider text-zinc-400">Dados
                    <input type="text" value="${escapeHtml(j.dice)}" placeholder="2d6+3" class="w-full text-sm" oninput="updateJutsu(${idx}, 'dice', this.value)">
                </label>
            </div>
            <textarea rows="2" placeholder="Selos, efeito, alcance, condições..." aria-label="Descrição do jutsu" class="inv-desc" oninput="updateJutsu(${idx}, 'desc', this.value); autoGrowTextarea(this)">${escapeHtml(j.desc)}</textarea>
            <button type="button" onclick="useJutsu(${idx})" class="self-start px-4 py-1.5 text-xs uppercase tracking-wider border border-white bg-white text-black rounded font-bold">Usar${j.cost ? ` · ${j.cost} chakra` : ''}</button>
        </article>
    `).join('');
    list.querySelectorAll('.inv-desc').forEach(autoGrowTextarea);
};

// "2d6+3", "1d20", "3d8-2". Devolve null se não for uma fórmula.
function parseAndRollFormula(formula) {
    if (!formula || !formula.trim()) return null;
    const clean = formula.toLowerCase().replace(/\s+/g, '');
    const match = clean.match(/^(\d+)d(\d+)([+-]\d+)?$/);
    if (!match) return null;
    const count = Math.min(100, parseInt(match[1], 10));
    const sides = Math.max(1, parseInt(match[2], 10));
    const mod = match[3] ? parseInt(match[3], 10) : 0;
    const rolls = [];
    let sum = 0;
    for (let i = 0; i < count; i++) {
        const r = Math.floor(Math.random() * sides) + 1;
        rolls.push(r);
        sum += r;
    }
    return { total: sum + mod, rolls, mod, formula: clean };
}

window.useJutsu = function(idx) {
    const j = window.jutsus[idx];
    if (!j) return;
    const chakra = currentChakra();
    if (j.cost > chakra) {
        showToast(`Chakra insuficiente: ${j.name || 'o jutsu'} custa ${j.cost} (você tem ${chakra}).`, 'error');
        return;
    }
    const left = chakra - j.cost;
    document.getElementById('current-pp').value = left;
    onVitalsInput();

    const charName = document.getElementById('char-name').value.trim() || 'Personagem';
    const roll = parseAndRollFormula(j.dice);
    const modStr = roll && roll.mod ? ` ${roll.mod > 0 ? '+' : '−'} ${Math.abs(roll.mod)}` : '';
    document.getElementById('dice-result-content').innerHTML = `
        <p class="text-sm text-zinc-500 italic">${escapeHtml(charName)} usou</p>
        <p class="monster-title text-3xl">${escapeHtml(j.name || 'Jutsu')}</p>
        <p class="text-xs uppercase tracking-widest text-zinc-400">${escapeHtml(j.category)}${j.rank ? ' · Rank ' + escapeHtml(j.rank) : ''}</p>
        ${roll ? buildDiceNumberHtml(roll.total, false, false) + `<p class="text-sm text-zinc-500 italic">${escapeHtml(roll.formula)} [${roll.rolls.join(', ')}]${modStr}</p>` : ''}
        ${j.cost ? `<p class="text-sm text-blue-400 mt-2">−${j.cost} chakra · restam ${left}</p>` : ''}
        ${j.desc ? `<p class="text-sm text-zinc-300 mt-3 text-left whitespace-pre-line">${escapeHtml(j.desc)}</p>` : ''}
    `;
    document.getElementById('dice-modal').classList.remove('hidden');
    applyDiceModalAnimation(false, false);

    logPlayerRoll({
        charName,
        type: 'Jutsu',
        title: j.name || 'Jutsu',
        total: roll ? roll.total : (j.cost ? `${j.cost} chakra` : '—'),
        details: `${j.category}${j.cost ? ` · −${j.cost} chakra` : ''}${roll ? ` · ${roll.formula} [${roll.rolls.join(', ')}]${modStr}` : ''}`
    });
};
