// src/app/blackjack-friend.tsx
// New route: /blackjack-friend — opened from the games page.
import React from 'react';
import { useScreenNav } from '../hooks/useScreenNav';
import BlackJackXScreen from '../screens/blackjackXScreen';

export default function BlackjackXRoute() {
  const navigation = useScreenNav();
  return <BlackJackXScreen navigation={navigation} />;
}