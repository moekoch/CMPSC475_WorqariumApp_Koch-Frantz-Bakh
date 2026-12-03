import React from 'react';
import { useScreenNav } from '@/hooks/useScreenNav';
import TankScreen from '@/screens/tankScreen';

export default function TankRoute() {
  const navigation = useScreenNav();
  return <TankScreen navigation={navigation} />;
}
