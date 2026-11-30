# Ficha Shinobi — Naruto RPG

Ficha de personagem, jutsus, talentos, NPCs da lore e painel do mestre
para o RPG Mundo Shinobi (Naruto) do servidor.

- **Ficha**: nome, clã, elemento (sorteado ou do clã), Vida e Chakra calculados,
  atributos, perícias, Taijutsu/Ninjutsu/Genjutsu, inventário, rolagens e anotações.
  - Vida = (Vigor + Fortitude) × 20 · Chakra = perícia Chakra × 100
- **Jutsus**: técnicas com custo de chakra e dados; "Usar" gasta o chakra e rola.
- **Talentos**: 10 pontos para distribuir; a lista do sistema fica em `data.js` (`talentCatalog`).
- **NPCs**: lore compartilhada do grupo, todo mundo vê e edita em tempo real.
- **Mestre**: iniciativa, inimigos, Vida/Chakra dos jogadores e feed de rolagens.

## Firebase
1. Troque o `firebaseConfig` em `js/firebase.js` pelo do seu projeto.
2. Copie `firestore.rules` em Console do Firebase > Firestore Database > Regras.
3. Para o painel do Mestre: ative login por e-mail/senha, crie o usuário e um
   documento `masters/{uid}` no Firestore.

## Fonte
A fonte dos títulos é a *Ninja Naruto* (sk89q / The Risen Realm), distribuída
gratuitamente e sem modificações em `fonts/`, junto com o readme original.
