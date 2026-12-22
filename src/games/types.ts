export type GameId = 'fruitDrop' | 'postboxRush' | 'cottageHop' | 'fruit2048';

export interface GameDef {
  id: GameId;
  name: string;
  tagline: string;
  accent: string;
  /** Short how-to-play line shown on the hub card */
  howTo: string;
}

export const GAMES: GameDef[] = [
  {
    id: 'fruitDrop',
    name: 'Fruit Drop',
    tagline: 'Drop, bounce & merge the village fruits',
    accent: '#E8743B',
    howTo: 'Drag to aim, release to drop. Two matching fruits merge into the next tier!',
  },
  {
    id: 'postboxRush',
    name: 'Postbox Rush',
    tagline: 'Catch letters, golden admin envelopes & mangoes',
    accent: '#E83E8C',
    howTo: 'Drag the postbox left/right. Dodge spam & rotten fruit. 3 hearts only!',
  },
  {
    id: 'cottageHop',
    name: 'Cottage Hop',
    tagline: 'One-tap leaps across village rooftops',
    accent: '#4E8238',
    howTo: 'Tap to jump (hold for a higher leap). Grab coins, mind the gaps & lanterns.',
  },
  {
    id: 'fruit2048',
    name: 'Fruit 2048',
    tagline: 'Swipe to merge fruits up the tiers',
    accent: '#8A5BD6',
    howTo: 'Swipe (or use arrow keys) to slide every fruit. Equal fruits merge!',
  },
];

export interface RunResult {
  /** Best score for this game after this run */
  best: number;
  isNewBest: boolean;
  /** Village Coins actually awarded for this run (0 when the daily cap is hit) */
  coinsEarned: number;
  /** Player's current rank (1-based) on the live leaderboard when available */
  rank?: number;
  /** True when the score could not be saved (offline / rules error) */
  saveFailed?: boolean;
}

/** Props every game component receives from the Games Corner hub. */
export interface GameProps {
  /** Leave the game and return to the hub */
  onExit: () => void;
  /** Call exactly once per run when it ends. Resolves with the saved result. */
  onGameOver: (score: number) => Promise<RunResult>;
  /** Player's saved personal best (0 when none) */
  personalBest: number;
}
