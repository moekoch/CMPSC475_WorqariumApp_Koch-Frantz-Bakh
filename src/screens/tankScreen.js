import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ImageBackground, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/AppText';
import ItemSprite from '../components/aquarium/ItemSprite';
import WqFish, { FishImage } from '../components/wq/WqFish';
import WqScreen from '../components/wq/WqScreen';
import { FISH_SPECIES } from '../constants/fishAssets';
import { getItemScale } from '../constants/itemAssets';
import { FISH_COLORS, WQ, WQ_FONT, WQ_SHADOW } from '../constants/wq';
import { api, clearToken } from '../lib/api';

const DEFAULT_FISH_KEY = 'blueTang';
// decor width as a share of the room width (times the item's own scale)
const DECOR_SHARE = 0.24;
// decor stands on the floor of tankPortrait.jpg: y is where its base touches the ground
const FLOOR = { minX: 0.06, maxX: 0.94, minY: 0.62, maxY: 0.97 };
const DROP_SPOTS = [
  { x: 0.5, y: 0.8 }, { x: 0.24, y: 0.72 }, { x: 0.76, y: 0.72 }, { x: 0.34, y: 0.92 },
  { x: 0.66, y: 0.92 }, { x: 0.14, y: 0.88 }, { x: 0.86, y: 0.88 }, { x: 0.5, y: 0.66 },
];
const NUDGE = 0.03;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// one piece of decor in the tank; drag it around while decorating
function DecorPiece({ item, position, areaWidth, areaHeight, draggable, onMove, onRemove }) {
  const size = areaWidth * DECOR_SHARE * getItemScale(item.imageKey);
  // the gesture is created once, so it reads the latest values from here
  const latest = useRef({ position, areaWidth, areaHeight, onMove });
  const start = useRef({ x: 0, y: 0 });
  useEffect(() => {
    latest.current = { position, areaWidth, areaHeight, onMove };
  });

  // the handlers only read the refs when a finger moves, never while rendering
  /* eslint-disable react-hooks/refs */
  const [responder] = useState(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { start.current = { ...latest.current.position }; },
    onPanResponderMove: (_event, gesture) => {
      const { areaWidth: w, areaHeight: h, onMove: move } = latest.current;
      if (!w || !h) return;
      move(
        item._id,
        clamp(start.current.x + gesture.dx / w, FLOOR.minX, FLOOR.maxX),
        clamp(start.current.y + gesture.dy / h, FLOOR.minY, FLOOR.maxY),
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
          top: position.y * areaHeight - size * 0.96,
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
          onMove(item._id, clamp(position.x + step[0], FLOOR.minX, FLOOR.maxX), clamp(position.y + step[1], FLOOR.minY, FLOOR.maxY));
        } else if (event.nativeEvent.actionName === 'remove') {
          onRemove?.(item._id);
        }
      }}
    >
      <ItemSprite itemKey={item.imageKey} width={size} />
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
        if (tank.fishColor) setFishColor(tank.fishColor);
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
      y: clamp(event.nativeEvent.locationY / area.height, 0.3, 0.92),
    });
  };

  // put a piece in the tank or take it back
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
      next[itemId] = DROP_SPOTS.find((spot) => !taken.some((t) => Math.hypot(t.x - spot.x, t.y - spot.y) < 0.08)) ?? DROP_SPOTS[0];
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
    } catch (error) {
      // for example: you don't own this fish
      setFishError(error.message);
    } finally {
      setSaving(false);
    }
  };

  const placedItems = ownedItems.filter((item) => layout[item._id]);
  const player = { id: 'tank-self', username: me?.username ?? 'You', avatarKey: fishKey, x: fishPosition.x, y: fishPosition.y };

  return (
    <WqScreen crumb="Your Tank" active="Tank" navigation={navigation} username={me?.username}>
      <ScrollView contentContainerStyle={styles.content} scrollEnabled={!isDecorating} keyboardShouldPersistTaps="handled">
        {/* the room */}
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.title}>Your Tank</Text>
          <Text style={styles.subtitle}>A corner of the aquarium that feels like you.</Text>

          <ImageBackground
            source={require('../../assets/images/backgrounds/tankPortrait.jpg')}
            resizeMode="cover"
            style={styles.room}
            imageStyle={styles.roomImage}
            accessibilityIgnoresInvertColors
          >
            <Pressable
              style={styles.roomInner}
              onPress={handleRoomPress}
              onLayout={(e) => setArea({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
              accessibilityLabel={isDecorating ? 'Your tank. Drag decor to move it.' : 'Your tank. Tap to swim.'}
            >
              {placedItems.map((item) => (
                <DecorPiece
                  key={item._id}
                  item={item}
                  position={layout[item._id]}
                  areaWidth={area.width}
                  areaHeight={area.height}
                  draggable={isDecorating}
                  onMove={moveDecor}
                  onRemove={togglePlaced}
                />
              ))}
              <WqFish player={player} areaWidth={area.width} areaHeight={area.height} isSelf tint={fishColor} />
            </Pressable>
          </ImageBackground>
          <Text style={styles.footer}>{(me?.username ?? 'YOUR').toUpperCase()}{me ? "'S TANK" : ' TANK'} · FRIENDS ONLY</Text>
          {!!loadError && <Text accessibilityRole="alert" style={styles.error}>{loadError}</Text>}
        </View>

        {/* make it yours */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Make it yours</Text>
          <Text style={styles.cardText}>Plant a corner. Set the light. Invite a little company.</Text>

          <Pressable
            style={[styles.button, styles.buttonPrimary]}
            onPress={() => setIsDecorating((on) => !on)}
            accessibilityRole="button"
            accessibilityState={{ selected: isDecorating }}
          >
            <Text style={styles.buttonPrimaryText}>{isDecorating ? 'Done decorating' : 'Edit your tank'}</Text>
          </Pressable>
          <Pressable
            style={styles.button}
            onPress={() => setIsEditingFish((open) => !open)}
            accessibilityRole="button"
            accessibilityState={{ expanded: isEditingFish }}
          >
            <Text style={styles.buttonText}>Customize your fish</Text>
          </Pressable>

          {/* fish editor */}
          {isEditingFish && (
            <View style={styles.editor}>
              <Text style={styles.editorTitle}>Fish</Text>
              <View style={styles.choices}>
                {wearable.map((avatar) => {
                  const picked = fishKey === avatar.imageKey;
                  return (
                    <Pressable
                      key={avatar._id}
                      style={[styles.fishChoice, picked && styles.choicePicked]}
                      onPress={() => setFishKey(avatar.imageKey)}
                      accessibilityRole="button"
                      accessibilityLabel={`Fish ${avatar.name}`}
                      accessibilityState={{ selected: picked }}
                    >
                      <FishImage avatarKey={FISH_SPECIES[avatar.imageKey] ? avatar.imageKey : DEFAULT_FISH_KEY} width={52} />
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.editorTitle}>Color</Text>
              <View style={styles.choices}>
                {FISH_COLORS.map((color, index) => (
                  <Pressable
                    key={color}
                    style={[styles.colorChoice, { backgroundColor: color }, fishColor === color && styles.choicePicked]}
                    onPress={() => setFishColor(color)}
                    accessibilityRole="button"
                    accessibilityLabel={`Color ${index + 1}`}
                    accessibilityState={{ selected: fishColor === color }}
                  />
                ))}
              </View>
              {!!fishError && <Text accessibilityRole="alert" style={styles.error}>{fishError}</Text>}
              <Pressable
                style={[styles.button, styles.buttonPrimary, saving && styles.dim]}
                onPress={saveFish}
                disabled={saving}
                accessibilityRole="button"
              >
                <Text style={styles.buttonPrimaryText}>{saving ? 'Saving…' : 'Save fish'}</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* owned decor */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Your decor</Text>
          {loaded && ownedItems.length === 0 && (
            <Text style={styles.cardText}>Nothing yet. Find something in the store.</Text>
          )}
          {ownedItems.map((item) => (
            <View key={item._id} style={styles.decorRow}>
              <View style={styles.decorThumb}><ItemSprite itemKey={item.imageKey} width={36} /></View>
              <Text style={styles.decorName} numberOfLines={1}>{item.name}</Text>
              <Pressable
                style={styles.toggle}
                onPress={() => togglePlaced(item._id)}
                accessibilityRole="button"
                accessibilityLabel={`${layout[item._id] ? 'Remove' : 'Place'} ${item.name}`}
              >
                <Text style={styles.toggleText}>{layout[item._id] ? 'Remove' : 'Place'}</Text>
              </Pressable>
            </View>
          ))}
          {isDecorating && placedItems.length > 0 && <Text style={styles.cardText}>Drag placed decor to move it.</Text>}
        </View>

        {/* store link */}
        <View style={[styles.card, styles.storeCard]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Your fish, your style.</Text>
            <Text style={styles.cardText}>{me ? `${me.points} coins` : '…'}</Text>
          </View>
          <Pressable style={[styles.button, styles.buttonPrimary, styles.storeButton]} onPress={() => navigation?.replace?.('store')} accessibilityRole="button">
            <Text style={styles.buttonPrimaryText}>Visit store →</Text>
          </Pressable>
        </View>
      </ScrollView>
    </WqScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, padding: 12, paddingBottom: 110 },
  card: { backgroundColor: WQ.surface, borderRadius: 22, gap: 8, padding: 14, ...WQ_SHADOW },
  title: { color: WQ.heading, fontFamily: WQ_FONT.bold, fontSize: 24 },
  subtitle: { color: WQ.text, fontFamily: WQ_FONT.regular, fontSize: 13 },
  // tall, portrait room (tankPortrait.jpg is 900 x 1800; the edges are cropped a little)
  room: { aspectRatio: 0.62, borderRadius: 20, overflow: 'hidden', width: '100%' },
  roomImage: { height: '100%', width: '100%' },
  roomInner: { flex: 1 },
  footer: { color: WQ.text, fontFamily: WQ_FONT.extra, fontSize: 11, letterSpacing: 0.5, textAlign: 'center' },
  cardTitle: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 18 },
  cardText: { color: WQ.text, fontFamily: WQ_FONT.regular, fontSize: 13 },
  error: { color: WQ.error, fontFamily: WQ_FONT.bold, fontSize: 13 },
  button: {
    alignItems: 'center',
    backgroundColor: WQ.mint,
    borderColor: 'rgba(18,64,63,0.35)',
    borderRadius: WQ.radiusPill,
    borderWidth: 1.5,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 16,
  },
  buttonPrimary: { backgroundColor: WQ.ink, borderColor: WQ.ink },
  buttonPrimaryText: { color: WQ.white, fontFamily: WQ_FONT.bold, fontSize: 15 },
  buttonText: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 15 },
  dim: { opacity: 0.6 },
  editor: { backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 16, gap: 10, padding: 12 },
  editorTitle: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 14 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fishChoice: {
    alignItems: 'center',
    backgroundColor: WQ.mint,
    borderColor: WQ.tileLine,
    borderRadius: WQ.radiusSm,
    borderWidth: 1,
    justifyContent: 'center',
    padding: 6,
  },
  colorChoice: { borderColor: WQ.line, borderRadius: 999, borderWidth: 1, height: 36, width: 36 },
  choicePicked: { borderColor: WQ.ink, borderWidth: 3 },
  decor: { position: 'absolute' },
  decorDragging: { borderColor: WQ.ink, borderRadius: 8, borderStyle: 'dashed', borderWidth: 1.5 },
  decorRow: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  decorThumb: { alignItems: 'center', backgroundColor: 'rgba(96,160,192,0.2)', borderRadius: 8, height: 44, justifyContent: 'center', width: 44 },
  decorName: { color: WQ.ink, flex: 1, fontFamily: WQ_FONT.medium, fontSize: 14 },
  toggle: { backgroundColor: WQ.mint, borderRadius: 999, borderWidth: 1, borderColor: WQ.line, minHeight: 40, justifyContent: 'center', paddingHorizontal: 16 },
  toggleText: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 13 },
  storeCard: { alignItems: 'center', flexDirection: 'row' },
  storeButton: { minWidth: 130 },
});
