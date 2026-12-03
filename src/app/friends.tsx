import React from 'react';
import { useScreenNav } from '@/hooks/useScreenNav';
import FriendsScreen from '@/screens/friendsScreen';

export default function FriendsRoute() {
  const navigation = useScreenNav();
  return <FriendsScreen navigation={navigation} />;
}
