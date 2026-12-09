import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, View } from 'react-native';
import { useSettings } from '../../context/settings';
import Text from '../../components/AppText';
import { FISH_SPECIES } from '../../constants/fishAssets';
import { WQ, WQ_FONT } from '../../constants/wq';

const FISH_WIDTH = 64;
const SWIM_MS = 900;

// fish image to draw for an avatarKey from the server (falls back to the first fish)
const speciesFor = (avatarKey) => FISH_SPECIES[avatarKey] ?? FISH_SPECIES.blueTang;

// Multiply blending (what the web app uses for the tint) needs Android 10 or newer.
const CAN_MULTIPLY = Platform.OS !== 'android' || Platform.Version >= 29;

// Draw a fish with an optional color tint. The tint is the fish's own shape filled with the picked
// color and multiplied onto the artwork, so stripes, eyes and shading stay visible (same as the web
// app). Where multiply isn't available, a light see-through wash of the color is used instead.
export function FishImage({ avatarKey, tint, width = FISH_WIDTH, flip = false }) {
  const species = speciesFor(avatarKey);
  const height = width / species.aspect;
  const showTint = !!tint && tint.toLowerCase() !== '#ffffff';

  return (
    <View style={{ width, height, isolation: 'isolate', transform: [{ scaleX: flip ? -1 : 1 }] }}>
      <Image source={species.source} resizeMode="contain" style={{ width, height }} accessible={false} />
      {showTint && (
        <Image
          source={species.source}
          resizeMode="contain"
          accessible={false}
          style={[
            { position: 'absolute', top: 0, left: 0, width, height, tintColor: tint },
            CAN_MULTIPLY ? { mixBlendMode: 'multiply', opacity: 0.9 } : { opacity: 0.4 },
          ]}
        />
      )}
    </View>
  );
}

// One fish inside a stage. x and y are fractions (0 to 1) of the stage, the same numbers the
// server and the web app use. It glides to each new spot, turns toward the way it swims,
// and gets a little bigger lower in the water.
export default function WqFish({ player, areaWidth, areaHeight, isSelf = false, tint, chatText }) {
  const { reduceMotion } = useSettings();
  // top-left corner of the fish; created once
  const [position] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));
  const placed = useRef(false);

  // which way the fish faces (artwork faces right).
  const [track, setTrack] = useState({ x: player.x, facing: 1 });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTrack((current) => {
      if (player.x === current.x) return current;
      const change = player.x - current.x;
      return {
        x: player.x,
        facing: Math.abs(change) > 0.002 ? (change > 0 ? 1 : -1) : current.facing,
      };
    });
  }, [player.x]);

  const scale = 0.8 + player.y * 0.4;
  const width = FISH_WIDTH * scale;

  useEffect(() => {
    if (!areaWidth || !areaHeight) return;
    const target = {
      x: player.x * areaWidth - width / 2,
      y: player.y * areaHeight - width * 0.3,
    };
    if (!placed.current) {
      position.setValue(target);
      placed.current = true;
      return;
    }
    Animated.timing(position, {
      toValue: target,
      duration: reduceMotion ? 0 : SWIM_MS,
      easing: Easing.inOut(Easing.sin),
      useNativeDriver: true,
    }).start();
  }, [player.x, player.y, areaWidth, areaHeight, width, position, reduceMotion]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.fish,
        { zIndex: chatText ? 150 : Math.round(player.y * 100) || 0, transform: position.getTranslateTransform() },
      ]}
    >
      <FishImage avatarKey={player.avatarKey} tint={tint} width={width} flip={track.facing === -1} />
      <View style={[styles.name, isSelf && styles.nameSelf]}>
        <Text style={[styles.nameText, isSelf && styles.nameTextSelf]} numberOfLines={1}>
          {player.username}
        </Text>
      </View>
      {!!chatText && (
        <View style={styles.chat}>
          <Text style={styles.chatText}>{chatText}</Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fish: { alignItems: 'center', left: 0, position: 'absolute', top: 0 },
  // name tag: solid enough to read on any room picture
  name: {
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderColor: WQ.line,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 2,
    maxWidth: 104,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  nameSelf: { backgroundColor: WQ.lime, borderColor: WQ.lineStrong },
  nameText: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 11 },
  nameTextSelf: { color: WQ.ink },
  chat: {
    backgroundColor: WQ.white,
    borderColor: WQ.line,
    borderRadius: 12,
    borderWidth: 1,
    maxWidth: 140,
    paddingHorizontal: 8,
    paddingVertical: 4,
    position: 'absolute',
    top: -26,
  },
  chatText: { color: WQ.ink, fontFamily: WQ_FONT.medium, fontSize: 12 },
});
