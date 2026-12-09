// Coins from games, shared with the web app. The server decides the amount (and caps
// it per day); these numbers are only for telling people what to expect.
import { useEffect, useRef } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { api } from './api';

export const GAME_REWARDS = { win: 30, draw: 15, loss: 5 };
export const REWARD_EVENT = 'worqarium:reward';

export function announceReward(reward) {
  DeviceEventEmitter.emit(REWARD_EVENT, reward);
}

// Tell the server how a game against bots ended ("win" | "loss" | "draw").
// Matches between people are recorded by the server, which sends `wallet:reward`.
export async function reportGameResult(game, outcome) {
  try {
    const saved = await api('/api/games/results', { method: 'POST', body: { game, outcome } });
    if (saved?.reward) {
      announceReward({ game, outcome, ...saved.reward });
      return saved.reward;
    }
    announceReward({ game, outcome, pointsEarned: null });
    return null;
  } catch {
    return null; // offline, or results coming in too fast
  }
}

// Report a game once, the moment its outcome goes from "not over" to a result.
// Starting a new game sets the outcome back to null, so every game counts once.
export function useGameReward(game, outcome) {
  const previous = useRef(null);
  useEffect(() => {
    if (outcome && !previous.current) reportGameResult(game, outcome);
    previous.current = outcome;
  }, [game, outcome]);
}
