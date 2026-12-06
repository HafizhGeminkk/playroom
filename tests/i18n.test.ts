import { describe, expect, it } from "vitest";
import { GAMES } from "@/games";
import { PLANNED } from "@/games/catalog";
import { GAME_ID } from "@/games/i18n-id";
import { en, id } from "@/lib/i18n";

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
const strings = (value: unknown): string[] => {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
};

describe("translations", () => {
  it("covers every playable and planned game with complete, nonempty Indonesian metadata", () => {
    for (const game of GAMES) {
      const translated = GAME_ID[game.meta.id];
      expect(translated, game.meta.id).toBeDefined();
      expect(translated?.howTo, game.meta.id).toHaveLength(game.meta.howTo.length);
    }
    for (const game of PLANNED) expect(GAME_ID[slug(game.name)]?.description, game.name).toBeTruthy();
    for (const [gameId, text] of Object.entries(GAME_ID)) {
      expect(strings(text).every((value) => value.trim().length > 0), gameId).toBe(true);
    }
  });

  it("keeps Indonesian interpolation placeholders aligned with English", () => {
    expect(Object.keys(id).sort()).toEqual(Object.keys(en).sort());
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(id[key]), key).toEqual(placeholders(en[key]));
    }
  });
});
