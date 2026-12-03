import React from 'react';
import { useScreenNav } from '@/hooks/useScreenNav';
import LibraryScreen from '@/screens/libraryScreen';

export default function LibraryRoute() {
  const navigation = useScreenNav();
  return <LibraryScreen navigation={navigation} />;
}
