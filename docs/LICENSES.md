# Assets and licences

| Asset | Source | Licence |
|---|---|---|
| All game graphics, thumbnails, logo | Drawn at runtime with Canvas/CSS by code in this repository | Original work |
| Sound effects | Synthesized at runtime with the Web Audio API (`src/lib/sound.ts`); no audio files | Original work |
| Quiz questions, word lists | Written for this project (`src/games/quiz-show.ts`, `draw-and-guess.ts`, `word-scramble.ts`) | Original work |
| Lilita One font | `@fontsource/lilita-one` | SIL Open Font License 1.1 |
| DM Sans font | `@fontsource/dm-sans` | SIL Open Font License 1.1 |
| Avatars, reactions | Unicode emoji, rendered by the device's own font | No bundled asset |

No third-party images, sprites, music or sound files are included.

Tic Tac Toe, Four in a Row, Reversi, Checkers, Mancala, Dots & Boxes, memory pairs, snake, battleship-style and rock-paper-scissors rules are traditional and not protected; names and presentation here are generic and no commercial game's art, levels, text or branding is copied.

Runtime dependencies (all permissive): Next.js, React, Socket.IO, Zod, qrcode, nanoid (MIT); Tailwind CSS (MIT).
