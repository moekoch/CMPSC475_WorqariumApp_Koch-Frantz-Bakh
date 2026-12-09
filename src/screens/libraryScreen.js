import { useEffect, useReducer, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ImageBackground, Pressable, StyleSheet, View } from 'react-native';
import Text from '../components/AppText';
import BubbleLoader from '../components/aquarium/BubbleLoader';
import ChatBar from '../components/wq/ChatBar';
import WqFish from '../components/wq/WqFish';
import { useDockSpace } from '../components/aquarium/WorqariumNav';
import WqScreen from '../components/wq/WqScreen';
import { WQ, WQ_FONT } from '../constants/wq';
import { useSession } from '../hooks/useSession';
import { api, clearToken } from '../lib/api';

// the Library is its own room, so people here don't show on the Map (same as the web app)
const SESSION_ID = 'library';

// focus length comes from Settings (25 by default, saved on the server), then 5 minutes of drift, repeating
const DEFAULT_FOCUS_MINUTES = 25;
const DRIFT_MINUTES = 5;
const buildPhases = (focusMinutes) => ({
  focus: { label: 'Focus', seconds: focusMinutes * 60, next: 'drift' },
  drift: { label: 'Drift', seconds: DRIFT_MINUTES * 60, next: 'focus' },
});

const buildInitialTimer = (focusMinutes) => ({
  phase: 'focus',
  remaining: focusMinutes * 60,
  running: false,
  focusMinutes,
});

function timerReducer(state, action) {
  const phases = buildPhases(state.focusMinutes);
  switch (action.type) {
    case 'toggle':
      return { ...state, running: !state.running };
    case 'reset':
      return buildInitialTimer(state.focusMinutes);
    case 'setFocusMinutes':
      // a new length from Settings starts the timer over
      return buildInitialTimer(action.focusMinutes);
    case 'tick': {
      if (state.remaining > 1) return { ...state, remaining: state.remaining - 1 };
      // phase finished: roll into the next one
      const next = phases[state.phase].next;
      return { ...state, phase: next, remaining: phases[next].seconds, running: true };
    }
    default:
      return state;
  }
}

