# Ficha Shinobi — Naruto RPG

Ficha de personagem, kit de habilidades, talentos, NPCs da lore e painel do mestre
para o RPG de Naruto do servidor. Feito a partir do Jornada RPG.

- **Ficha**: atributos, perícias, PV/chakra, inventário, rolagens e anotações.
- **Kit**: habilidades e passivas do personagem.
- **Talentos**: os talentos que formam o ninja (salvos dentro da ficha).
- **NPCs**: lore compartilhada do grupo, todo mundo vê e edita em tempo real.
- **Mestre**: iniciativa, inimigos, PV dos jogadores e feed de rolagens.

## Firebase
1. Troque o `firebaseConfig` em `js/firebase.js` pelo do seu projeto.
2. Copie `firestore.rules` em Console do Firebase > Firestore Database > Regras.
3. Para o painel do Mestre: ative login por e-mail/senha, crie o usuário e um
   documento `masters/{uid}` no Firestore.

## Fonte
A fonte dos títulos é a *Ninja Naruto* (sk89q / The Risen Realm), distribuída
gratuitamente e sem modificações em `fonts/`, junto com o readme original.
