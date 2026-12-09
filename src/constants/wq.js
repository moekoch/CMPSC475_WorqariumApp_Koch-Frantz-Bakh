import { StyleSheet } from 'react-native';

// Worqarium web design tokens, used by the screens that match the web app.
// (Colors, radii and type come from the web app's src/index.css.)
export const WQ = {
  // palette
  white: '#ffffff',
  ink: '#12403f',        // deep teal: text on light, primary buttons
  inkHover: '#0c2e2d',
  mint: '#eaf6f2',       // soft surfaces
  mintHover: '#d9f2ec',
  lime: '#d4f070',       // highlights and "you"
  lightGreen: '#a0e020',
  darkGreen: '#60c020',
  blueGray: '#dff3ef',
  lightBlue: '#8fe3dc',

  // text
  // body text: a little darker than the web's #4f6b69 so small text passes 4.5:1
  // on every surface it sits on (cards, the shell gradient, frosted room art)
  text: '#3f5c5a',
  heading: '#0c2e2d',    // page titles: the deepest teal (never pure black, keep it underwater)
  error: '#B00020',      // darker than web's red so it passes contrast on light cards

  // surfaces
  surface: 'rgba(255,255,255,0.86)',      // cards on the shell
  surfaceStrong: 'rgba(255,255,255,0.96)', // cards on top of room art, the dock
  surfaceInk: 'rgba(18,64,63,0.94)',      // dark banners (room heroes, the focus card)
  onInk: 'rgba(255,255,255,0.88)',        // body text on a dark banner
  line: 'rgba(18,64,63,0.16)',
  lineSoft: 'rgba(18,64,63,0.08)',
  lineStrong: 'rgba(18,64,63,0.35)',
  tileLine: 'rgba(96,160,192,0.35)',
  overlay: 'rgba(10,50,60,0.5)',          // behind popups

  // shell background (top to bottom) and ocean scene
  shell: ['#e6f7f3', '#cdeee8', '#b4e3dc'],
  scene: ['#a9ece4', '#6fd0cf', '#3fa6b5'],
  tank: ['#b9efe9', '#8fdcd6', '#f3e9c8'],
  library: ['#bdeee7', '#7ccfc7'],
  water: ['#c9f3ee', '#8fdcd6'],          // small "under water" chips (fish previews)

  // shape
  radius: 16,
  radiusLg: 20,
  radiusSm: 8,
  radiusPill: 999,
};

// Plus Jakarta Sans, same typeface as the web app (loaded in hooks/useAppFonts.js)
export const WQ_FONT = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  bold: 'PlusJakartaSans_700Bold',
  extra: 'PlusJakartaSans_800ExtraBold',
};

// shared soft shadow for cards
export const WQ_SHADOW = {
  shadowColor: '#0a3c50',
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.12,
  shadowRadius: 14,
  elevation: 4,
};

// Pieces every room shares, so cards, titles and buttons look the same everywhere.
export const WQ_UI = StyleSheet.create({
  // scrolling page inside WqScreen (leaves room for the dock)
  page: { gap: 14, padding: 12, paddingBottom: 110 },
  card: {
    backgroundColor: WQ.surface,
    borderColor: WQ.line,
    borderRadius: WQ.radiusLg,
    borderWidth: 1,
    gap: 8,
    padding: 14,
    ...WQ_SHADOW,
  },
  cardTitle: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 18 },
  cardText: { color: WQ.text, fontFamily: WQ_FONT.regular, fontSize: 13, lineHeight: 19 },
  eyebrow: { color: WQ.text, fontFamily: WQ_FONT.extra, fontSize: 11, letterSpacing: 1.2 },
  title: { color: WQ.heading, fontFamily: WQ_FONT.extra, fontSize: 26 },
  lead: { color: WQ.text, fontFamily: WQ_FONT.regular, fontSize: 14, lineHeight: 20 },
  error: { color: WQ.error, fontFamily: WQ_FONT.bold, fontSize: 13 },

  // pill buttons: mint by default, deep teal for the main action
  button: {
    alignItems: 'center',
    backgroundColor: WQ.mint,
    borderColor: WQ.lineStrong,
    borderRadius: WQ.radiusPill,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 18,
  },
  buttonPrimary: { backgroundColor: WQ.ink, borderColor: WQ.ink },
  buttonText: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 15 },
  buttonPrimaryText: { color: WQ.white, fontFamily: WQ_FONT.bold, fontSize: 15 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  dim: { opacity: 0.5 },

  // the coin balance pill
  coins: {
    alignItems: 'center',
    backgroundColor: '#fffbea',
    borderColor: '#e2cf86',
    borderRadius: WQ.radiusPill,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
  },
  coinsText: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 14 },
});

// Tint choices for a fish: [color, name]. Softer reef tones than the web's first list, picked so the
// multiply tint keeps the fish artwork's shading (very saturated or very dark colors flatten it).
// The server stores any #rrggbb, so web and mobile can each show whatever was saved.
export const FISH_TINTS = [
  ['#ffffff', 'Natural'],
  ['#ff8f80', 'Coral'], ['#ffad5c', 'Tangerine'], ['#ffdc5e', 'Sunbeam'],
  ['#8fe3ae', 'Seafoam'], ['#4fae7c', 'Kelp'], ['#45c4b4', 'Lagoon'],
  ['#6ccaf7', 'Sky'], ['#5c8df0', 'Deep blue'], ['#9a7cf2', 'Violet'],
  ['#cf8bee', 'Orchid'], ['#ff8cc0', 'Anemone'], ['#b08a68', 'Driftwood'],
  ['#aab5b7', 'Pebble'], ['#4a5a6c', 'Midnight'],
];
export const FISH_COLORS = FISH_TINTS.map(([color]) => color);

// colors saved from the older, harsher list -> the matching swatch in the list above
const LEGACY_FISH_COLORS = {
  '#e60000': '#ff8f80', '#ff8c32': '#ffad5c', '#fff000': '#ffdc5e',
  '#00e84a': '#8fe3ae', '#00740f': '#4fae7c', '#009f89': '#45c4b4',
  '#00aaff': '#6ccaf7', '#063cff': '#5c8df0', '#7400ff': '#9a7cf2',
  '#d000ff': '#cf8bee', '#ff00a8': '#ff8cc0', '#451c00': '#b08a68',
  '#888888': '#aab5b7', '#111111': '#4a5a6c',
};

// the swatch to show as picked for a saved color (an unknown color is kept as it is)
export const normalizeFishColor = (color) => {
  const key = String(color ?? '').toLowerCase();
  return LEGACY_FISH_COLORS[key] ?? (key || FISH_COLORS[0]);
};
export const fishTintName = (color) => FISH_TINTS.find(([c]) => c === color)?.[1] ?? 'Custom';
