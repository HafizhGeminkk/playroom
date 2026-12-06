# Adding a game

1. Create `src/games/my-game.ts` that default-exports a `GameDef` (see `src/sdk/types.ts`).
2. Import it in `src/games/index.ts` and add it to `GAMES`. The library, lobby picker, thumbnails, tests and leaderboards pick it up automatically.
3. Run `npm test`. The fuzz suite plays your game to a result at its minimum and maximum player count and fails if it never ends, throws, or holds non-JSON state.

Rules the SDK relies on:

- **State is plain JSON.** No classes, functions, `NaN` or `Infinity`. Use the `rng` you are given, never `Math.random`, inside `init`/`tick`/`action`.
- **`tick(state, inputs, dt, rng)`** for real-time games; `inputs[playerId]` is `{x, y, a, b}`.
- **`action(state, playerId, payload)`** for taps and typed text. Treat the payload as hostile: check types, ranges and whose turn it is.
- **`view(state, playerId | null)`** only if players must not see everything (`null` is a spectator or the big screen). Games with `view` must not list `local` mode.
- **`result(state)`** returns `{scores, winners}` once, when the match is over; otherwise `null`.
- **`render(ctx, view, env)`** draws a `W`×`H` frame; `pointer(view, env, event)` turns a tap into an action payload.
- **Modes are a promise.** `phone` requires `controls: ["gamepad"]` (pads send only stick and buttons). `local` turn-based games need `turn(state)`. The registry test enforces both.
- Call `fx(state, "name")` for sound; names are in `src/lib/sound.ts`.
