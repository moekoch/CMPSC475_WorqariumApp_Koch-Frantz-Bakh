import { Image } from 'react-native';
import { ITEM_ASSETS, ITEM_KEYS } from '../../constants/itemAssets';

// draws an item's image (the art is square, with the piece standing on the bottom edge)
export default function ItemSprite({ itemKey, width, style }) {
  const source = ITEM_ASSETS[itemKey] ?? ITEM_ASSETS[ITEM_KEYS[0]];

  return (
    <Image
      source={source}
      style={[{ width, height: width }, style]}
      resizeMode="contain"
      accessible={false}
    />
  );
}
