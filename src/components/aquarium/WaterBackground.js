// The backdrop for the game, join and loading screens: the web app's games gradient
// (teal water over sand), or a room picture (e.g. the games room) frosted so
// cards and text stay easy to read on top of it.

import { LinearGradient } from 'expo-linear-gradient';
import { ImageBackground, StyleSheet, View } from 'react-native';

export const GAMES_ROOM = require('../../../assets/images/backgrounds/gamesPortrait.jpg');

// Mint frost over a room picture. The picture stays as a hint of the room (most at the very top,
// behind headers) and fades out where text and cards sit: at this strength the darkest part of the
// games room (the card tables) ends up light enough for body text to keep a 4.5:1 contrast.
const FROST = ['rgba(232,246,242,0.80)', 'rgba(232,246,242,0.90)', 'rgba(232,246,242,0.94)'];
const FROST_STOPS = [0, 0.28, 1];

export default function WaterBackground({ children, style, imageSource }) {
  if (imageSource) {
    return (
      <ImageBackground source={imageSource} resizeMode="cover" style={[StyleSheet.absoluteFill, style]} imageStyle={styles.fill} accessibilityIgnoresInvertColors>
        <LinearGradient colors={FROST} locations={FROST_STOPS} style={StyleSheet.absoluteFill} pointerEvents="none" />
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
});
