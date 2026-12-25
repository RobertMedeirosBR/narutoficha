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
// Atributo que cada arte usa na rolagem.
window.ninjaArtAttrs = { Taijutsu: "destreza", Ninjutsu: "mente", Genjutsu: "determinacao" };

// Vida = (Vigor + Fortitude) x 20  ·  Chakra = perícia Chakra x 100
window.vitalRules = {
    lifePerPoint: 20,
    chakraPerPoint: 100
};

// Talentos: todo personagem começa com 10 pontos para distribuir.
window.talentPointsStart = 10;

// Lista de talentos disponíveis (nome, custo, grupo, imagem opcional, descrição).
// Copiada do canal #talentos do Discord. O grupo vira o título na aba Talentos.
window.talentCatalog = [
    { name: "Jinchuuriki", cost: 10, group: "Gerais", img: "img/talentos/jinchuuriki.webp", desc: "Você é o hospedeiro de uma Bijuu, uma besta com cauda de poder descomunal, ganhando acesso a uma reserva de chakra monstruosa e transformações poderosas." },
    { name: "Rinnegan", cost: 10, group: "Gerais", img: "img/talentos/rinnegan.webp", desc: "Você desperta o olho considerado o mais poderoso entre os doujutsu, capaz de controlar os Seis Caminhos, invocar o Rei dos Infernos, manipular gravidade e até reviver os mortos." },
    { name: "Oito Portões Internos", cost: 5, group: "Gerais", img: "img/talentos/oito-portoes-internos.webp", desc: "Seu corpo é capaz de abrir os Oito Portões, liberando o chakra normalmente trancado, concedendo força e velocidade sobre-humanas a um custo físico extremo." },
    { name: "Escolher ou Criar Kekkei Genkai", cost: 5, group: "Gerais", desc: "Você nasceu com uma linhagem sanguínea especial. Pode escolher um Kekkei Genkai já existente no mundo shinobi ou criar uma linhagem totalmente nova e exclusiva para o seu personagem." },
    { name: "Equipamento da Névoa", cost: 5, group: "Gerais", img: "img/talentos/equipamento-da-nevoa.webp", desc: "Você possui uma das lendárias espadas ninjas de Kirigakure, armas forjadas com chakra próprio, cada uma com uma habilidade única — desde absorver chakra até se transformar conforme a vontade do portador." },
    { name: "Elemento Extra", cost: 3, group: "Gerais", desc: "Você desenvolveu afinidade com uma natureza de chakra além da sua principal, ampliando seu leque de jutsus disponíveis em combate." },
    { name: "Usuário de Ninjutsu Fortificado", cost: 3, group: "Gerais", desc: "Seus jutsus de ninjutsu causam mais dano e gastam menos chakra que o normal, refletindo um talento natural nessa vertente do combate." },
    { name: "Usuário de Taijutsu Fortificado", cost: 3, group: "Gerais", desc: "Seus golpes corpo a corpo são mais fortes e rápidos que o normal, tornando você uma ameaça mesmo sem depender de jutsus." },
    { name: "Usuário de Genjutsu Fortificado", cost: 3, group: "Gerais", desc: "Suas ilusões são mais difíceis de detectar e quebrar, tornando você um mestre em manipular a mente do inimigo." },
    { name: "Especialista em Armas", cost: 3, group: "Gerais", desc: "Você teve treinamento intenso com uma arma específica (espada, kunai, correntes, etc), tornando-se excepcionalmente preciso e letal com ela." },
    { name: "Fuinjutsu Avançado", cost: 3, group: "Gerais", desc: "Você tem talento excepcional com selos, criando e desativando Fuinjutsu com mais facilidade que a maioria dos shinobi." },
    { name: "Mestre das Invocações", cost: 3, group: "Gerais", desc: "Você firmou um contrato de invocação com um clã animal (sapos, cobras, lesmas, etc), podendo chamá-los para lutar ao seu lado." },
    { name: "Instinto de Batalha", cost: 2, group: "Gerais", desc: "Você tem reflexos aprimorados, reagindo mais rápido a ataques surpresa e ganhando vantagem em situações de combate inesperado." },
    { name: "Clã Uchiha", cost: 5, group: "Clã", img: "img/talentos/cla-uchiha.mp4", desc: "Um dos clãs mais poderosos e temidos do mundo shinobi. Seus membros despertam o Sharingan, um doujutsu que enxerga através de ilusões, copia técnicas alheias e antecipa os movimentos do oponente antes mesmo do golpe ser desferido." },
    { name: "Clã Hyuuga", cost: 5, group: "Clã", img: "img/talentos/cla-hyuuga.mp4", desc: "Clã nobre de Konoha, guardião de uma visão quase absoluta. O Byakugan concede enxergar quase em 360°, através de paredes e do próprio corpo humano, permitindo atacar diretamente o fluxo de chakra do inimigo através do Juuken." },
    { name: "Clã Senju", cost: 5, group: "Clã", img: "img/talentos/cla-senju.webp", desc: "Descendentes diretos do Sábio dos Seis Caminhos, os Senju carregam em seu sangue o poder do Mokuton, capaz de criar e controlar florestas inteiras, erguer defesas vivas e até selar bestas com cauda." },
    { name: "Clã Uzumaki", cost: 5, group: "Clã", img: "img/talentos/cla-uzumaki.webp", desc: "Você possui um poço de chakra muito acima do normal, corpo resistente que se recupera de ferimentos graves com rapidez, e talento natural para a arte do Fuinjutsu." },
    { name: "Clã Nara", cost: 5, group: "Clã", img: "img/talentos/cla-nara.webp", desc: "Você possui domínio natural sobre sombras, podendo estendê-las e controlá-las como extensão do próprio corpo, prendendo o inimigo em combate." },
    { name: "Clã Inuzuka", cost: 5, group: "Clã", img: "img/talentos/cla-inuzuka.webp", desc: "Você possui sentidos extremamente aguçados, faro capaz de rastrear a longa distância, reflexos afiados e um companheiro canino ao seu lado desde o nascimento." },
    { name: "Clã Aburame", cost: 5, group: "Clã", img: "img/talentos/cla-aburame.webp", desc: "Você possui uma colônia de insetos Kikaichu vivendo em seu corpo desde o nascimento, capazes de drenar o chakra do inimigo e obedecer aos seus comandos." },
    { name: "Clã Akimichi", cost: 5, group: "Clã", img: "img/talentos/cla-akimichi.webp", desc: "Você possui um metabolismo especial que converte calorias em poder bruto, permitindo expandir partes do próprio corpo a tamanhos monstruosos sem sofrer dano." },
    { name: "Clã Yamanaka", cost: 5, group: "Clã", img: "img/talentos/cla-yamanaka.webp", desc: "Você possui talento natural para técnicas mentais, capaz de projetar sua consciência para dentro da mente alheia, controlar corpos ou extrair memórias." },
    { name: "Clã Kaguya", cost: 5, group: "Clã", img: "img/talentos/cla-kaguya.webp", desc: "Você possui o Shikotsumyaku, um Kekkei Genkai que permite moldar e disparar os próprios ossos como lâminas vivas." },
    { name: "Clã Yuki", cost: 5, group: "Clã", img: "img/talentos/cla-yuki.webp", desc: "Você nasceu do clã Yuki e possui o Hyoton, um Kekkei Genkai que combina água e vento para criar e controlar gelo em combate." },
    { name: "Clã Houzuki", cost: 5, group: "Clã", img: "img/talentos/cla-houzuki.webp", desc: "Você nasceu do clã Houzuki e possui a habilidade de transformar seu corpo em líquido, escapando de ataques físicos e se movendo de formas incomuns." },
    { name: "Clã Sarutobi", cost: 5, group: "Clã", img: "img/talentos/cla-sarutobi.webp", desc: "Clã tradicional de Konoha, marcado por gerações de líderes lendários. Seus membros possuem afinidade natural com o fogo e o dom hereditário de invocar invocações poderosas em batalha." },
    { name: "Clã Hatake", cost: 5, group: "Clã", img: "img/talentos/cla-hatake.webp", desc: "Um pequeno clã de guerreiros excepcionais. Seus membros carregam afinidade natural com o raio e uma velocidade de combate que os torna quase impossíveis de acompanhar." }
];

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
    },
    {
        title: "Testes e Rolagens",
        text: "Perícia: role 1d20 por ponto do atributo, fique com o maior e some a perícia. Com atributo 0, role 2d20 e fique com o pior.\n\nArtes Ninja rolam do mesmo jeito, somando o valor da arte: Taijutsu usa Destreza, Ninjutsu usa Mente e Genjutsu usa Determinação."
    }
];