const formatClock = (totalSeconds) => {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export default function LibraryScreen({ navigation }) {
  const session = useSession(SESSION_ID);
  const dockSpace = useDockSpace();
  const { self, players, error, move, chatBubbles } = session;
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [timer, dispatch] = useReducer(timerReducer, DEFAULT_FOCUS_MINUTES, buildInitialTimer);

  // count down once a second while running
  useEffect(() => {
    if (!timer.running) return undefined;
    const id = setInterval(() => dispatch({ type: 'tick' }), 1000);
    return () => clearInterval(id);
  }, [timer.running]);

  // use the focus length saved in this user's settings
  useEffect(() => {
    let cancelled = false;
    api('/api/users/me/settings')
      .then((saved) => {
        if (!cancelled && saved.focusMinutes) dispatch({ type: 'setFocusMinutes', focusMinutes: saved.focusMinutes });
      })
      .catch(() => {
        // keep the default length
      });
    return () => { cancelled = true; };
  }, []);

  // server rejected the token, so go back to login
  useEffect(() => {
    if (error === 'unauthorized') clearToken().then(() => navigation?.replace?.('login'));
  }, [error, navigation]);

  // fish stay below the focus card so they never swim behind it
  const [panelHeight, setPanelHeight] = useState(0);
  const minY = area.height && panelHeight ? Math.min(0.6, (panelHeight + 12) / area.height + 0.06) : 0.12;

  // the first time you arrive, move your fish out from under the focus card
  const placedRef = useRef('');
  const selfId = self?.id;
  const selfY = self?.y;
  useEffect(() => {
    if (!selfId || !area.height || !panelHeight || placedRef.current === selfId) return;
    placedRef.current = selfId;
    if (selfY < minY) move(0.15 + Math.random() * 0.7, minY + Math.random() * (0.92 - minY));
  }, [selfId, selfY, area.height, panelHeight, minY, move]);

  // swim to where the user tapped
  const handleRoomPress = (event) => {
    if (!self || !area.width) return;
    move(
      clamp((event.nativeEvent.locationX ?? event.nativeEvent.offsetX) / area.width, 0.04, 0.96),
      clamp((event.nativeEvent.locationY ?? event.nativeEvent.offsetY) / area.height, minY, 0.95),
    );
  };

  const everyone = self ? [self, ...Object.values(players)] : Object.values(players);
  const phase = buildPhases(timer.focusMinutes)[timer.phase];

  return (
    <WqScreen crumb="Kelp Library" active="Library" navigation={navigation} username={self?.username}>
      <View style={[styles.content, { paddingBottom: dockSpace }]}>
        {/* the room fills the screen, with everyone's fish */}
        <ImageBackground
          source={require('../../assets/images/backgrounds/libraryPortrait.jpg')}
          resizeMode="cover"
          style={styles.room}
          imageStyle={styles.roomImage}
          accessibilityIgnoresInvertColors
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleRoomPress}
            onLayout={(e) => setArea({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
            accessibilityLabel="The Library. Tap the water to swim."
          />

          {everyone.map((player) => (
            <WqFish
              key={player.id}
              player={player}
              areaWidth={area.width}
              areaHeight={area.height}
              isSelf={player.id === self?.id}
              tint={player.avatarColor}
              chatText={chatBubbles[player.id]?.text}
            />
          ))}

          {/* focus timer: one compact bar along the top, so the bookcases and reading floor stay in view */}
          <View style={styles.focus} onLayout={(e) => setPanelHeight(e.nativeEvent.layout.height)}>
            <View style={styles.focusRow}>
              <View
                style={styles.clock}
                accessible
                accessibilityRole="timer"
                accessibilityLabel={`${phase.label} together, ${Math.ceil(timer.remaining / 60)} minutes left`}
              >
                <Text style={styles.clockLabel}>{phase.label.toUpperCase()} TOGETHER</Text>
                <Text style={styles.clockTime}>{formatClock(timer.remaining)}</Text>
              </View>
              <Pressable
                style={({ pressed }) => [styles.button, styles.buttonPrimary, styles.buttonGrow, pressed && styles.pressed]}
                onPress={() => dispatch({ type: 'toggle' })}
                accessibilityRole="button"
                accessibilityLabel={timer.running ? 'Pause the focus timer' : 'Join focus session'}
              >
                <Ionicons name={timer.running ? 'pause' : 'play'} size={16} color={WQ.ink} />
                <Text style={styles.buttonPrimaryText} numberOfLines={1}>{timer.running ? 'Pause' : 'Join focus'}</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.button, styles.buttonIcon, pressed && styles.pressed]}
                onPress={() => dispatch({ type: 'reset' })}
                accessibilityRole="button"
                accessibilityLabel="Reset the focus timer"
              >
                <Ionicons name="refresh" size={18} color={WQ.white} />
              </Pressable>
            </View>
            <Text style={styles.focusText}>
              {everyone.length} fish here · {timer.focusMinutes} min focus, {DRIFT_MINUTES} min drift · Chat stays quiet
            </Text>
          </View>

          {!self && !error && <View style={styles.status}><BubbleLoader label="Settling in…" /></View>}
          {!!error && error !== 'unauthorized' && (
            <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
          )}
        </ImageBackground>
        <ChatBar chat={session} />
      </View>
    </WqScreen>
  );
}

const styles = StyleSheet.create({
  roomImage: { borderRadius: 22, height: '100%', width: '100%' },
  // leaves room for the dock under the room
  content: { flex: 1, paddingHorizontal: 10, paddingTop: 10 },
  room: { borderColor: WQ.line, borderRadius: 22, borderWidth: 1, flex: 1, overflow: 'hidden' },
  status: { alignItems: 'center', bottom: 0, justifyContent: 'center', left: 0, position: 'absolute', right: 0, top: 0 },
  error: { alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 12, bottom: 12, color: WQ.error, fontFamily: WQ_FONT.bold, fontSize: 13, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 6, position: 'absolute' },

  // focus bar
  focus: { backgroundColor: WQ.surfaceInk, borderRadius: 20, gap: 6, left: 10, paddingHorizontal: 14, paddingVertical: 10, position: 'absolute', right: 10, top: 10 },
  focusRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  focusText: { color: WQ.onInk, fontFamily: WQ_FONT.regular, fontSize: 12, lineHeight: 16 },
  clock: { marginRight: 4 },
  clockLabel: { color: WQ.lime, fontFamily: WQ_FONT.extra, fontSize: 10, letterSpacing: 1 },
  clockTime: { color: WQ.white, fontFamily: WQ_FONT.extra, fontSize: 34, fontVariant: ['tabular-nums'], lineHeight: 38 },
  button: { alignItems: 'center', borderColor: 'rgba(255,255,255,0.7)', borderRadius: WQ.radiusPill, borderWidth: 1.5, flexDirection: 'row', gap: 6, justifyContent: 'center', minHeight: 44, paddingHorizontal: 14 },
  buttonGrow: { flex: 1 },
  buttonIcon: { paddingHorizontal: 0, width: 44 },
  buttonPrimary: { backgroundColor: WQ.lime, borderColor: WQ.lime },
  buttonPrimaryText: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 14 },
  pressed: { opacity: 0.85 },
});
