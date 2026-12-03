import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';
import { WQ } from '../../constants/wq';

// the web app's ocean scene (light teal at the top to deeper water), used behind login and register
export default function WqScene({ children, style }) {
  return (
    <LinearGradient colors={WQ.scene} style={[StyleSheet.absoluteFill, style]}>
      {children}
    </LinearGradient>
  );
}
