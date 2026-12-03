import { useScreenNav } from '@/hooks/useScreenNav';
import TankScreen from '@/screens/tankScreen';
import React from 'react';

// old "My Fish" page now lives in tank
export default function AvatarRoute() {
  const navigation = useScreenNav();
  return <TankScreen navigation={navigation} />;
}
