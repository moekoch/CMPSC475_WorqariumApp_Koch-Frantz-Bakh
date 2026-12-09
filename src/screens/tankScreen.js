import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, ImageBackground, Modal, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/AppText';
import Bubbles from '../components/aquarium/Bubbles';
import ItemSprite from '../components/aquarium/ItemSprite';
import { useDockSpace } from '../components/aquarium/WorqariumNav';
import WqFish, { FishImage } from '../components/wq/WqFish';
import WqScreen from '../components/wq/WqScreen';
import { FISH_SPECIES } from '../constants/fishAssets';
import { getItemScale } from '../constants/itemAssets';
import { FISH_COLORS, FISH_TINTS, WQ, WQ_FONT, WQ_UI, fishTintName, normalizeFishColor } from '../constants/wq';
import { useSettings } from '../context/settings';
import { api, clearToken } from '../lib/api';

const DEFAULT_FISH_KEY = 'blueTang';
// decor width as a share of the room width (times the item's own scale)
const DECOR_SHARE = 0.24;
// The room fills the screen, so tankPortrait.jpg (900 x 1800) is cropped to fit. Decor stands on the
// picture's floor, which starts 60% of the way down the picture: floorFor() works out where that
// lands in the room on this screen. y is where a piece's base touches the ground.
const PICTURE = { width: 900, height: 1800, floorTop: 0.6, floorBottom: 0.985 };
const FLOOR_X = { minX: 0.06, maxX: 0.94 };
const floorFor = ({ width, height }) => {
  if (!width || !height) return { ...FLOOR_X, minY: 0.62, maxY: 0.97 };
  const pictureHeight = PICTURE.height * Math.max(width / PICTURE.width, height / PICTURE.height);
  const top = (height - pictureHeight) / 2;
  const at = (fraction) => (top + fraction * pictureHeight) / height;
  const minY = Math.min(0.85, Math.max(0.3, at(PICTURE.floorTop)));
  return { ...FLOOR_X, minY, maxY: Math.max(minY + 0.05, Math.min(0.97, at(PICTURE.floorBottom))) };
};
const DROP_SPOTS = [
  { x: 0.5, y: 0.8 }, { x: 0.24, y: 0.72 }, { x: 0.76, y: 0.72 }, { x: 0.34, y: 0.92 },
  { x: 0.66, y: 0.92 }, { x: 0.14, y: 0.88 }, { x: 0.86, y: 0.88 }, { x: 0.5, y: 0.66 },
];
const NUDGE = 0.03;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// is this swatch light enough to need a dark check mark on it?
const isLightColor = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150;
};

// far-off fish that drift across the back of the tank (decoration only: small, faint, no name tag)
const DRIFTERS = [
  { avatarKey: 'linedButterflyfish', top: 0.36, width: 32, duration: 34000, delay: 0, reverse: false },
  { avatarKey: 'orangeClownfish', top: 0.47, width: 26, duration: 42000, delay: 9000, reverse: true },
];

function DriftingFish({ avatarKey, areaWidth, areaHeight, top, width, duration, delay, reverse }) {
  const { reduceMotion } = useSettings();
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduceMotion || !areaWidth) return undefined;
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(progress, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [progress, reduceMotion, areaWidth, duration, delay]);

  if (!areaWidth) return null;
  const start = reverse ? areaWidth + width : -width;
  const end = reverse ? -width : areaWidth + width;
  // with reduced motion the fish simply rests in the water
  const translateX = reduceMotion
    ? areaWidth * (reverse ? 0.72 : 0.16)
    : progress.interpolate({ inputRange: [0, 1], outputRange: [start, end] });

  return (
    <Animated.View style={[styles.drifter, { top: top * areaHeight, transform: [{ translateX }] }]}>
      <FishImage avatarKey={avatarKey} width={width} flip={reverse} />
    </Animated.View>
  );
}

