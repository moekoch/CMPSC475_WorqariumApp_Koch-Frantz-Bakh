// The backdrop for the game, join and loading screens: the web app's games gradient (teal water over sand).

import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

export default function WaterBackground({ children, style }) {
  return (
    <View style={[StyleSheet.absoluteFill, style]}>
      <LinearGradient colors={['#a6e6df', '#6cc5c6', '#efe6c4']} locations={[0, 0.7, 1]} style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}
