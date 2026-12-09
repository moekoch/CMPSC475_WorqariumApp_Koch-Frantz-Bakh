import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/AppText';
import BubbleLoader from '../components/aquarium/BubbleLoader';
import FishSprite from '../components/aquarium/FishSprite';
import ItemSprite from '../components/aquarium/ItemSprite';
import WqScreen from '../components/wq/WqScreen';
import { FISH_KEYS } from '../constants/fishAssets';
import { ITEM_KEYS } from '../constants/itemAssets';
import { WQ, WQ_FONT, WQ_SHADOW } from '../constants/wq';
import { api } from '../lib/api';

// shopkeeper Russ
const SHOPKEEPER_IMAGE = require('../../assets/images/shopkeeper/shopkeeper.png');

// fish shown if server sends key app doesn't have image for
const DEFAULT_FISH_KEY = 'blueTang';

// fish image to draw for imageKey from server
const fishKeyFor = (imageKey) =>
  FISH_KEYS.includes(imageKey) ? imageKey : (FISH_KEYS[0] ?? null);

// item image to draw for imageKey from server
const itemKeyFor = (imageKey) =>
  ITEM_KEYS.includes(imageKey) ? imageKey : (ITEM_KEYS[0] ?? null);

// fish picture in box the size of fish
function FishImage({ imageKey, width }) {
  return (
    <View style={{ width, height: width * 0.62 }}>
      <FishSprite fishKey={fishKeyFor(imageKey)} width={width} style={{ top: 0, left: 0 }} />
    </View>
  );
}

// item picture in box the size of fish
function ItemImage({ imageKey, width }) {
  return (
    <View style={{ width, height: width * 0.62 }}>
      <ItemSprite itemKey={itemKeyFor(imageKey)} width={width} />
    </View>
  );
}

// picture of a fish or an item
function ThingImage({ kind, imageKey, width }) {
  return kind === 'item'
    ? <ItemImage imageKey={imageKey} width={width} />
    : <FishImage imageKey={imageKey} width={width} />;
}

// button used in preview card and popup
function Button({ label, onPress, variant = 'primary', busy = false, disabled = false, grow = false }) {
  const isPrimary = variant === 'primary';

  return (
    <Pressable
      style={[
        styles.btn,
        isPrimary ? styles.btnPrimary : styles.btnSecondary,
        grow && styles.btnGrow,
        (busy || disabled) && styles.btnDim,
      ]}
      onPress={onPress}
      disabled={busy || disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: busy || disabled }}
    >
      {busy ? (
        <ActivityIndicator color={isPrimary ? WQ.white : WQ.ink} />
      ) : (
        <Text style={isPrimary ? styles.btnTextLight : styles.btnTextDark}>{label}</Text>
      )}
    </Pressable>
  );
}

