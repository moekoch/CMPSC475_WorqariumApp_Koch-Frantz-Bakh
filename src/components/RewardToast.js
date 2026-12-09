import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, DeviceEventEmitter, Image, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from './AppText';
import { REWARD_EVENT } from '../lib/rewards';
import { WQ, WQ_FONT } from '../constants/wq';
import { useSettings } from '../context/settings';

const OUTCOME = { win: 'You won', draw: 'A tie', loss: 'Good game' };
const GAMES = { 'go-fish': 'Go-Fish', blackjack: 'Blackjack', spades: 'Spades' };
const COIN = require('../../assets/images/ui/sandDollar.png');

// "+30 coins" slides in (and is read out) whenever a game pays out
export default function RewardToast() {
  const insets = useSafeAreaInsets();
  const { reduceMotion } = useSettings();
  const [toast, setToast] = useState(null);
  // one animated value for the life of the toast (created once, never read during render)
  const [slide] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let timer;
    const sub = DeviceEventEmitter.addListener(REWARD_EVENT, (reward) => {
      clearTimeout(timer);
      setToast(reward);
      const text = reward.pointsEarned > 0 ? `${reward.pointsEarned} coins earned` : reward.pointsEarned === 0 ? 'Daily game coins reached' : 'Round saved';
      AccessibilityInfo.announceForAccessibility?.(text);
      if (reduceMotion) slide.setValue(1);
      else Animated.spring(slide, { toValue: 1, useNativeDriver: true }).start();
      timer = setTimeout(() => {
        Animated.timing(slide, { toValue: 0, duration: reduceMotion ? 0 : 250, useNativeDriver: true }).start(() => setToast(null));
      }, 3800);
    });
    return () => {
      sub.remove();
      clearTimeout(timer);
    };
  }, [slide, reduceMotion]);

  if (!toast) return null;
  const title = toast.pointsEarned > 0 ? `+${toast.pointsEarned} coins` : toast.pointsEarned === 0 ? 'Daily coin limit reached' : 'Round saved';
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[styles.wrap, { top: insets.top + 64, opacity: slide, transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }] }]}
    >
      <View style={styles.toast}>
        <Image source={COIN} style={styles.coin} accessible={false} />
        <View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.sub}>
            {OUTCOME[toast.outcome] ?? 'Round over'}{GAMES[toast.game] ? ` · ${GAMES[toast.game]}` : ''}
            {Number.isFinite(toast.points) ? ` · ${toast.points} coins` : ''}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', left: 0, position: 'absolute', right: 0, zIndex: 1000 },
  toast: { alignItems: 'center', backgroundColor: '#fffbea', borderColor: '#efe0a8', borderRadius: 18, borderWidth: 2, flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 10 },
  coin: { height: 28, width: 28 },
  title: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 16 },
  sub: { color: WQ.text, fontFamily: WQ_FONT.regular, fontSize: 12 },
});
