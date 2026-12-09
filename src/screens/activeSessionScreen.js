import { useEffect, useRef, useState } from 'react';
import { ImageBackground, Pressable, StyleSheet, View } from 'react-native';
import Text from '../components/AppText';
import BubbleLoader from '../components/aquarium/BubbleLoader';
import Bubbles from '../components/aquarium/Bubbles';
import ChatBar from '../components/wq/ChatBar';
import WqFish from '../components/wq/WqFish';
import { useDockSpace } from '../components/aquarium/WorqariumNav';
import WqScreen from '../components/wq/WqScreen';
import { WQ, WQ_FONT } from '../constants/wq';
import { useSession } from '../hooks/useSession';
import { clearToken } from '../lib/api';

// the Map is the shared "main" room (same room name as the web app)
const SESSION_ID = 'main';

// size of the map picture, used to line the doors up with the artwork
const MAP_WIDTH = 900; // mapPortrait.jpg
const MAP_HEIGHT = 1800;

// where fish may swim (fractions of the map), same as the web app
const SWIM_BOUNDS = { minX: 0.04, maxX: 0.96, minY: 0.12, maxY: 0.95 };

// The three doors on the map. `hit` is the tappable area over the artwork and `swimTo` is where
// your fish swims before the door opens. All numbers are fractions of the map picture.
const HOTSPOTS = [
  { id: 'library', label: 'Library', blurb: 'Co-working', route: 'library', labelAtTop: true,
    hit: { left: 0.07, top: 0.65, width: 0.85, height: 0.29 }, swimTo: { x: 0.5, y: 0.9 } },
  { id: 'tank', label: 'Your Tank', blurb: 'Your own space', route: 'tank',
    hit: { left: 0.04, top: 0.38, width: 0.46, height: 0.22 }, swimTo: { x: 0.33, y: 0.62 } },
  { id: 'games', label: 'Games', blurb: 'Friendly rounds', route: 'games',
    hit: { left: 0.44, top: 0.18, width: 0.53, height: 0.18 }, swimTo: { x: 0.66, y: 0.39 } },
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export default function ActiveSessionScreen({ navigation }) {
  // join the map and get every fish
  const session = useSession(SESSION_ID);
  const dockSpace = useDockSpace();
  const { self, players, error, move, chatBubbles } = session;

  // size of the map area on screen (it fills the screen, so the picture is cropped to fit)
  const [area, setArea] = useState({ width: 0, height: 0 });

  // where the cropped picture sits inside the area, so doors line up with the artwork
  const scale = area.width ? Math.max(area.width / MAP_WIDTH, area.height / MAP_HEIGHT) : 0;
  const picture = {
    width: MAP_WIDTH * scale,
    height: MAP_HEIGHT * scale,
    left: (area.width - MAP_WIDTH * scale) / 2,
    top: (area.height - MAP_HEIGHT * scale) / 2,
  };

  // timer for "swim to a door, then go in"
  const arrivalTimer = useRef(null);
  useEffect(() => () => clearTimeout(arrivalTimer.current), []);

  // server rejected the token, so go back to login
  useEffect(() => {
    if (error === 'unauthorized') {
      clearToken().then(() => navigation?.replace?.('login'));
    }
  }, [error, navigation]);

  // swim to where the user tapped
  const handleStagePress = (event) => {
    if (!self || !area.width) return;
    clearTimeout(arrivalTimer.current); // changed their mind about a door
    move(
      clamp((event.nativeEvent.locationX ?? event.nativeEvent.offsetX) / area.width, SWIM_BOUNDS.minX, SWIM_BOUNDS.maxX),
      clamp((event.nativeEvent.locationY ?? event.nativeEvent.offsetY) / area.height, SWIM_BOUNDS.minY, SWIM_BOUNDS.maxY),
    );
  };

  // swim to a door, then go inside
  const goTo = (hotspot) => {
    clearTimeout(arrivalTimer.current);
    if (!self) {
      navigation?.replace?.(hotspot.route);
      return;
    }
    move(
      clamp((picture.left + hotspot.swimTo.x * picture.width) / area.width, 0, 1),
      clamp((picture.top + hotspot.swimTo.y * picture.height) / area.height, 0, 1),
    );
    arrivalTimer.current = setTimeout(() => navigation?.replace?.(hotspot.route), 1000);
  };

  const everyone = self ? [self, ...Object.values(players)] : Object.values(players);

  return (
    <WqScreen crumb="Map" active="Home" navigation={navigation} username={self?.username}>
      <View style={[styles.content, { paddingBottom: dockSpace }]}>
        {/* the map fills the screen */}
        <ImageBackground
          source={require('../../assets/images/backgrounds/mapPortrait.jpg')}
          resizeMode="cover"
          style={styles.stage}
          imageStyle={styles.stageImage}
          accessibilityIgnoresInvertColors
          onLayout={(e) => setArea({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        >
          {/* tap the water to swim */}
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleStagePress}
            accessibilityLabel="The Commons. Tap the water to swim."
          />
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {area.width > 0 && <Bubbles count={6} region={area.width} rise={area.height * 0.7} />}
          </View>

          {/* tap a part of the picture to go there */}
          {area.width > 0 && HOTSPOTS.map((hotspot) => (
            <Pressable
              key={hotspot.id}
              onPress={() => goTo(hotspot)}
              style={[styles.hotspot, hotspot.labelAtTop && styles.hotspotTop, {
                left: picture.left + hotspot.hit.left * picture.width,
                top: picture.top + hotspot.hit.top * picture.height,
                width: hotspot.hit.width * picture.width,
                height: hotspot.hit.height * picture.height,
              }]}
              accessibilityRole="button"
              accessibilityLabel={`${hotspot.label}. ${hotspot.blurb}`}
            >
              <View style={styles.hotspotLabel}>
                <Text style={styles.hotspotName}>{hotspot.label}</Text>
                <Text style={styles.hotspotBlurb} numberOfLines={1}>{hotspot.blurb}</Text>
              </View>
            </Pressable>
          ))}

          {/* one fish per player */}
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

          {/* title chip */}
          <View style={styles.titleChip} pointerEvents="none">
            <Text accessibilityRole="header" style={styles.title}>Glasshouse Commons</Text>
            <Text style={styles.subtitle}>{everyone.length} fish here</Text>
          </View>

          {!self && !error && <View style={styles.status}><BubbleLoader label="Diving in…" /></View>}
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
  // leaves room for the dock under the map
  content: { flex: 1, paddingHorizontal: 10, paddingTop: 10 },
  stage: { borderColor: WQ.line, borderRadius: 22, borderWidth: 1, flex: 1, overflow: 'hidden' },
  stageImage: { borderRadius: 22, height: '100%', width: '100%' },
  hotspot: { alignItems: 'center', borderRadius: 14, justifyContent: 'flex-end', position: 'absolute' },
  // the Library door is near the bottom of the map, so its label sits on top of the dome instead
  hotspotTop: { justifyContent: 'flex-start' },
  hotspotLabel: {
    alignItems: 'center',
    backgroundColor: WQ.surfaceStrong,
    borderColor: WQ.line,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 6,
    marginTop: 6,
    maxWidth: '100%',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  hotspotName: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 13 },
  hotspotBlurb: { color: WQ.text, fontFamily: WQ_FONT.medium, fontSize: 11 },
  titleChip: {
    backgroundColor: WQ.surfaceStrong,
    borderColor: WQ.line,
    borderRadius: 14,
    borderWidth: 1,
    left: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    position: 'absolute',
    top: 10,
  },
  title: { color: WQ.heading, fontFamily: WQ_FONT.bold, fontSize: 15 },
  subtitle: { color: WQ.text, fontFamily: WQ_FONT.medium, fontSize: 12 },
  status: { alignItems: 'center', bottom: 0, justifyContent: 'center', left: 0, position: 'absolute', right: 0, top: 0 },
  error: { alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 12, bottom: 12, color: WQ.error, fontFamily: WQ_FONT.bold, fontSize: 13, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 6, position: 'absolute' },
});
