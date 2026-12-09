import { StyleSheet, View } from 'react-native';
import Text from '../AppText';
import { WQ, WQ_FONT, WQ_UI } from '../../constants/wq';

// The banner at the top of every room: a small "where am I" line, the room's title and one line about it.
// `right` is an optional extra on the right (e.g. the coin balance). `tone="ink"` is the dark banner
// used on top of room art, where text straight on the picture would be hard to read.
export default function RoomHeading({ eyebrow, title, subtitle, right, tone = 'plain', children }) {
  const onInk = tone === 'ink';
  return (
    <View style={[styles.wrap, onInk && styles.ink]}>
      <View style={styles.row}>
        <View style={styles.copy}>
          {!!eyebrow && <Text style={[WQ_UI.eyebrow, onInk && styles.eyebrowInk]}>{eyebrow}</Text>}
          <Text accessibilityRole="header" style={[WQ_UI.title, onInk && styles.titleInk]}>{title}</Text>
        </View>
        {right}
      </View>
      {!!subtitle && <Text style={[WQ_UI.lead, onInk && styles.textInk]}>{subtitle}</Text>}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  ink: { backgroundColor: WQ.surfaceInk, borderRadius: WQ.radiusLg, padding: 16 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  copy: { flex: 1, minWidth: 0 },
  eyebrowInk: { color: WQ.lime },
  titleInk: { color: WQ.white },
  textInk: { color: WQ.onInk, fontFamily: WQ_FONT.regular },
});
