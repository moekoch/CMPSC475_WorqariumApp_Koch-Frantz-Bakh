import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, View } from 'react-native';
import Text from '../components/AppText';

// light frosted panes, deep teal text and lime highlights (same as the web app's game room)
export const AERO = {
  panel: 'rgba(255,255,255,0.62)',
  panelSoft: 'rgba(255,255,255,0.5)',
  well: 'rgba(18,64,63,0.08)',
  modal: 'rgba(255,255,255,0.98)',
  rim: 'rgba(255,255,255,0.85)',
  rimSoft: 'rgba(18,64,63,0.16)',
  textMuted: '#12403f',
  ink: '#12403f',
  inkSoft: '#4f6b69',
  shadow: 'rgba(10,60,80,0.25)',
  mint: '#a0e020',
  gold: '#FFCC4D',
  goldInk: '#4A3300',
};

const BUTTON_VARIANTS = {
  green: { colors: ['#d4f070', '#d4f070'], text: '#12403f' },
  aqua: { colors: ['#eaf6f2', '#d3eee5'], text: '#12403f' },
};

export function Glass({ children, style, tint = AERO.panel, radius = 24, gloss = false, styles }) {
  return (
    <View style={[styles.glass, { backgroundColor: tint, borderRadius: radius }, style]}>
      {gloss && (
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.24)', 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0)']}
          locations={[0, 0.4, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.gloss}
        />
      )}
      {children}
    </View>
  );
}

export function GlossButton({
  label,
  onPress,
  variant = 'green',
  small = false,
  disabled = false,
  accessibilityLabel,
  style,
  textStyle,
  styles,
}) {
  const colors = BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.green;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.glossButton,
        small && styles.glossButtonSmall,
        { backgroundColor: colors.colors[1], borderColor: 'rgba(18,64,63,0.18)' },
        disabled && styles.disabledButton,
        pressed && styles.pressed,
        style,
      ]}
    >
      <LinearGradient pointerEvents="none" colors={colors.colors} style={styles.buttonGradient} />
      <Text
        style={[
          styles.glossButtonText,
          small && styles.glossButtonTextSmall,
          { color: colors.text },
          textStyle,
        ]}
        allowFontScaling
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function TopPill({ label, onPress, accessibilityLabel, styles }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.topPill, pressed && styles.pressed]}
    >
      <Text style={styles.topPillText}>{label}</Text>
    </Pressable>
  );
}