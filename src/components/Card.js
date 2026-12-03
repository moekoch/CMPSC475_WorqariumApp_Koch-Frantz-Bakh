import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSettings } from '../context/settings';
import { CARD_IMAGES, SUIT_NAMES } from '../constants/gameConstants';

export default function Card({
  card,
  style,
  imageStyle,
  imageContainerStyle,
  resizeMode = 'contain',
  onPress,
  accessibilityLabel,
  accessibilityState,
  disabled = false,
  overlayStyle,
  entering,
  layout,
}) {
  const { reduceMotion } = useSettings();
  const image = (
    <Image
      accessibilityLabel={accessibilityLabel || `${card.rank} of ${SUIT_NAMES[card.suit]}`}
      accessible={!onPress}
      source={CARD_IMAGES[card.id]}
      resizeMode={resizeMode}
      style={imageStyle}
    />
  );

  if (!onPress) {
    return (
      <Animated.View entering={reduceMotion ? undefined : entering} layout={reduceMotion ? undefined : layout} style={style}>
        {image}
      </Animated.View>
    );
  }

  return (
    <Animated.View layout={reduceMotion ? undefined : layout} style={style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={accessibilityState}
        disabled={disabled}
        onPress={onPress}
        style={[StyleSheet.absoluteFill, imageContainerStyle]}
      >
        {image}
        {overlayStyle && <View pointerEvents="none" style={overlayStyle} />}
      </Pressable>
    </Animated.View>
  );
}
