/** Central game registry. To add a game: create src/games/<id>.ts exporting a GameDef, then add one import line here. */
import type { GameDef } from "@/sdk/types";
import dodgeArena from "./dodge-arena";
import bombRush from "./bomb-rush";
import spaceBlaster from "./space-blaster";
import miniRacers from "./mini-racers";
import pocketFootball from "./pocket-football";
import knockoutArena from "./knockout-arena";
import paddleDuel from "./paddle-duel";
import jumpRush from "./jump-rush";
import lightTrails from "./light-trails";
import stackMaster from "./stack-master";
import gravityFlip from "./gravity-flip";
import blobFeast from "./blob-feast";
import paintParty from "./paint-party";
import platformBattle from "./platform-battle";
import quickDraw from "./quick-draw";
import ticTacToe from "./tic-tac-toe";
import fourInARow from "./four-in-a-row";
import reversi from "./reversi";
import checkers from "./checkers";
import memoryMatch from "./memory-match";
import dotsAndBoxes from "./dots-and-boxes";

export const GAMES: GameDef[] = [
  dodgeArena, bombRush, spaceBlaster, platformBattle, lightTrails, jumpRush, blobFeast,
  miniRacers, pocketFootball, paddleDuel,
  paintParty, quickDraw,
  knockoutArena, stackMaster, gravityFlip,
  ticTacToe, fourInARow, reversi, checkers, memoryMatch, dotsAndBoxes,
];
export const GAME_MAP: Record<string, GameDef> = Object.fromEntries(GAMES.map((g) => [g.meta.id, g]));
export const getGame = (id: string): GameDef | undefined => GAME_MAP[id];
