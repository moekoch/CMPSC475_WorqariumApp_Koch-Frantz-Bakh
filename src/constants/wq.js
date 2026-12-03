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
  text: '#4f6b69',
  heading: '#000000',
  error: '#B00020',      // darker than web's red so it passes contrast on light cards

  // surfaces
  surface: 'rgba(255,255,255,0.7)',
  surfaceStrong: 'rgba(255,255,255,0.94)',
  line: 'rgba(18,64,63,0.16)',
  lineSoft: 'rgba(18,64,63,0.08)',
  tileLine: 'rgba(96,160,192,0.35)',

  // shell background (top to bottom) and ocean scene
  shell: ['#e8f8f5', '#cfeee9'],
  scene: ['#a9ece4', '#6fd0cf', '#3fa6b5'],
  tank: ['#b9efe9', '#8fdcd6', '#f3e9c8'],
  library: ['#bdeee7', '#7ccfc7'],

  // shape
  radius: 16,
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

// tint choices for a fish (same list as the web tank)
export const FISH_COLORS = [
  '#ffffff', '#e60000', '#ff8c32', '#fff000',
  '#00e84a', '#00740f', '#009f89', '#00aaff', '#063cff',
  '#7400ff', '#d000ff', '#ff00a8', '#451c00',
  '#888888', '#111111',
];
