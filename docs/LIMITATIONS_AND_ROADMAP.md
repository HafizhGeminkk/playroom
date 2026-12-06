# Status, limitations and roadmap

## Done and tested

- 50 playable games (see `GAMES.md`), each fuzz-tested to a valid result.
- Same-device play: up to 4 keyboard layouts, on-screen pads on touch devices, hot-seat for board games.
- Online rooms: code, link, QR, ready state, host kick, host migration, reconnect, rematch, random next game, public rooms with Quick Play, filtered chat, reactions.
- Phone controllers: big-screen room, phones join by QR or code and act as pads.
- Profiles, per-game statistics, match history, achievements, favourites, recently played.
- Leaderboards: all time, weekly, per game.
- Browser tests cover local play, a full online match with server scoring, kick, reconnect, Quick Play, phone controllers, text and drawing games.

## Known limitations

- **Research was light.** `RESEARCH.md` is a rationale, not the survey the brief asked for.
- **Depth varies.** The 50 games are small; 18 further concepts are listed as planned and are not playable. The 20 newest games passed the automated match tests and a visual check, but were not played by people.
- **Database is a JSON file**, not Supabase/PostgreSQL. No credentials were available. The schema is in `supabase-schema.sql`; the `Store` interface is the only code that needs a new implementation.
- **Single server process.** Rooms live in memory; a restart ends running matches, and it cannot be scaled horizontally without a shared room store.
- **No client-side prediction.** Action games feel the full network round trip. Fine on the same Wi-Fi or region, sluggish above roughly 120 ms.
- **Identity is a browser token**, not an account. Clearing site data loses the profile; anyone with the token can impersonate it. Leaderboard names are not unique.
- **Phone pads only support stick-and-button games** (29 of 50). Board, drawing and text games are not offered in phone mode.
- **Quiz Show's question bank ships in the client bundle**, so a determined cheater could look answers up. Draw & Guess, Word Scramble and Sea Battle secrets are never sent to other players.
- **Chat filter is a small word list** in English and Indonesian plus link stripping. No reporting or moderation tools.
- **Quick Play is first-open-public-room**, with no skill or region matching.
- **No music**, only synthesized sound effects. No gamepad API support.
- **Not load-tested.** Automated tests use at most three browsers at once. Not tested on real iOS Safari hardware; mobile was checked in Chromium device emulation only.
- **Not deployed.** Needs a host with long-lived WebSockets (Dockerfile and `render.yaml` are provided).
- `npm audit` reports issues in transitive dev dependencies from the scaffold; not reviewed.

## Roadmap

1. Deploy to a WebSocket-capable host; implement `SupabaseStore`; optional sign-in to keep a profile across devices.
2. Client-side prediction and interpolation for action games; region-aware Quick Play.
3. Phone-pad variants for board, quiz and drawing games (private screens on the phone).
4. Friends, party invitations by link to a profile, rejoin last party.
5. Planned games in `GAMES.md`, starting with the social ones (Caption Clash, Two Truths and a Lie).
6. Moderation: report, mute, room lock; larger filter lists.
7. Redis-backed rooms for multiple server instances; load tests.
8. Music, gamepad support, colour-blind seat patterns, translations (Indonesian first).
