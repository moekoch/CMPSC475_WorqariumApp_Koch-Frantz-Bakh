import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '../../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WQ, WQ_FONT } from '../../constants/wq';
import WorqariumNav from '../aquarium/WorqariumNav';

// still bubbles drifting up the shell, so every room feels like the same water
// (left/right are fractions of the width, bottom is a fraction of the height)
const SHELL_BUBBLES = [
  { size: 120, left: -0.12, bottom: 0.08 },
  { size: 54, left: 0.1, bottom: 0.3 },
  { size: 22, left: 0.24, bottom: 0.42 },
  { size: 150, left: 0.72, bottom: 0.2 },
  { size: 40, left: 0.8, bottom: 0.46 },
  { size: 16, left: 0.68, bottom: 0.55 },
  { size: 70, left: 0.42, bottom: -0.03 },
];

// Every signed-in screen: header on top, the page, and the bottom dock (same layout as the web app's shell).
// `crumb` is the room name shown after the brand, `active` is which dock button is lit.
export default function WqScreen({ crumb, active, navigation, username, children, hideNav = false }) {
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient colors={WQ.shell} style={styles.root}>
      {/* decoration only */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {SHELL_BUBBLES.map((bubble, index) => (
          <View
            key={index}
            style={[styles.bubble, {
              borderRadius: bubble.size / 2,
              bottom: `${bubble.bottom * 100}%`,
              height: bubble.size,
              left: `${bubble.left * 100}%`,
              width: bubble.size,
            }]}
          />
        ))}
      </View>

      {/* header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.logo} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Ionicons name="fish" size={19} color={WQ.white} />
        </View>
        {/* brand, with the room you are in under it */}
        <View style={styles.titles}>
          <Text style={styles.brand} numberOfLines={1}>Worquarium</Text>
          {!!crumb && (
            <View style={styles.crumb} accessible accessibilityLabel={`You are in: ${crumb}`}>
              <Ionicons name="location" size={12} color={WQ.text} />
              <Text style={styles.crumbText} numberOfLines={1}>{crumb}</Text>
            </View>
          )}
        </View>
        <View style={styles.spacer} />
        {!!username && <Text style={styles.user} numberOfLines={1} accessibilityLabel={`Signed in as ${username}`}>{username}</Text>}
        <Pressable
          onPress={() => active !== 'Friends' && navigation?.replace?.('friends')}
          accessibilityRole="button"
          accessibilityLabel="Friends"
          accessibilityState={{ selected: active === 'Friends' }}
          hitSlop={4}
          style={({ pressed }) => [styles.friends, active === 'Friends' && styles.friendsActive, pressed && styles.pressed]}
        >
          <Ionicons name={active === 'Friends' ? 'people' : 'people-outline'} size={20} color={active === 'Friends' ? WQ.white : WQ.ink} />
        </Pressable>
      </View>

      {/* page */}
      <View style={styles.main}>{children}</View>

      {!hideNav && <WorqariumNav active={active} navigation={navigation} />}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bubble: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderColor: 'rgba(255,255,255,0.5)',
    borderWidth: 1.5,
    position: 'absolute',
  },
  header: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderBottomColor: WQ.line,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 8,
    paddingHorizontal: 14,
  },
  logo: {
    alignItems: 'center',
    backgroundColor: '#2f9aa8',
    borderColor: WQ.lightBlue,
    borderRadius: 19,
    borderWidth: 2,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  titles: { flexShrink: 1, minWidth: 0 },
  brand: { color: WQ.ink, fontFamily: WQ_FONT.extra, fontSize: 17, lineHeight: 21 },
  crumb: { alignItems: 'center', flexDirection: 'row', gap: 3 },
  crumbText: { color: WQ.text, flexShrink: 1, fontFamily: WQ_FONT.bold, fontSize: 12, lineHeight: 16 },
  spacer: { flex: 1 },
  friends: { alignItems: 'center', backgroundColor: WQ.mint, borderColor: WQ.line, borderRadius: 22, borderWidth: 1, height: 44, justifyContent: 'center', width: 44 },
  friendsActive: { backgroundColor: WQ.ink, borderColor: WQ.ink },
  pressed: { opacity: 0.8 },
  user: {
    backgroundColor: WQ.mint,
    borderColor: WQ.line,
    borderRadius: WQ.radiusPill,
    borderWidth: 1,
    color: WQ.ink,
    flexShrink: 1,
    fontFamily: WQ_FONT.bold,
    fontSize: 13,
    maxWidth: 130,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  main: { flex: 1 },
});
