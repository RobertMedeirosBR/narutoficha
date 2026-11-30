'use strict';
// Aba NPCs Importantes: a lore do grupo, compartilhada por todos.
// Cada NPC é um documento em npcs/{id} no Firestore, ouvido em tempo real
// (ver regra "npcs" em firestore.rules). Não depende de qual ficha está aberta.

window.loreNpcs = [];
let npcUnsubscribe = null;
let editingNpcId = null;
let editingNpcPortrait = '';

const NPC_RELATIONS = {
    'Aliado': '#44702C',
    'Neutro': '#8F7656',
    'Rival': '#E8801F',
    'Inimigo': '#B3261E',
    'Desconhecido': '#2B4A9E'
};
const NPC_IMAGE_LIMITS_LORE = { maxWidth: 500, maxHeight: 660, maxBytes: 120 * 1024 };

function setNpcStatus(text) {
    const el = document.getElementById('npc-status');
    if (el) el.textContent = text;
}

// Começa a ouvir a coleção na primeira vez que a aba abre.
window.startNpcSync = function() {
    renderNpcs();
    if (npcUnsubscribe || typeof onSnapshot !== 'function' || !window.db) {
        if (!window.db) setNpcStatus('Sem conexão com a nuvem.');
        return;
    }
    setNpcStatus('Carregando...');
    npcUnsubscribe = onSnapshot(collection(db, 'npcs'), snap => {
        window.loreNpcs = snap.docs.map(d => ({ id: d.id, ...d.data() }))
            .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR'));
        setNpcStatus(`${window.loreNpcs.length} NPC${window.loreNpcs.length === 1 ? '' : 's'} · ao vivo`);
        renderNpcs();
    }, err => {
        console.error(err);
        npcUnsubscribe = null;
        setNpcStatus(err && err.code === 'permission-denied'
            ? 'O Firebase recusou: falta publicar a regra "npcs" no Firestore.'
            : 'Não consegui carregar os NPCs.');
    });
};

window.renderNpcs = function() {
    const list = document.getElementById('npc-list');
    if (!list) return;
    const q = (document.getElementById('npc-search').value || '').trim().toLowerCase();
    const shown = window.loreNpcs.filter(n => !q ||
        [n.name, n.village, n.clan, n.rank, n.relation, n.lore].some(v => String(v || '').toLowerCase().includes(q)));

    if (!shown.length) {
        list.innerHTML = `<p class="text-sm italic text-zinc-500 sm:col-span-2 lg:col-span-3">${window.loreNpcs.length
            ? 'Nenhum NPC encontrado.'
            : 'Nenhum NPC ainda. Clique em "+ Novo NPC" para registrar o primeiro.'}</p>`;
        return;
    }

    list.innerHTML = shown.map(n => {
        const color = NPC_RELATIONS[n.relation] || NPC_RELATIONS.Desconhecido;
        const meta = [n.village, n.clan, n.rank].filter(Boolean).map(escapeHtml).join(' · ');
        const portrait = n.portrait && isImageSource(n.portrait)
            ? `<img ${imgSrcAttr(n.portrait)} alt="">`
            : `<span>${escapeHtml((n.name || '?').trim().charAt(0).toUpperCase())}</span>`;
        return `
        <button type="button" class="npc-card" style="--rel:${color}" onclick="openNpcEditor('${n.id}')">
            <div class="npc-thumb">${portrait}</div>
            <div class="npc-body">
                <div class="npc-name">${escapeHtml(n.name || 'Sem nome')}</div>
                ${meta ? `<div class="npc-meta">${meta}</div>` : ''}
                <span class="npc-rel">${escapeHtml(n.relation || 'Desconhecido')}</span>
                ${n.lore ? `<p class="npc-lore">${escapeHtml(n.lore)}</p>` : ''}
                ${n.author ? `<div class="npc-author">por ${escapeHtml(n.author)}</div>` : ''}
            </div>
        </button>`;
    }).join('');
};

window.previewNpcPortrait = function(src) {
    const img = document.getElementById('npc-edit-img');
    const ph = document.getElementById('npc-edit-placeholder');
    const ok = src && isImageSource(src);
    img.classList.toggle('hidden', !ok);
    ph.classList.toggle('hidden', !!ok);
    if (!ok) { img.removeAttribute('src'); return; }
    if (isUploadedImage(src)) {
        resolveImageSource(src).then(data => { img.src = data; }).catch(() => {});
    } else {
        img.src = src;
    }
};