// one piece of decor in the tank; drag it around while decorating
function DecorPiece({ item, position, areaWidth, areaHeight, floor, draggable, onMove, onRemove }) {
  const size = areaWidth * DECOR_SHARE * getItemScale(item.imageKey);
  // the gesture is created once, so it reads the latest values from here
  const latest = useRef({ position, areaWidth, areaHeight, floor, onMove });
  const start = useRef({ x: 0, y: 0 });
  useEffect(() => {
    latest.current = { position, areaWidth, areaHeight, floor, onMove };
  });

  // the handlers only read the refs when a finger moves, never while rendering
  /* eslint-disable react-hooks/refs */
  const [responder] = useState(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { start.current = { ...latest.current.position }; },
    onPanResponderMove: (_event, gesture) => {
      const { areaWidth: w, areaHeight: h, floor: f, onMove: move } = latest.current;
      if (!w || !h) return;
      move(
        item._id,
        clamp(start.current.x + gesture.dx / w, f.minX, f.maxX),
        clamp(start.current.y + gesture.dy / h, f.minY, f.maxY),
      );
    },
  }));
  /* eslint-enable react-hooks/refs */

  return (
    <View
      {...(draggable ? responder.panHandlers : {})}
      pointerEvents={draggable ? 'auto' : 'none'}
      style={[
        styles.decor,
        draggable && styles.decorDragging,
        {
          left: position.x * areaWidth - size / 2,
          top: clamp(position.y, floor.minY, floor.maxY) * areaHeight - size * 0.96,
          zIndex: Math.round(position.y * 100),
        },
      ]}
      accessible
      accessibilityLabel={item.name}
      accessibilityHint={draggable ? 'Drag to move, or use the actions menu to move it or put it away.' : undefined}
      accessibilityActions={draggable ? [
        { name: 'left', label: 'Move left' },
        { name: 'right', label: 'Move right' },
        { name: 'back', label: 'Move back' },
        { name: 'forward', label: 'Move forward' },
        { name: 'remove', label: 'Put away' },
      ] : undefined}
      onAccessibilityAction={(event) => {
        const steps = { left: [-NUDGE, 0], right: [NUDGE, 0], back: [0, -NUDGE], forward: [0, NUDGE] };
        const step = steps[event.nativeEvent.actionName];
        if (step) {
          onMove(item._id, clamp(position.x + step[0], floor.minX, floor.maxX), clamp(position.y + step[1], floor.minY, floor.maxY));
        } else if (event.nativeEvent.actionName === 'remove') {
          onRemove?.(item._id);
        }
      }}
    >
      <ItemSprite itemKey={item.imageKey} width={size} />
      {draggable && (
        <View style={styles.decorHandle}>
          <Ionicons name="move" size={12} color={WQ.ink} />
        </View>
      )}
    </View>
  );
}

