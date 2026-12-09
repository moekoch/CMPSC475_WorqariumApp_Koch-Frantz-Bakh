import { usePathname } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { api, getToken } from '../lib/api';

// same keys and defaults as the shared server (services/settings.js) and the web Settings page
export const DEFAULT_SETTINGS = {
  reducedMotion: false,
  ambientAudio: false,
  textSize: 'standard', // standard | large | larger | largest
  focusMinutes: 25,
  tankVisitors: 'friends',
  directMessages: 'friends',
  onlineStatus: 'friends',
  showFocusStatus: true,
  chatNotifications: 'mentions',
};

// how much bigger text gets (the web app does the same: 20px / 22px on a 16px page, 18px / 20px on small screens)
export const TEXT_SCALES = { standard: 1, large: 1.125, larger: 1.25, largest: 1.4 };

const SettingsContext = createContext({
  settings: DEFAULT_SETTINGS,
  textScale: 1,
  reduceMotion: false,
  update: () => {},
  reload: () => {},
});

// Holds this user's settings for the whole app so every screen can follow them. They come from the
// server (so they follow the user between web and mobile). Reduced motion also turns on if the phone's own
// "reduce motion" setting is on, like the web app does for the device-level setting.
export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [deviceReducesMotion, setDeviceReducesMotion] = useState(false);
  const [error, setError] = useState('');
  const pathname = usePathname();

  const reload = useCallback(async () => {
    if (!(await getToken())) return;
    try {
      const saved = await api('/api/users/me/settings');
      setSettings({ ...DEFAULT_SETTINGS, ...saved });
      setError('');
    } catch (err) {
      if (err.status !== 401) setError('Could not load your settings.');
    }
  }, []);

  // load after sign-in (the first time a signed-in screen shows)
  const signedOutScreen = pathname === '/login' || pathname === '/register' || pathname === '/';
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!signedOutScreen) reload();
  }, [signedOutScreen, reload]);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setDeviceReducesMotion).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setDeviceReducesMotion);
    return () => subscription.remove();
  }, []);

  // change one setting: show it right away, then save it on the server
  const update = useCallback((key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setError('');
    api('/api/users/me/settings', { method: 'PATCH', body: { [key]: value } }).catch(() => {
      setError('Could not save that change.');
    });
  }, []);

  const value = useMemo(() => ({
    settings,
    error,
    textScale: TEXT_SCALES[settings.textSize] ?? 1,
    reduceMotion: settings.reducedMotion || deviceReducesMotion,
    update,
    reload,
  }), [settings, error, deviceReducesMotion, update, reload]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
