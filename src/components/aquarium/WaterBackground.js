// The backdrop for the game, join and loading screens: the web app's games gradient
// (teal water over sand), or a room picture (e.g. the games room) softly frosted so
// cards and text stay easy to read on top of it.

import { LinearGradient } from 'expo-linear-gradient';
import { ImageBackground, StyleSheet, View } from 'react-native';

export const GAMES_ROOM = require('../../../assets/images/backgrounds/gamesPortrait.jpg');

export default function WaterBackground({ children, style, imageSource }) {
  if (imageSource) {
    return (
      <ImageBackground source={imageSource} resizeMode="cover" style={[StyleSheet.absoluteFill, style]} imageStyle={styles.fill} accessibilityIgnoresInvertColors>
        <View style={[StyleSheet.absoluteFill, styles.frost]} pointerEvents="none" />
        {children}
      </ImageBackground>
    );
  }
  return (
    <View style={[StyleSheet.absoluteFill, style]}>
      <LinearGradient colors={['#a6e6df', '#6cc5c6', '#efe6c4']} locations={[0, 0.7, 1]} style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { height: '100%', width: '100%' },
  frost: { backgroundColor: 'rgba(225, 243, 237, 0.62)' },
});
