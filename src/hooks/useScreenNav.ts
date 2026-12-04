// src/hooks/useScreenNav.ts
//
// Adapter so the existing screens/*.js files (which expect a
// `navigation={{ navigate, goBack, replace }}` prop, written before
// expo-router was wired in) can run unmodified on top of expo-router.
//
// Add new entries to ROUTES as you create route files in src/app/.
//
// Use `replace` instead of `navigate` when a screen should NOT remain in
// history (e.g. loadingScreen -> joinSession, so swiping back or pressing
// the hardware back button can't return to the loader).

import { useRouter } from 'expo-router';

const ROUTES: Record<string, string> = {
  loading: '/',
  login: '/login',
  register: '/register',
  // the web app goes straight from login to the map, so joinSession is the map too
  joinSession: '/active-session',
  activeSession: '/active-session',
  games: '/games',
  blackjack: '/blackjack',
  blackjackFriend: '/blackjack-friend',
  goFish: '/go-fish',
  goFishFriend: '/go-fish-friend',
  spades: '/spades',
  spadesFriend: '/spades-friend',
  tictactoe: '/tictactoe',
  avatar: '/tank',
  tank: '/tank',
  library: '/library',
  store: '/store',
  settings: '/settings',
  friends: '/friends',
  botQuery: '/bot-query',
};

export function useScreenNav() {
  const router = useRouter();

  const resolvePath = (screenName: string, params?: Record<string, string>) => {
    const path = ROUTES[screenName];
    if (!path) {
      console.warn(`useScreenNav: no route mapped for "${screenName}"`);
      return null;
    }
    return params ? { pathname: path, params } : path;
  };

  return {
    navigate: (screenName: string, params?: Record<string, string>) => {
      const target = resolvePath(screenName, params);
      if (target) router.navigate(target as any);
    },
    replace: (screenName: string, params?: Record<string, string>) => {
      const target = resolvePath(screenName, params);
      if (target) router.replace(target as any);
    },
    goBack: () => router.back(),
  };
}
