import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '../../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WQ, WQ_FONT } from '../../constants/wq';

// bottom dock: one button per place, same places as the web app's dock.
// `key` is what each screen passes as `active`; 'Avatar' still works and means the tank.
const TABS = [
  { key: 'Home', icon: 'map-outline', label: 'Map', route: 'activeSession' },
  { key: 'Tank', icon: 'water-outline', label: 'Tank', route: 'tank' },
  { key: 'Library', icon: 'library-outline', label: 'Library', route: 'library' },
  { key: 'Games', icon: 'game-controller-outline', label: 'Games', route: 'games' },
  { key: 'Store', icon: 'storefront-outline', label: 'Store', route: 'store' },
  { key: 'Settings', icon: 'settings-outline', label: 'Settings', route: 'settings' },
];

// how much room a screen must leave at the bottom so nothing hides behind the dock
// (dock card = 56 tall + 16 padding + 2 border, sitting above the phone's bottom edge)
export function useDockSpace() {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, 10) + 74 + 8;
}

// Rounded card with one button per place. The open place is deep teal, the others are mint.
export default function WorqariumNav({ active, onNavigate, navigation }) {
  const insets = useSafeAreaInsets();
  const current = active === 'Avatar' ? 'Tank' : active;

  return (
    <View style={[styles.wrap, { bottom: Math.max(insets.bottom, 10) }]} pointerEvents="box-none">
      <View style={styles.card} accessibilityRole="tablist" accessibilityLabel="Places">
        {TABS.map((tab) => {
          const isActive = current === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => {
                if (isActive) return;
                if (onNavigate) onNavigate(tab.key);
                else navigation?.replace?.(tab.route);
              }}
              style={({ pressed }) => [
                styles.tab,
                isActive && styles.tabActive,
                pressed && styles.pressed,
              ]}
              hitSlop={4}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: isActive }}
            >
              <Ionicons name={isActive ? tab.icon.replace('-outline', '') : tab.icon} size={22} color={isActive ? WQ.lime : WQ.ink} />
              <Text style={[styles.label, isActive && styles.labelActive]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 10, right: 10, bottom: 10, zIndex: 20 },
  card: {
    flexDirection: 'row',
    gap: 6,
    padding: 8,
    backgroundColor: WQ.surfaceStrong,
    borderColor: WQ.lineStrong,
    borderRadius: 28,
    borderWidth: 1,
    elevation: 8,
    shadowColor: '#0a3c50',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
  },
  tab: {
    alignItems: 'center',
    backgroundColor: WQ.mint,
    borderRadius: 18,
    flex: 1,
    gap: 4,
    justifyContent: 'center',
    minHeight: 56,
    paddingVertical: 6,
  },
  tabActive: { backgroundColor: WQ.ink },
  label: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 11 },
  labelActive: { color: WQ.white },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
});
