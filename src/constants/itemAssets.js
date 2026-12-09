// Tank decor art (the same files as the web app; sources in the web repo's /art-src).
// Each piece stands on the bottom edge of its square image, so it is placed by its base.
// Add the image to assets/images/items, then add a line here for each new item.
export const ITEM_ASSETS = {
  seagrassPlanter: require('../../assets/images/items/seagrassPlanter.png'),
  coralGarden: require('../../assets/images/items/coralGarden.png'),
  stoneArch: require('../../assets/images/items/stoneArch.png'),
  bubbleLamp: require('../../assets/images/items/bubbleLamp.png'),
  shellChair: require('../../assets/images/items/shellChair.png'),
  treasureChest: require('../../assets/images/items/treasureChest.png'),
  pearlClam: require('../../assets/images/items/pearlClam.png'),
  kelpCluster: require('../../assets/images/items/kelpCluster.png'),
  reefRug: require('../../assets/images/items/reefRug.png'),
  sandCastle: require('../../assets/images/items/sandCastle.png'),
  bookStack: require('../../assets/images/items/bookStack.png'),
  headphones: require('../../assets/images/items/headphones.png'),
};

// all item keys the app has an image for
export const ITEM_KEYS = Object.keys(ITEM_ASSETS);

// short lines shown under each item in the store (the server sends names only)
export const ITEM_BLURBS = {
  seagrassPlanter: 'A little patch of green.',
  coralGarden: 'A soft splash of color.',
  stoneArch: 'A calm hideaway.',
  bubbleLamp: 'A gentle glow.',
  shellChair: 'Somewhere to settle in.',
  treasureChest: 'Every tank needs a secret.',
  pearlClam: 'A quiet little shine.',
  kelpCluster: 'Sways with the current.',
  reefRug: 'Soft underfin.',
  sandCastle: 'Built one grain at a time.',
  bookStack: 'For slow afternoons.',
  headphones: 'Try on a calmer current.',
};

// how big each piece looks in a tank, relative to the others (same as the web app)
export const ITEM_SCALE = {
  stoneArch: 1.25,
  kelpCluster: 1.2,
  shellChair: 1.1,
  reefRug: 1.3,
  sandCastle: 1.05,
  treasureChest: 0.9,
  pearlClam: 0.8,
  bubbleLamp: 0.95,
  bookStack: 0.65,
  headphones: 0.6,
};

export const getItemBlurb = (key) => ITEM_BLURBS[key] ?? 'A little something for your tank.';
export const getItemScale = (key) => ITEM_SCALE[key] ?? 1;