export default function TankScreen({ navigation }) {
  const [me, setMe] = useState(null);
  const [avatars, setAvatars] = useState([]);
  const [ownedItems, setOwnedItems] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [loaded, setLoaded] = useState(false);

  // fish and color shown in the tank
  const [fishKey, setFishKey] = useState(DEFAULT_FISH_KEY);
  const [fishColor, setFishColor] = useState(FISH_COLORS[0]);
  const [fishPosition, setFishPosition] = useState({ x: 0.5, y: 0.7 });

  // where each owned piece of decor sits: { [itemId]: { x, y } }
  const [layout, setLayout] = useState({});

  const [isDecorating, setIsDecorating] = useState(false);
  const [isEditingFish, setIsEditingFish] = useState(false);
  const [fishError, setFishError] = useState('');
  const [saving, setSaving] = useState(false);
  const [area, setArea] = useState({ width: 0, height: 0 });

  const dockSpace = useDockSpace();
  const floor = floorFor(area);

  // load what the user owns and their saved tank
  useEffect(() => {
    let cancelled = false;
    Promise.all([api('/api/users/me'), api('/api/avatars'), api('/api/items'), api('/api/users/me/tank')])
      .then(([profile, allAvatars, allItems, tank]) => {
        if (cancelled) return;
        const ownedItemIds = profile.ownedItemIds ?? [];
        setMe(profile);
        setAvatars(allAvatars);
        // free items belong to everyone
        setOwnedItems(allItems.filter((item) => item.price === 0 || ownedItemIds.includes(item._id)));

        // start from the fish the user is actually wearing in sessions
        const worn = allAvatars.find((a) => a._id === profile.avatarId);
        setFishKey(worn?.imageKey ?? DEFAULT_FISH_KEY);
        if (tank.fishColor) setFishColor(normalizeFishColor(tank.fishColor));
        setLayout(tank.layout ?? {});
        setLoaded(true);
      })
      .catch((error) => {
        if (cancelled) return;
        if (error.status === 401) clearToken().then(() => navigation?.replace?.('login'));
        else setLoadError('Could not load your tank.');
      });
    return () => { cancelled = true; };
  }, [navigation]);

  // save decor positions a moment after the last change (the server only accepts decor you own)
  useEffect(() => {
    if (!loaded || ownedItems.length === 0) return undefined;
    const ownedIds = new Set(ownedItems.map((item) => item._id));
    const forServer = Object.fromEntries(Object.entries(layout).filter(([id]) => ownedIds.has(id)));
    const timeout = setTimeout(() => {
      api('/api/users/me/tank', { method: 'PATCH', body: { layout: forServer } }).catch(() => {});
    }, 600);
    return () => clearTimeout(timeout);
  }, [layout, ownedItems, loaded]);

  // swim to where the user tapped (when not decorating)
  const handleRoomPress = (event) => {
    if (isDecorating || !area.width) return;
    setFishPosition({
      x: clamp(event.nativeEvent.locationX / area.width, 0.06, 0.94),
      y: clamp(event.nativeEvent.locationY / area.height, 0.22, 0.92),
    });
  };

  // put a piece on a free spot of the floor, or take it back to the inventory
  const togglePlaced = (itemId) => {
    const placing = !layout[itemId];
    setLayout((prev) => {
      const next = { ...prev };
      if (next[itemId]) {
        delete next[itemId];
        return next;
      }
      const taken = Object.values(prev);
      const spot = DROP_SPOTS.find((free) => !taken.some((t) => Math.hypot(t.x - free.x, t.y - free.y) < 0.08)) ?? DROP_SPOTS[0];
      next[itemId] = { x: spot.x, y: clamp(spot.y, floor.minY, floor.maxY) };
      return next;
    });
    if (placing) setIsDecorating(true);
    const name = ownedItems.find((item) => item._id === itemId)?.name ?? 'Decor';
    AccessibilityInfo.announceForAccessibility?.(placing ? `${name} placed in your tank.` : `${name} put away.`);
  };

  const moveDecor = (itemId, x, y) => setLayout((prev) => ({ ...prev, [itemId]: { x, y } }));

  // fish the user can wear: free ones and ones they bought
  const ownedAvatarIds = me?.ownedAvatarIds ?? [];
  const wearable = avatars.filter((a) => a.price === 0 || ownedAvatarIds.includes(a._id));

  // save fish: sets the real avatar (what sessions use) and the tank color
  const saveFish = async () => {
    setSaving(true);
    setFishError('');
    try {
      const match = avatars.find((avatar) => avatar.imageKey === fishKey);
      if (match) {
        await api('/api/users/me/avatar', { method: 'PATCH', body: { avatarId: match._id } });
        setMe((prev) => ({ ...prev, avatarId: match._id }));
      }
      await api('/api/users/me/tank', { method: 'PATCH', body: { fishKey, fishColor } });
      setIsEditingFish(false);
      AccessibilityInfo.announceForAccessibility?.('Fish saved.');
    } catch (error) {
      // for example: you don't own this fish
      setFishError(error.message);
    } finally {
      setSaving(false);
    }
  };

  const placedItems = ownedItems.filter((item) => layout[item._id]);
  const player = { id: 'tank-self', username: me?.username ?? 'You', avatarKey: fishKey, x: fishPosition.x, y: fishPosition.y };

  const pickedFish = wearable.find((avatar) => avatar.imageKey === fishKey);

  return (
    <WqScreen crumb="Your Tank" active="Tank" navigation={navigation} username={me?.username}>
      {/* the room fills the screen (like the Map and the Library), with its controls on top of it */}
      <View style={[styles.content, { paddingBottom: dockSpace }]}>
        <ImageBackground
          source={require('../../assets/images/backgrounds/tankPortrait.jpg')}
          resizeMode="cover"
          style={styles.room}
          imageStyle={styles.roomImage}
          accessibilityIgnoresInvertColors
        >
          {/* scenery: deeper water at the top, far-off fish and slow bubbles (decoration only) */}
          <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <LinearGradient colors={['rgba(18,64,63,0.22)', 'rgba(18,64,63,0)']} style={styles.depth} />
            {DRIFTERS.map((drifter) => (
              <DriftingFish key={drifter.avatarKey} {...drifter} areaWidth={area.width} areaHeight={area.height} />
            ))}
            {area.width > 0 && <Bubbles count={7} region={area.width} rise={area.height * 0.85} />}
          </View>

          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleRoomPress}
            onLayout={(e) => setArea({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
            accessibilityLabel={isDecorating ? 'Your tank. Drag decor to move it.' : 'Your tank, friends only. Tap the water to swim.'}
          >
            {placedItems.map((item) => (
              <DecorPiece
                key={item._id}
                item={item}
                position={layout[item._id]}
                areaWidth={area.width}
                areaHeight={area.height}
                floor={floor}
                draggable={isDecorating}
                onMove={moveDecor}
                onRemove={togglePlaced}
              />
            ))}
            <WqFish player={player} areaWidth={area.width} areaHeight={area.height} isSelf tint={fishColor} />
          </Pressable>

          {/* controls: coins (to the store) on the left, fish and decorate on the right */}
          <View style={styles.roomBar} pointerEvents="box-none">
            <Pressable
              style={({ pressed }) => [WQ_UI.coins, styles.coins, pressed && WQ_UI.pressed]}
              onPress={() => navigation?.replace?.('store')}
              accessibilityRole="button"
              accessibilityLabel={me ? `${me.points} coins. Visit the store` : 'Visit the store'}
            >
              <Ionicons name="ellipse" size={12} color="#e0b23a" />
              <Text style={WQ_UI.coinsText}>{me ? me.points : '…'}</Text>
              <Ionicons name="storefront-outline" size={16} color={WQ.ink} />
            </Pressable>
            <View style={styles.roomButtons}>
              {!isDecorating && (
                <Pressable
                  style={({ pressed }) => [styles.roomButton, pressed && WQ_UI.pressed]}
                  onPress={() => setIsEditingFish(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Customize your fish"
                >
                  <Ionicons name="color-palette" size={16} color={WQ.lime} />
                  <Text style={styles.roomButtonText}>Fish</Text>
                </Pressable>
              )}
              <Pressable
                style={({ pressed }) => [styles.roomButton, isDecorating && styles.roomButtonOn, pressed && WQ_UI.pressed]}
                onPress={() => setIsDecorating((on) => !on)}
                accessibilityRole="button"
                accessibilityLabel={isDecorating ? 'Done decorating' : 'Decorate your tank'}
                accessibilityState={{ selected: isDecorating }}
              >
                <Ionicons name={isDecorating ? 'checkmark' : 'brush'} size={16} color={isDecorating ? WQ.ink : WQ.lime} />
                <Text style={[styles.roomButtonText, isDecorating && styles.roomButtonTextOn]}>{isDecorating ? 'Done' : 'Decorate'}</Text>
              </Pressable>
            </View>
          </View>

          {/* decor tray: everything you own, one tap to place it or put it away */}
          {isDecorating && (
            <View style={styles.tray}>
              <Text style={styles.trayHint}>
                {ownedItems.length === 0 ? 'No decor yet. Russ has some in the store.' : 'Tap to place or put away. Drag a piece to move it.'}
              </Text>
              {ownedItems.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.trayRow} keyboardShouldPersistTaps="handled">
                  {ownedItems.map((item) => {
                    const placed = !!layout[item._id];
                    return (
                      <Pressable
                        key={item._id}
                        style={({ pressed }) => [styles.trayItem, placed && styles.trayItemOn, pressed && WQ_UI.pressed]}
                        onPress={() => togglePlaced(item._id)}
                        accessibilityRole="button"
                        accessibilityLabel={`${placed ? 'Put away' : 'Place'} ${item.name}`}
                        accessibilityState={{ selected: placed }}
                      >
                        <ItemSprite itemKey={item.imageKey} width={38} />
                        {placed && (
                          <View style={styles.trayCheck}>
                            <Ionicons name="checkmark" size={11} color={WQ.white} />
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          )}

          {/* a bare tank says how to fill it */}
          {loaded && !isDecorating && placedItems.length === 0 && (
            <View style={styles.bare} pointerEvents="none">
              <Text style={styles.bareText}>
                {ownedItems.length > 0 ? 'Your tank is waiting. Tap Decorate to place your decor.' : 'Find decor in the store, then place it here.'}
              </Text>
            </View>
          )}
          {!!loadError && <Text accessibilityRole="alert" style={styles.loadError}>{loadError}</Text>}
        </ImageBackground>
      </View>

      {/* fish editor: a sheet over the bottom of the room */}
      <Modal visible={isEditingFish} transparent animationType="fade" onRequestClose={() => setIsEditingFish(false)}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setIsEditingFish(false)} accessibilityLabel="Close fish editor" />
          <View style={styles.sheet} accessibilityViewIsModal>
            <View style={styles.sheetTop}>
              <Text accessibilityRole="header" style={WQ_UI.cardTitle}>Your fish</Text>
              <Pressable
                style={({ pressed }) => [styles.close, pressed && WQ_UI.pressed]}
                onPress={() => setIsEditingFish(false)}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <Ionicons name="close" size={20} color={WQ.ink} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled">
              <Text style={WQ_UI.cardText}>This is the fish everyone sees on the map and in the library.</Text>

              {/* preview, always showing the picked fish in the picked color */}
              <LinearGradient colors={WQ.water} style={styles.preview}>
                <FishImage avatarKey={fishKey} tint={fishColor} width={104} />
                <View style={styles.previewTag}>
                  <Text style={styles.previewText} numberOfLines={1}>
                    {pickedFish?.name ?? FISH_SPECIES[fishKey]?.label ?? 'Your fish'} · {fishTintName(fishColor)}
                  </Text>
                </View>
              </LinearGradient>

              <Text style={styles.editorTitle}>Fish</Text>
              <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel="Fish">
                {wearable.map((avatar) => {
                  const picked = fishKey === avatar.imageKey;
                  return (
                    <Pressable
                      key={avatar._id}
                      style={({ pressed }) => [styles.fishChoice, picked && styles.fishChoicePicked, pressed && WQ_UI.pressed]}
                      onPress={() => setFishKey(avatar.imageKey)}
                      accessibilityRole="radio"
                      accessibilityLabel={avatar.name}
                      accessibilityState={{ checked: picked, selected: picked }}
                    >
                      <FishImage avatarKey={FISH_SPECIES[avatar.imageKey] ? avatar.imageKey : DEFAULT_FISH_KEY} tint={fishColor} width={56} />
                      <Text style={[styles.fishName, picked && styles.fishNamePicked]} numberOfLines={1}>{avatar.name}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.editorLine}>
                <Text style={styles.editorTitle}>Color</Text>
                <Text style={styles.editorValue}>{fishTintName(fishColor)}</Text>
              </View>
              <View style={styles.swatches} accessibilityRole="radiogroup" accessibilityLabel="Fish color">
                {FISH_TINTS.map(([color, name]) => {
                  const picked = fishColor === color;
                  const natural = color === FISH_COLORS[0];
                  return (
                    <Pressable
                      key={color}
                      style={[styles.swatch, picked && styles.swatchPicked]}
                      onPress={() => setFishColor(color)}
                      accessibilityRole="radio"
                      accessibilityLabel={natural ? 'Natural, no tint' : name}
                      accessibilityState={{ checked: picked, selected: picked }}
                    >
                      <View style={[styles.swatchDot, { backgroundColor: color }]}>
                        {picked
                          ? <Ionicons name="checkmark" size={18} color={isLightColor(color) ? WQ.ink : WQ.white} />
                          : natural && <Ionicons name="fish-outline" size={16} color={WQ.text} />}
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              {!!fishError && <Text accessibilityRole="alert" style={WQ_UI.error}>{fishError}</Text>}
              <Pressable
                style={({ pressed }) => [WQ_UI.button, WQ_UI.buttonPrimary, saving && WQ_UI.dim, pressed && WQ_UI.pressed]}
                onPress={saveFish}
                disabled={saving}
                accessibilityRole="button"
                accessibilityState={{ disabled: saving, busy: saving }}
              >
                <Text style={WQ_UI.buttonPrimaryText}>{saving ? 'Saving…' : 'Save fish'}</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </WqScreen>
  );
}

const styles = StyleSheet.create({
  // leaves room for the dock under the room
  content: { flex: 1, paddingHorizontal: 10, paddingTop: 10 },
  room: { borderColor: WQ.line, borderRadius: 22, borderWidth: 1, flex: 1, overflow: 'hidden' },
  roomImage: { borderRadius: 22, height: '100%', width: '100%' },
  depth: { height: '30%', left: 0, position: 'absolute', right: 0, top: 0 },
  drifter: { left: 0, opacity: 0.5, position: 'absolute' },

  // controls that sit on the room
  roomBar: { alignItems: 'flex-start', flexDirection: 'row', gap: 8, justifyContent: 'space-between', left: 10, position: 'absolute', right: 10, top: 10, zIndex: 200 },
  coins: { minHeight: 44 },
  roomButtons: { flexDirection: 'row', flexShrink: 1, flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end' },
  roomButton: { alignItems: 'center', backgroundColor: WQ.ink, borderColor: WQ.ink, borderRadius: WQ.radiusPill, borderWidth: 1.5, flexDirection: 'row', gap: 5, minHeight: 44, paddingHorizontal: 14 },
  roomButtonOn: { backgroundColor: WQ.lime, borderColor: WQ.ink },
  roomButtonText: { color: WQ.white, fontFamily: WQ_FONT.bold, fontSize: 14 },
  roomButtonTextOn: { color: WQ.ink },
  tray: { backgroundColor: WQ.surfaceStrong, borderColor: WQ.line, borderRadius: 16, borderWidth: 1, left: 10, position: 'absolute', right: 10, top: 62, zIndex: 200 },
  trayHint: { color: WQ.ink, fontFamily: WQ_FONT.medium, fontSize: 12, paddingHorizontal: 10, paddingTop: 6 },
  trayRow: { gap: 6, padding: 6 },
  trayItem: { alignItems: 'center', backgroundColor: WQ.mint, borderColor: WQ.line, borderRadius: 12, borderWidth: 1.5, height: 52, justifyContent: 'center', width: 52 },
  trayItemOn: { backgroundColor: WQ.white, borderColor: WQ.ink },
  trayCheck: { alignItems: 'center', backgroundColor: WQ.ink, borderRadius: 8, height: 16, justifyContent: 'center', position: 'absolute', right: -3, top: -3, width: 16 },
  bare: { alignItems: 'center', bottom: 12, left: 12, position: 'absolute', right: 12, zIndex: 200 },
  bareText: { backgroundColor: WQ.surfaceStrong, borderRadius: 14, color: WQ.ink, fontFamily: WQ_FONT.medium, fontSize: 13, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 6, textAlign: 'center' },
  loadError: { alignSelf: 'center', backgroundColor: WQ.surfaceStrong, borderRadius: 12, bottom: 12, color: WQ.error, fontFamily: WQ_FONT.bold, fontSize: 13, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 6, position: 'absolute', zIndex: 200 },

  // decor in the room
  decor: { position: 'absolute' },
  decorDragging: { backgroundColor: 'rgba(255,255,255,0.28)', borderColor: WQ.ink, borderRadius: 10, borderStyle: 'dashed', borderWidth: 1.5 },
  decorHandle: { alignItems: 'center', backgroundColor: WQ.lime, borderColor: WQ.ink, borderRadius: 10, borderWidth: 1, height: 20, justifyContent: 'center', position: 'absolute', right: -6, top: -6, width: 20 },

  // fish editor sheet
  backdrop: { backgroundColor: WQ.overlay, flex: 1, justifyContent: 'flex-end' },
  sheet: { alignSelf: 'center', backgroundColor: WQ.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '86%', maxWidth: 520, paddingTop: 14, width: '100%' },
  sheetTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16 },
  sheetBody: { gap: 10, padding: 16, paddingTop: 6 },
  close: { alignItems: 'center', backgroundColor: WQ.mint, borderColor: WQ.line, borderRadius: 22, borderWidth: 1, height: 44, justifyContent: 'center', width: 44 },
  preview: { alignItems: 'center', borderColor: WQ.line, borderRadius: 16, borderWidth: 1, gap: 6, justifyContent: 'center', paddingVertical: 12 },
  previewTag: { backgroundColor: WQ.surfaceStrong, borderRadius: WQ.radiusPill, maxWidth: '90%', paddingHorizontal: 12, paddingVertical: 3 },
  previewText: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 13 },
  editorLine: { alignItems: 'baseline', flexDirection: 'row', gap: 8 },
  editorTitle: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 14 },
  editorValue: { color: WQ.text, fontFamily: WQ_FONT.medium, fontSize: 13 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fishChoice: {
    alignItems: 'center',
    backgroundColor: WQ.mint,
    borderColor: WQ.line,
    borderRadius: 12,
    borderWidth: 2,
    gap: 2,
    justifyContent: 'center',
    minHeight: 64,
    paddingHorizontal: 6,
    paddingVertical: 6,
    width: 84,
  },
  fishChoicePicked: { backgroundColor: '#f4fbd9', borderColor: WQ.ink },
  fishName: { color: WQ.text, fontFamily: WQ_FONT.medium, fontSize: 11, maxWidth: '100%' },
  fishNamePicked: { color: WQ.ink, fontFamily: WQ_FONT.bold },
  // swatches: a 44pt target with the color inside; the picked one gets a ring and a check mark
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  swatch: { alignItems: 'center', borderColor: 'transparent', borderRadius: 22, borderWidth: 2, height: 44, justifyContent: 'center', width: 44 },
  swatchPicked: { borderColor: WQ.ink },
  swatchDot: { alignItems: 'center', borderColor: 'rgba(18,64,63,0.28)', borderRadius: 16, borderWidth: 1, height: 32, justifyContent: 'center', width: 32 },
});
