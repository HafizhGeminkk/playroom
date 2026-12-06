# Design research notes

Scope note: this is a short design rationale written from general knowledge of the genre. It is **not** the broad market survey the brief asked for; no structured review of competing sites was carried out, and time went into working games instead. Treat the points below as design assumptions to validate with players.

## What party platforms get right, and what was adopted

| Pattern | Why it works | In PLAYROOM |
|---|---|---|
| Room code + link + QR | Joining must take seconds and work across chat apps and across a room | 4-letter code, invite link and QR on every lobby |
| No account wall | Every sign-up step loses casual players | Profile is created silently in the browser; name and avatar are optional edits |
| Big screen + phones as controllers | Everyone owns a phone; nobody owns four gamepads | `/pad/CODE` turns a phone into a stick-and-buttons pad |
| Rounds of 1–3 minutes | Losing is cheap, "one more" is easy | Most games are 1–3 minutes; rematch and "next game" are one tap for the host |
| One or two buttons | Learnable by watching one round | Gamepad games use a stick and at most two buttons; several use one button |
| Host controls | Groups need someone to pick and start | Host picks the game, starts, kicks; guests ready up |
| Server authority | Shared leaderboards are worthless if scores can be posted | Server simulates every online match and records the result itself |

## Mechanics chosen and why

- **Shared-arena action** (Knockout Arena, Bomb Rush, Dodge Arena, Tank Duel, Light Trails, Snake Clash): readable for spectators, scale from 2 to 4 without rule changes.
- **Sports** (Pocket Football, Paddle Duel, Mini Racers): familiar goals, no tutorial needed.
- **Territory and collecting** (Paint Party, Blob Feast, Coin Scramble): everyone is always doing something; no elimination downtime.
- **One-button skill** (Quick Draw, Stack Master, Gravity Flip, Jump Rush): ideal for phone pads, where latency matters least.
- **Social** (Draw & Guess, Quiz Show, Word Scramble, Rock Paper Showdown): need private information, so they are online-only with one device per player.
- **Board classics** (Tic Tac Toe, Four in a Row, Reversi, Checkers, Mancala, Dots & Boxes, Memory Match, Sea Battle): low-pressure, turn-based, tolerant of bad connections.

## Networking choice

Server-authoritative simulation with state snapshots at 30 Hz and input-on-change from clients. It is simple, cheat-resistant and enough for casual games on good connections. It has no client-side prediction, so input delay equals round-trip latency; see the limitations document.

## Visual direction

Thick ink outlines, flat colour, hard offset shadows and one rounded display face, with a different palette and motif per game. This avoids gradient-and-glass dashboard styling, stays legible on small phones, and lets every asset be drawn in code with no licensing risk.
