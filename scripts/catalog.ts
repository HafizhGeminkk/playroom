// Regenerates docs/GAMES.md from the registry: `npx tsx scripts/catalog.ts`
import fs from "node:fs";
import { GAMES } from "../src/games";
import { PLANNED } from "../src/games/catalog";
const rows = GAMES.map(({ meta: m }) => `| ${m.name} | ${m.category} | ${m.minPlayers === m.maxPlayers ? m.minPlayers : `${m.minPlayers}–${m.maxPlayers}`} | ${m.modes.includes("local") ? "yes" : "–"} | ${m.modes.includes("online") ? "yes" : "–"} | ${m.modes.includes("phone") ? "yes" : "–"} | ${m.controls.join(", ")} | ~${m.minutes} min |`);
fs.writeFileSync("docs/GAMES.md", `# Game catalog

## Playable (${GAMES.length})

Every game below is registered in \`src/games/index.ts\`, passes the full-match fuzz tests in \`tests/games.test.ts\` at its minimum and maximum player count, and is only offered in the modes listed.

| Game | Category | Players | Same device | Online | Phone pads | Controls | Length |
|---|---|---|---|---|---|---|---|
${rows.join("\n")}

## Planned, not playable (${PLANNED.length})

These are concepts only. They appear in the library under "Planned" with no play button.

| Concept | Category | Idea |
|---|---|---|
${PLANNED.map((p) => `| ${p.name} | ${p.category} | ${p.idea} |`).join("\n")}
`);
console.log(GAMES.length, "playable,", PLANNED.length, "planned");
