// Dados do sistema do RPG Mundo Shinobi (Naruto).
// Tirados da ficha "fichamundoshinobi.docx" e das regras do Discord.

// Perícias de cada atributo, na ordem da ficha.
window.skillsConfig = {
    vigor: ["Atletismo", "Fortitude"],
    destreza: ["Acrobacia", "Furtividade", "Iniciativa", "Crime", "Pontaria", "Reflexos"],
    mente: ["Atualidades", "Medicina", "Ofícios", "Percepção", "Chakra"],
    determinacao: ["Diplomacia", "Enganação", "Intimidação", "Intuição", "Sobrevivência", "Vontade"]
};

window.attrLabels = {
    vigor: "Vigor",
    destreza: "Destreza",
    mente: "Mente",
    determinacao: "Determinação"
};

// Técnicas ninja da ficha (valores próprios, fora dos atributos).
window.ninjaArts = ["Taijutsu", "Ninjutsu", "Genjutsu"];

// Vida = (Vigor + Fortitude) x 20  ·  Chakra = perícia Chakra x 100
window.vitalRules = {
    lifePerPoint: 20,
    chakraPerPoint: 100
};

// Talentos: todo personagem começa com 10 pontos para distribuir.
window.talentPointsStart = 10;

// Lista de talentos disponíveis (nome, custo, descrição).
// Preencher com a lista do Discord: { name: "Clã Uchiha", cost: 10, desc: "..." }
window.talentCatalog = [];

// Elementos. O sorteio usa só os cinco básicos; os outros vêm de clãs (ex.: Yuki com gelo).
window.basicElements = ["Fogo", "Vento", "Raio", "Terra", "Água"];
window.allElementsList = ["Fogo", "Vento", "Raio", "Terra", "Água", "Gelo", "Madeira", "Lava", "Tempestade", "Areia", "Cristal", "Explosão", "Vapor"];

// Regras rápidas (janela "Regras do Sistema").
window.systemRules = [
    {
        title: "Talentos",
        text: "Todo personagem começa com 10 pontos de talento para distribuir. Cada talento tem um custo diferente (5, 10 pontos, etc.), e a escolha depende do que você quer para o seu personagem: clã, Jinchuuriki, Rinnegan, Portões, e por aí vai. Consulte a lista de talentos disponíveis para ver as opções e os custos de cada um.\n\nVocê pode ser de um clã que tem talento sem gastar pontos, mas não vai ter os benefícios (como o Sharingan) até o final do jogo."
    },
    {
        title: "Elemento do Personagem",
        text: "O elemento é sorteado no dado, e o narrador precisa estar presente durante a criação da ficha.\n\nExceção: se o personagem pertence a um clã que já vem com domínio de elemento fixo (ex.: Uchiha com fogo, Yuki com gelo), não precisa rodar o dado: o elemento já vem definido pelo clã."
    },
    {
        title: "Cálculo de Vida",
        text: "(Vigor + Fortitude) × 20"
    },
    {
        title: "Cálculo de Chakra",
        text: "Chakra × 100 (a perícia Chakra, em Mente)"
    }
];
