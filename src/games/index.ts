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

import tankDuel from "./tank-duel";
import snakeClash from "./snake-clash";
import coinScramble from "./coin-scramble";
import quizShow from "./quiz-show";
import drawAndGuess from "./draw-and-guess";
import wordScramble from "./word-scramble";
import rockPaperShowdown from "./rock-paper-showdown";
import seaBattle from "./sea-battle";
import mancala from "./mancala";
import hoopBattle from "./hoop-battle";
import kingOfTheHill from "./king-of-the-hill";
import bombTag from "./bomb-tag";
import fishingFrenzy from "./fishing-frenzy";
import balloonPop from "./balloon-pop";
import beatTap from "./beat-tap";
import volleyBlobs from "./volley-blobs";
import pipeFlyer from "./pipe-flyer";
import crumbleFloor from "./crumble-floor";
import tugOfWar from "./tug-of-war";
import mashDash from "./mash-dash";
import memoryLights from "./memory-lights";
import tapRush from "./tap-rush";
import letterHunt from "./letter-hunt";
import mathSprint from "./math-sprint";
import fiveInARow from "./five-in-a-row";
import lastStick from "./last-stick";
import puzzleRace from "./puzzle-race";
import luckyRoll from "./lucky-roll";
import mineHunt from "./mine-hunt";
export const GAMES: GameDef[] = [
  dodgeArena, bombRush, spaceBlaster, platformBattle, lightTrails, jumpRush, blobFeast, tankDuel, snakeClash, coinScramble,
  miniRacers, pocketFootball, paddleDuel,
  paintParty, quickDraw, quizShow, drawAndGuess, wordScramble, rockPaperShowdown,
  knockoutArena, stackMaster, gravityFlip,
  ticTacToe, fourInARow, reversi, checkers, memoryMatch, dotsAndBoxes, mancala, seaBattle,
  hoopBattle, kingOfTheHill, bombTag, fishingFrenzy, balloonPop, beatTap, volleyBlobs, pipeFlyer, crumbleFloor, tugOfWar, mashDash, memoryLights, tapRush, letterHunt, mathSprint, fiveInARow, lastStick, puzzleRace, luckyRoll, mineHunt,
];
export const GAME_MAP: Record<string, GameDef> = Object.fromEntries(GAMES.map((g) => [g.meta.id, g]));
export const getGame = (id: string): GameDef | undefined => GAME_MAP[id];
