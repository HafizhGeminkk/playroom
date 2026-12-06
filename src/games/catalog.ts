import type { Category } from "@/sdk/types";
/** Game concepts that are NOT playable yet. They are shown as "planned" and can never be launched. */
export const PLANNED: { name: string; category: Category; idea: string }[] = [
  { name: "Stickman Clash", category: "action", idea: "Side-view melee brawler with weapons that drop from the sky." },
  { name: "Zombie Survival", category: "action", idea: "Co-op wave defence: hold the barricade together." },
  { name: "Tower Defense Duel", category: "action", idea: "Two lanes, shared wave timer, send creeps to your rival." },
  { name: "Ninja Dash", category: "action", idea: "Wall-running race with dash-through attacks." },
  { name: "Hoop Battle", category: "sports", idea: "One-button arc shots at a moving hoop." },
  { name: "Penalty Shootout", category: "sports", idea: "Alternate striker and keeper, read each other's swipe." },
  { name: "Kart Battle", category: "sports", idea: "Mini Racers with item boxes and balloons to pop." },
  { name: "Drift Challenge", category: "sports", idea: "Score by holding long drifts close to the wall." },
  { name: "Two Truths and a Lie", category: "party", idea: "Write three statements; the room votes on the lie." },
  { name: "Guess The Sound", category: "party", idea: "Short synthesized clips; fastest correct answer wins." },
  { name: "Impostor Party", category: "party", idea: "Task-based social deduction on a shared map." },
  { name: "Caption Clash", category: "party", idea: "Everyone captions the same doodle, then votes." },
  { name: "Domino Duel", category: "strategy", idea: "Draw dominoes for two with a shared boneyard." },
  { name: "Puzzle Race", category: "strategy", idea: "Identical sliding puzzles, first to solve wins." },
  { name: "Hex Bridge", category: "strategy", idea: "Connect your two sides of a hex board." },
  { name: "Ragdoll Battle", category: "physics", idea: "Floppy fighters; needs a rigid-body engine." },
  { name: "Rope Swing Challenge", category: "physics", idea: "Grapple across a cave, one button." },
  { name: "Bridge Builder", category: "physics", idea: "Co-op truss building, then a truck drives over it." },
  { name: "Balance Tower", category: "physics", idea: "Take turns adding awkward shapes to a wobbly pile." },
  { name: "Destruction Arena", category: "physics", idea: "Catapults versus block castles." },
];