window.openNpcEditor = function(id) {
    const n = id ? window.loreNpcs.find(x => x.id === id) : null;
    editingNpcId = n ? n.id : null;
    editingNpcPortrait = n && n.portrait ? n.portrait : '';
    document.getElementById('npc-modal-title').textContent = n ? (n.name || 'NPC') : 'Novo NPC';
    document.getElementById('npc-name').value = n ? n.name || '' : '';
    document.getElementById('npc-village').value = n ? n.village || '' : '';
    document.getElementById('npc-clan').value = n ? n.clan || '' : '';
    document.getElementById('npc-rank').value = n ? n.rank || '' : '';
    document.getElementById('npc-relation').value = n && NPC_RELATIONS[n.relation] ? n.relation : 'Desconhecido';
    document.getElementById('npc-lore').value = n ? n.lore || '' : '';
    const nameField = document.getElementById('char-name');
    document.getElementById('npc-author').value = n ? n.author || '' : (document.getElementById('player-name').value || (nameField ? nameField.value : '') || '');
    const portraitInput = document.getElementById('npc-portrait');
    const uploaded = isUploadedImage(editingNpcPortrait);
    portraitInput.value = uploaded ? '' : editingNpcPortrait;
    portraitInput.placeholder = uploaded ? 'imagem enviada do aparelho ✓' : 'https://...';
    document.getElementById('npc-upload-status').textContent = '';
    document.getElementById('npc-delete-btn').classList.toggle('hidden', !n);
    previewNpcPortrait(editingNpcPortrait);
    document.getElementById('npc-modal').classList.remove('hidden');
    document.getElementById('npc-name').focus();
};

window.closeNpcEditor = function() {
    document.getElementById('npc-modal').classList.add('hidden');
    editingNpcId = null;
};

window.onNpcFileChosen = async function(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const status = document.getElementById('npc-upload-status');
    status.textContent = 'Enviando...';
    try {
        const { ref, bytes } = await uploadImageFile(file, NPC_IMAGE_LIMITS_LORE);
        editingNpcPortrait = ref;
        const input = document.getElementById('npc-portrait');
        input.value = '';
        input.placeholder = 'imagem enviada do aparelho ✓';
        previewNpcPortrait(ref);
        status.textContent = `Enviada (${Math.round(bytes / 1024)} KB).`;
    } catch (e) {
        console.error(e);
        status.textContent = imageUploadErrorMessage(e);
    }
};

window.saveNpc = async function(event) {
    event.preventDefault();
    const name = document.getElementById('npc-name').value.trim();
    if (!name) { showToast('Dê um nome ao NPC.', 'error'); return; }
    const typed = document.getElementById('npc-portrait').value.trim();
    const portrait = typed ? (isImageSource(typed) ? typed : '') : (isUploadedImage(editingNpcPortrait) ? editingNpcPortrait : '');
    const data = {
        name,
        portrait,
        village: document.getElementById('npc-village').value.trim(),
        clan: document.getElementById('npc-clan').value.trim(),
        rank: document.getElementById('npc-rank').value.trim(),
        relation: document.getElementById('npc-relation').value,
        lore: document.getElementById('npc-lore').value.trim(),
        author: document.getElementById('npc-author').value.trim(),
        updatedAt: Date.now()
    };
    const id = editingNpcId || randomImageId();
    try {
        await setDoc(doc(db, 'npcs', id), data);
        showToast(`NPC "${name}" salvo!`, 'success');
        closeNpcEditor();
    } catch (e) {
        console.error(e);
        showToast(e && e.code === 'permission-denied'
            ? 'O Firebase recusou: falta publicar a regra "npcs".'
            : 'Não consegui salvar o NPC.', 'error');
    }
};

window.deleteNpc = async function() {
    if (!editingNpcId) return;
    const n = window.loreNpcs.find(x => x.id === editingNpcId);
    if (!(await askConfirm(`Apagar o NPC "${n ? n.name : ''}" para todo mundo?`))) return;
    try {
        await deleteDoc(doc(db, 'npcs', editingNpcId));
        showToast('NPC apagado.', 'info');
        closeNpcEditor();
    } catch (e) {
        console.error(e);
        showToast('Não consegui apagar o NPC.', 'error');
    }
};

document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !document.getElementById('npc-modal').classList.contains('hidden')) closeNpcEditor();
});
