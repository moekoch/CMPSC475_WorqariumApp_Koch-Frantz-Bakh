import { StyleSheet, Text } from 'react-native';
import { useSettings } from '../context/settings';

// Text that follows Settings > Text size. Drop-in for react-native's Text: font size (and line height)
// are multiplied by the chosen scale.
export default function AppText({ style, ...props }) {
  const { textScale } = useSettings();
  if (textScale === 1) return <Text style={style} {...props} />;

  const flat = StyleSheet.flatten(style) || {};
  const scaled = {};
  if (typeof flat.fontSize === 'number') scaled.fontSize = flat.fontSize * textScale;
  if (typeof flat.lineHeight === 'number') scaled.lineHeight = flat.lineHeight * textScale;
  return <Text style={[style, scaled]} {...props} />;
}
