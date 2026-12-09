// Central registry of the aquarium's inhabitants.
// Each species maps to its PNG (transparent) + swim metadata used by <FishSprite />.
// The art matches the web app (flat vector, every fish faces RIGHT; sources in the web repo's /art-src).

export const FISH_SPECIES = {
  orangeClownfish: {
    label: "Clownfish",
    source: require("../../assets/images/fish/orangeClownfish.png"),
    aspect: 640 / 416,
    baseTint: "#ff7a3d",
  },
  blueTang: {
    label: "Blue Tang",
    source: require("../../assets/images/fish/blueTang.png"),
    aspect: 640 / 416,
    baseTint: "#2d8fd6",
  },
  blueTangDistant: {
    label: "Blue Tang (distant)",
    source: require("../../assets/images/fish/blueTang.png"),
    aspect: 640 / 416,
    baseTint: "#2d8fd6",
  },
  linedButterflyfish: {
    label: "Lined Butterflyfish",
    source: require("../../assets/images/fish/linedButterflyfish.png"),
    aspect: 640 / 416,
    baseTint: "#f5f1e6",
  },
  moorishIdol: {
    label: "Moorish Idol",
    source: require("../../assets/images/fish/moorishIdol.png"),
    aspect: 640 / 416,
    baseTint: "#f2d94e",
  },
  clownfishDistant: {
    label: "Clownfish (distant)",
    source: require("../../assets/images/fish/orangeClownfish.png"),
    aspect: 640 / 416,
    baseTint: "#ff7a3d",
  },
  schoolingBannerfish: {
    label: "Schooling Bannerfish",
    source: require("../../assets/images/fish/schoolingBannerfish.png"),
    aspect: 640 / 416,
    baseTint: "#f5f1e6",
  },
  threadfinButterflyfish: {
    label: "Threadfin Butterflyfish",
    source: require("../../assets/images/fish/threadfinButterflyfish.png"),
    aspect: 640 / 416,
    baseTint: "#f2e9c9",
  },
};

// the card-game dealer
export const SHARK_IMAGE = require("../../assets/images/fish/shark.png");

export const FISH_KEYS = Object.keys(FISH_SPECIES);

export const getFish = (key) =>
  FISH_SPECIES[key] || FISH_SPECIES.orangeClownfish;