// popup covers screen
function Popup({ visible, onClose, children }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.popup}>{children}</View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default function StoreScreen({ navigation }) {
  // fish for sale from server
  const [avatars, setAvatars] = useState([]);

  // items for sale from server
  const [items, setItems] = useState([]);

  // user's points, owned fish and items, worn fish
  const [wallet, setWallet] = useState({
    points: 0,
    ownedAvatarIds: [],
    ownedItemIds: [],
    avatarId: null,
  });

  // false until store data has loaded
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');

  // what is picked in the grids
  const [selection, setSelection] = useState(null);

  // buy popup, waiting on server, messages for user
  const [popupOpen, setPopupOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [buyError, setBuyError] = useState('');
  const [message, setMessage] = useState('');

  // load fish, items, and user's points when screen opens
  useEffect(() => {
    Promise.all([api('/api/avatars'), api('/api/items'), api('/api/users/me')])
      .then(([fish, decorations, me]) => {
        setAvatars(fish);
        setItems(decorations);
        setWallet({
          points: me.points,
          ownedAvatarIds: me.ownedAvatarIds,
          ownedItemIds: me.ownedItemIds ?? [],
          avatarId: me.avatarId,
        });
        setLoaded(true);
      })
      .catch((error) => {
        // send to login if not logged in
        if (error.status === 401) navigation?.replace?.('login');
        else setLoadError('Could not load the store.');
      });
  }, [navigation]);

  // worn fish
  const equipped =
    avatars.find((a) => a._id === wallet.avatarId) ??
    avatars.find((a) => a.imageKey === DEFAULT_FISH_KEY);

  // kind of thing picked and the thing itself
  const kind = selection?.kind;
  const selected = selection
    ? (kind === 'item' ? items : avatars).find((thing) => thing._id === selection.id)
    : undefined;

  // free things belong to everyone
  const isOwned = (thing, thingKind) => {
    const ownedIds = thingKind === 'item' ? wallet.ownedItemIds : wallet.ownedAvatarIds;
    return thing.price === 0 || ownedIds.includes(thing._id);
  };

  // only fish can be worn
  const isEquipped = (avatar) => avatar._id === equipped?._id;

  // is this exact tile picked
  const isPicked = (thingKind, id) => selection?.kind === thingKind && selection?.id === id;

  // preview shows picked fish or item, or user's current fish
  const shown = selected ?? equipped;
  const shownKind = selected ? kind : 'avatar';

  // text under each tile
  const tileLabel = (thing, thingKind) => {
    if (thingKind === 'avatar' && isEquipped(thing)) return 'In use';
    if (isOwned(thing, thingKind)) return thing.price === 0 ? 'Free' : 'Owned';
    return `${thing.price}`;
  };

  // can user pay for picked thing
  const canAfford = selected ? wallet.points >= selected.price : false;

  // pick fish or item
  const handleSelect = (thingKind, thing) => {
    setSelection({ kind: thingKind, id: thing._id });
    setMessage('');
  };

  // open buy popup
  const openBuy = () => {
    setBuyError('');
    setPopupOpen(true);
  };

  // buy picked fish or item
  const handleBuy = async () => {
    setBusy(true);
    setBuyError('');
    try {
      const route = kind === 'item' ? 'items' : 'avatars';
      const updated = await api(`/api/${route}/${selected._id}/purchase`, { method: 'POST' });

      // use new balance and owned things from server
      setWallet((prev) => ({ ...prev, ...updated }));

      setPopupOpen(false);
      setMessage(`You bought ${selected.name}!`);
    } catch (error) {
      // not enough points, already owned, server down
      setBuyError(error.message);
    } finally {
      setBusy(false);
    }
  };

  // wear picked fish in sessions
  const handleEquip = async () => {
    setBusy(true);
    try {
      await api('/api/users/me/avatar', { method: 'PATCH', body: { avatarId: selected._id } });
      setWallet((prev) => ({ ...prev, avatarId: selected._id }));
      setMessage(`${selected.name} is now your fish.`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  // button under preview
  let action = { label: 'Buy', disabled: true, onPress: undefined };
  if (selected) {
    if (!isOwned(selected, kind)) action = { label: 'Buy', disabled: false, onPress: openBuy };
    else if (kind === 'item') action = { label: 'Owned', disabled: true, onPress: undefined };
    else if (isEquipped(selected)) action = { label: 'In use', disabled: true, onPress: undefined };
    else action = { label: 'Use', disabled: false, onPress: handleEquip };
  }

  return (
    <WqScreen crumb="Store" active="Store" navigation={navigation}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* title and points */}
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>Store</Text>
          <View style={styles.pointsPill}>
            <Text style={styles.pointsText}>{loaded ? wallet.points : '…'} coins</Text>
          </View>
        </View>

        {/* shopkeeper on the left, preview on the right */}
        <View style={styles.shopRow}>
        <View style={styles.shopkeeper}>
          <Image
            source={SHOPKEEPER_IMAGE}
            accessibilityLabel="Russ, the shopkeeper"
            style={styles.shopkeeperImage}
            resizeMode="cover"
          />
          <View style={styles.shopSign}>
            <Text style={styles.shopSignTitle}>Russ&rsquo;s Reef Shop</Text>
            <Text style={styles.shopSignText}>A few treasures. A lot of heart.</Text>
          </View>
        </View>

        <View style={styles.shopRight}>
        <View style={styles.shopQuoteBox}>
          <Text style={styles.shopEyebrow}>RUSS · YOUR SHOPKEEPER</Text>
          <Text style={styles.shopQuote}>&ldquo;Keep it simple, stupid.&rdquo;</Text>
        </View>

        {/* preview of the picked fish or item */}
        <View style={styles.preview}>
          <View style={styles.previewImage}>
            {shown && <ThingImage kind={shownKind} imageKey={shown.imageKey} width={120} />}
          </View>
          {shown && <Text style={styles.previewName}>{shown.name}</Text>}
          {!!message && (
            <Text accessibilityLiveRegion="polite" style={styles.previewNote}>
              {message}
            </Text>
          )}

          {/* buy, use, owned, in use, disabled */}
          <Button
            label={action.label}
            onPress={action.onPress}
            disabled={action.disabled}
            busy={busy && !popupOpen}
          />
        </View>
        </View>
        </View>

        {!loaded && !loadError && <BubbleLoader label="Loading the store..." />}
        {loadError && (
          <View style={styles.panel}>
            <Text accessibilityRole="alert" style={styles.error}>{loadError}</Text>
          </View>
        )}

        {loaded && (
          <>
            {/* fish for sale */}
            <View style={styles.panel}>
              <Text style={styles.panelTitle}>Avatars</Text>
              <Text style={styles.description}>Customize your avatar</Text>

              {/* one tile per fish from server */}
              <View style={styles.grid}>
                {avatars.map((avatar) => {
                  const picked = isPicked('avatar', avatar._id);
                  return (
                    <Pressable
                      key={avatar._id}
                      style={[styles.tile, picked && styles.tileSelected]}
                      onPress={() => handleSelect('avatar', avatar)}
                      accessibilityRole="button"
                      accessibilityLabel={`${avatar.name}, ${tileLabel(avatar, 'avatar')}`}
                      accessibilityState={{ selected: picked }}
                    >
                      <FishImage imageKey={avatar.imageKey} width={64} />
                      <Text style={styles.tileLabel} numberOfLines={1}>
                        {tileLabel(avatar, 'avatar')}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* decorations for sale */}
            <View style={styles.panel}>
              <Text style={styles.panelTitle}>Decorations</Text>
              <Text style={styles.description}>Obtain profile decorations</Text>

              {/* one tile per item from server */}
              <View style={styles.grid}>
                {items.map((item) => {
                  const picked = isPicked('item', item._id);
                  return (
                    <Pressable
                      key={item._id}
                      style={[styles.tile, picked && styles.tileSelected]}
                      onPress={() => handleSelect('item', item)}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.name}, ${tileLabel(item, 'item')}`}
                      accessibilityState={{ selected: picked }}
                    >
                      <ItemImage imageKey={item.imageKey} width={64} />
                      <Text style={styles.tileLabel} numberOfLines={1}>
                        {tileLabel(item, 'item')}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* buy popup */}
      <Popup visible={popupOpen} onClose={() => setPopupOpen(false)}>
        {selected && (
          <>
            <Text style={styles.popupTitle}>Buy {selected.name}?</Text>
            <View style={styles.popupImage}>
              <ThingImage kind={kind} imageKey={selected.imageKey} width={110} />
            </View>

            {/* cost and balance */}
            <Text style={styles.popupText}>
              This costs {selected.price} coins. You have {wallet.points} coins
              {canAfford ? ` and will have ${wallet.points - selected.price} left.` : '.'}
            </Text>

            {/* not enough points */}
            {!canAfford && (
              <Text accessibilityRole="alert" style={styles.error}>
                You need {selected.price - wallet.points} more coins.
              </Text>
            )}

            {/* error from server */}
            {!!buyError && (
              <Text accessibilityRole="alert" style={styles.error}>
                {buyError}
              </Text>
            )}

            {/* close without buying, confirm, disabled */}
            <View style={styles.popupActions}>
              <Button label="Cancel" variant="secondary" onPress={() => setPopupOpen(false)} grow />
              <Button label="Buy" onPress={handleBuy} busy={busy} disabled={!canAfford} grow />
            </View>
          </>
        )}
      </Popup>

    </WqScreen>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  content: { gap: 14, padding: 12, paddingBottom: 110 },

  // title and points
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  title: { color: WQ.heading, fontFamily: WQ_FONT.bold, fontSize: 26 },
  pointsPill: {
    backgroundColor: 'rgba(160,224,32,0.25)',
    borderColor: WQ.darkGreen,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pointsText: { color: WQ.heading, fontFamily: WQ_FONT.bold, fontSize: 14 },

  // shopkeeper picture
  shopRow: { alignItems: 'stretch', flexDirection: 'row', gap: 12 },
  shopkeeper: {
    borderRadius: WQ.radius,
    flex: 1,
    justifyContent: 'flex-end',
    minHeight: 300,
    overflow: 'hidden',
  },
  shopkeeperImage: { height: '100%', position: 'absolute', width: '100%' },
  shopSign: {
    backgroundColor: '#fff',
    borderRadius: WQ.radiusSm,
    margin: 8,
    padding: 8,
  },
  shopSignTitle: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 14 },
  shopSignText: { color: WQ.text, fontFamily: WQ_FONT.regular, fontSize: 11 },
  shopRight: { flex: 1, gap: 8 },
  shopQuoteBox: {
    backgroundColor: '#fff',
    borderRadius: WQ.radiusSm,
    gap: 4,
    padding: 8,
  },
  shopEyebrow: { color: WQ.text, fontFamily: WQ_FONT.bold, fontSize: 10, letterSpacing: 0.8 },
  shopQuote: { color: WQ.heading, fontFamily: WQ_FONT.bold, fontSize: 16 },

  // preview card
  preview: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: WQ.surface,
    borderColor: 'rgba(255,255,255,0.65)',
    borderRadius: WQ.radius,
    borderWidth: 1,
    gap: 10,
    padding: 14,
    width: '100%',
    ...WQ_SHADOW,
  },
  previewImage: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderColor: 'rgba(96,160,192,0.4)',
    borderRadius: WQ.radiusSm,
    borderWidth: 1,
    height: 110,
    justifyContent: 'center',
    width: '100%',
  },
  previewName: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 15 },
  previewNote: { color: WQ.text, fontFamily: WQ_FONT.regular, fontSize: 13, textAlign: 'center' },

  // grids
  panel: { backgroundColor: WQ.surface, borderColor: 'rgba(255,255,255,0.65)', borderRadius: WQ.radius, borderWidth: 1, padding: 14, ...WQ_SHADOW },
  panelTitle: { color: WQ.heading, fontFamily: WQ_FONT.bold, fontSize: 20 },
  description: { color: WQ.text, fontFamily: WQ_FONT.regular, fontSize: 13, marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  tile: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.55)',
    borderColor: WQ.tileLine,
    borderRadius: WQ.radiusSm,
    borderWidth: 1,
    gap: 4,
    paddingVertical: 8,
    width: '23%',
  },
  tileSelected: { backgroundColor: 'rgba(255,255,255,0.95)', borderColor: WQ.ink, borderWidth: 2 },
  // darker green than the web's #398000 so it passes contrast on the tile
  tileLabel: { color: '#2e6600', fontFamily: WQ_FONT.bold, fontSize: 11 },

  // buttons
  btn: { alignItems: 'center', borderRadius: 999, height: 46, justifyContent: 'center', minWidth: 120, paddingHorizontal: 20 },
  btnGrow: { flex: 1, minWidth: 0 },
  btnDim: { opacity: 0.5 },
  btnPrimary: { backgroundColor: WQ.ink },
  btnSecondary: { backgroundColor: WQ.mint, borderColor: 'rgba(18,64,63,0.35)', borderWidth: 1.5 },
  btnTextLight: { color: WQ.white, fontFamily: WQ_FONT.bold, fontSize: 15 },
  btnTextDark: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 15 },

  // buy popup
  backdrop: { backgroundColor: 'rgba(10,50,60,0.45)', flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  popup: { alignSelf: 'center', backgroundColor: WQ.white, borderRadius: 24, gap: 12, maxWidth: 400, padding: 24, width: '100%' },
  popupTitle: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 20, textAlign: 'center' },
  popupImage: { alignItems: 'center', alignSelf: 'center', justifyContent: 'center', paddingVertical: 8 },
  popupText: { color: WQ.text, fontFamily: WQ_FONT.regular, fontSize: 15, textAlign: 'center' },
  popupActions: { flexDirection: 'row', gap: 12, marginTop: 6 },

  // errors
  error: { color: WQ.error, fontFamily: WQ_FONT.bold, fontSize: 13, textAlign: 'center' },
});
