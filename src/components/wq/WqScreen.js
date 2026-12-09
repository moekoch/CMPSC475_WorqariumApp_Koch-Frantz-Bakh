import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '../../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WQ, WQ_FONT } from '../../constants/wq';
import WorqariumNav from '../aquarium/WorqariumNav';

// Every signed-in screen: header on top, the page, and the bottom dock (same layout as the web app's shell).
// `crumb` is the room name shown after the brand, `active` is which dock button is lit.
export default function WqScreen({ crumb, active, navigation, username, children, hideNav = false }) {
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient colors={WQ.shell} style={styles.root}>
      {/* header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.logo} accessibilityElementsHidden importantForAccessibility="no" />
        <Text style={styles.brand} accessibilityRole="header">Worquarium</Text>
        {!!crumb && <Text style={styles.crumb} numberOfLines={1}>/ {crumb}</Text>}
        {!!username && <Text style={styles.user} numberOfLines={1}>{username}</Text>}
        <Pressable
          onPress={() => active !== 'Friends' && navigation?.replace?.('friends')}
          accessibilityRole="button"
          accessibilityLabel="Friends"
          accessibilityState={{ selected: active === 'Friends' }}
          style={[styles.friends, active === 'Friends' && styles.friendsActive, !username && styles.friendsEnd]}
        >
          <Ionicons name="people-outline" size={20} color={active === 'Friends' ? WQ.white : WQ.ink} />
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
  header: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderBottomColor: WQ.lineSoft,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 10,
    paddingBottom: 10,
    paddingHorizontal: 16,
  },
  logo: {
    backgroundColor: '#4fb7c8',
    borderColor: 'rgba(255,255,255,0.8)',
    borderRadius: 16,
    borderWidth: 2,
    height: 30,
    width: 30,
  },
  brand: { color: WQ.ink, fontFamily: WQ_FONT.extra, fontSize: 20 },
  crumb: { color: WQ.text, flexShrink: 1, fontFamily: WQ_FONT.regular, fontSize: 14 },
  friends: { alignItems: 'center', backgroundColor: WQ.mint, borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  friendsActive: { backgroundColor: WQ.ink },
  friendsEnd: { marginLeft: 'auto' },
  user: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 13, marginLeft: 'auto', maxWidth: 110 },
  main: { flex: 1 },
});
