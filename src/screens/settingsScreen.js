import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import Text from '../components/AppText';
import RoomHeading from '../components/wq/RoomHeading';
import WqScreen from '../components/wq/WqScreen';
import { WQ, WQ_FONT, WQ_UI } from '../constants/wq';
import { useSettings } from '../context/settings';
import { api, clearToken } from '../lib/api';
import { disconnectSocket } from '../lib/socket';

// choices for each three-way setting: [value, label]
const TEXT_SIZES = [['standard', 'Standard'], ['large', 'Large'], ['larger', 'Larger'], ['largest', 'Largest']];
const FOCUS_LENGTHS = [[15, '15 min'], [25, '25 min'], [45, '45 min']];
const WHO = [['friends', 'Friends'], ['everyone', 'Everyone'], ['nobody', 'No one']];
const CHAT_NOTIFICATIONS = [['mentions', 'Mentions'], ['all', 'All'], ['none', 'None']];

// button used on cards and popups
function Button({ label, onPress, variant = 'primary', busy = false, grow = false }) {
  const isLight = variant === 'primary' || variant === 'danger';
  return (
    <Pressable
      style={[
        styles.btn,
        variant === 'primary' && styles.btnPrimary,
        variant === 'secondary' && styles.btnSecondary,
        variant === 'danger' && styles.btnDanger,
        variant === 'dangerOutline' && styles.btnDangerOutline,
        grow && styles.btnGrow,
        busy && styles.btnBusy,
      ]}
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: busy }}
    >
      {busy ? (
        <ActivityIndicator color={isLight ? WQ.white : WQ.ink} />
      ) : (
        <Text style={[styles.btnText, isLight && styles.btnTextLight, variant === 'dangerOutline' && styles.btnTextDanger]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

// labeled password input
function PasswordField({ label, value, onChangeText, textContentType }) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        textContentType={textContentType}
        accessibilityLabel={label}
      />
    </View>
  );
}

// popup covers screen
function Popup({ visible, onClose, children }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.popup} accessibilityViewIsModal>{children}</View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// title and hint on top, the control under it
function SettingRow({ title, hint, children }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowTitle}>{title}</Text>
      <Text style={styles.rowHint}>{hint}</Text>
      {children}
    </View>
  );
}

// on/off setting
function ToggleRow({ title, hint, value, onChange }) {
  return (
    <View style={styles.row}>
      <View style={styles.toggleLine}>
        <View style={{ flex: 1 }}>
          <Text style={styles.rowTitle}>{title}</Text>
          <Text style={styles.rowHint}>{hint}</Text>
        </View>
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ false: '#8fa6a3', true: WQ.ink }}
          thumbColor={WQ.white}
          accessibilityLabel={title}
        />
      </View>
    </View>
  );
}

// three-way choice
function Segments({ label, value, options, onChange }) {
  return (
    <View style={styles.segmented} accessibilityRole="radiogroup">
      {options.map(([optionValue, optionLabel]) => {
        const selected = value === optionValue;
        return (
          <Pressable
            key={String(optionValue)}
            style={[styles.segment, selected && styles.segmentSelected]}
            onPress={() => onChange(optionValue)}
            accessibilityRole="radio"
            accessibilityLabel={`${label}: ${optionLabel}`}
            accessibilityState={{ checked: selected, selected }}
          >
            <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{optionLabel}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function SettingsScreen({ navigation }) {
  // settings are shared by the whole app (so text size and reduced motion apply everywhere)
  const { settings, update, error: settingsError } = useSettings();

  // which popup is open
  const [popup, setPopup] = useState(null);

  // password form fields and message underneath
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // password typed in delete popup and message underneath
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');

  // true while waiting for server
  const [busy, setBusy] = useState(false);


  // close any popup and clear everything typed
  const closePopup = () => {
    setPopup(null);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
    setDeletePassword('');
    setDeleteError('');
  };

  // forget login token, leave live session, go back to login
  const leaveApp = async () => {
    await clearToken();
    disconnectSocket();
    closePopup();
    navigation?.replace?.('login');
  };

  // check password form then save
  const handlePasswordSubmit = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('Fill in all three fields.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setBusy(true);
    setPasswordError('');
    try {
      // server checks current password and saves new one
      await api('/api/users/me/password', { method: 'PATCH', body: { currentPassword, newPassword } });
      closePopup();
    } catch (error) {
      setPasswordError(error.message);
    } finally {
      setBusy(false);
    }
  };

  // delete user account
  const handleDelete = async () => {
    if (!deletePassword) {
      setDeleteError('Enter your password to delete your account.');
      return;
    }

    setBusy(true);
    setDeleteError('');
    try {
      // server deletes account the token belongs to
      await api('/api/users/me', { method: 'DELETE', body: { password: deletePassword } });
      await leaveApp();
    } catch (error) {
      setDeleteError(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <WqScreen crumb="Settings" active="Settings" navigation={navigation}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <RoomHeading eyebrow="COMFORT & CONTROLS" title="Settings" subtitle="Make the aquarium fit the way you work." />
        {!!settingsError && <Text accessibilityRole="alert" style={styles.error}>{settingsError}</Text>}

        {/* comfort and accessibility */}
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.cardTitle}>Comfort &amp; accessibility</Text>
          <ToggleRow title="Reduced motion" hint="Keep bubbles and transitions still." value={settings.reducedMotion} onChange={(v) => update('reducedMotion', v)} />
          <ToggleRow title="Ambient audio" hint="A quieter aquarium, by default." value={settings.ambientAudio} onChange={(v) => update('ambientAudio', v)} />
          <SettingRow title="Text size" hint="Choose a comfortable reading size.">
            <Segments label="Text size" value={settings.textSize} options={TEXT_SIZES} onChange={(v) => update('textSize', v)} />
          </SettingRow>
          <SettingRow title="Focus duration" hint="Make room for a pause when needed.">
            <Segments label="Focus duration" value={settings.focusMinutes} options={FOCUS_LENGTHS} onChange={(v) => update('focusMinutes', v)} />
          </SettingRow>
        </View>

        {/* privacy and notifications */}
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.cardTitle}>Privacy &amp; notifications</Text>
          <SettingRow title="Tank visitors" hint="You choose who can drop in.">
            <Segments label="Tank visitors" value={settings.tankVisitors} options={WHO} onChange={(v) => update('tankVisitors', v)} />
          </SettingRow>
          <SettingRow title="Direct messages" hint="Keep your conversations comfortable.">
            <Segments label="Direct messages" value={settings.directMessages} options={WHO} onChange={(v) => update('directMessages', v)} />
          </SettingRow>
          <SettingRow title="Online status" hint="Who can see when you’re online.">
            <Segments label="Online status" value={settings.onlineStatus} options={WHO} onChange={(v) => update('onlineStatus', v)} />
          </SettingRow>
          <ToggleRow title="Show focus status" hint="Let friends know you are focusing." value={settings.showFocusStatus} onChange={(v) => update('showFocusStatus', v)} />
          <SettingRow title="Chat notifications" hint="Only the messages you want.">
            <Segments label="Chat notifications" value={settings.chatNotifications} options={CHAT_NOTIFICATIONS} onChange={(v) => update('chatNotifications', v)} />
          </SettingRow>
        </View>

        {/* account */}
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.cardTitle}>Account</Text>
          <Button label="Change password" variant="secondary" onPress={() => setPopup('password')} />
          <Button label="Log out" variant="secondary" onPress={() => setPopup('logout')} />
          <Button label="Delete account" variant="dangerOutline" onPress={() => setPopup('delete')} />
        </View>
      </ScrollView>

      {/* change password popup */}
      <Popup visible={popup === 'password'} onClose={closePopup}>
        <Text accessibilityRole="header" style={styles.popupTitle}>Change password</Text>
        <PasswordField label="Current password" value={currentPassword} onChangeText={setCurrentPassword} textContentType="password" />
        <PasswordField label="New password" value={newPassword} onChangeText={setNewPassword} textContentType="newPassword" />
        <PasswordField label="Confirm new password" value={confirmPassword} onChangeText={setConfirmPassword} textContentType="newPassword" />
        {!!passwordError && <Text accessibilityRole="alert" style={styles.error}>{passwordError}</Text>}
        <View style={styles.popupActions}>
          <Button label="Cancel" variant="secondary" onPress={closePopup} grow />
          <Button label="Save password" onPress={handlePasswordSubmit} busy={busy} grow />
        </View>
      </Popup>

      {/* log out popup */}
      <Popup visible={popup === 'logout'} onClose={closePopup}>
        <Text accessibilityRole="header" style={styles.popupTitle}>Log out?</Text>
        <Text style={styles.popupText}>You’ll need to log in again to get back in.</Text>
        <View style={styles.popupActions}>
          <Button label="Cancel" variant="secondary" onPress={closePopup} grow />
          <Button label="Log out" onPress={leaveApp} grow />
        </View>
      </Popup>

      {/* delete account popup */}
      <Popup visible={popup === 'delete'} onClose={closePopup}>
        <Text accessibilityRole="header" style={styles.popupTitle}>Delete your account?</Text>
        <Text style={styles.popupText}>This permanently deletes your account and can’t be undone.</Text>
        <PasswordField label="Enter your password to confirm" value={deletePassword} onChangeText={setDeletePassword} textContentType="password" />
        {!!deleteError && <Text accessibilityRole="alert" style={styles.error}>{deleteError}</Text>}
        <View style={styles.popupActions}>
          <Button label="Cancel" variant="secondary" onPress={closePopup} grow />
          <Button label="Delete account" variant="danger" onPress={handleDelete} busy={busy} grow />
        </View>
      </Popup>
    </WqScreen>
  );
}

const styles = StyleSheet.create({
  content: { ...WQ_UI.page },
  card: { ...WQ_UI.card, gap: 16, padding: 16 },
  cardTitle: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 18 },

  // one setting
  row: { gap: 4 },
  rowTitle: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 15 },
  rowHint: { color: WQ.text, fontFamily: WQ_FONT.regular, fontSize: 13 },
  toggleLine: { alignItems: 'center', flexDirection: 'row', gap: 16 },

  // three-way choice
  segmented: { backgroundColor: WQ.mint, borderColor: WQ.line, borderRadius: 14, borderWidth: 1, flexDirection: 'row', gap: 4, marginTop: 6, padding: 4 },
  segment: { alignItems: 'center', borderRadius: 10, flex: 1, justifyContent: 'center', minHeight: 44, paddingHorizontal: 4 },
  segmentSelected: { backgroundColor: WQ.ink },
  segmentText: { color: WQ.ink, fontFamily: WQ_FONT.medium, fontSize: 13 },
  segmentTextSelected: { color: WQ.white, fontFamily: WQ_FONT.bold },

  // buttons
  btn: { alignItems: 'center', borderRadius: 999, justifyContent: 'center', minHeight: 48, paddingHorizontal: 20 },
  btnGrow: { flex: 1 },
  btnBusy: { opacity: 0.6 },
  btnPrimary: { backgroundColor: WQ.ink },
  btnSecondary: { backgroundColor: WQ.mint, borderColor: WQ.lineStrong, borderWidth: 1.5 },
  btnDanger: { backgroundColor: WQ.error },
  btnDangerOutline: { backgroundColor: WQ.white, borderColor: WQ.error, borderWidth: 1.5 },
  btnText: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 15 },
  btnTextLight: { color: WQ.white },
  btnTextDanger: { color: WQ.error },

  // popups
  backdrop: { backgroundColor: WQ.overlay, flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  popup: { alignSelf: 'center', backgroundColor: WQ.white, borderRadius: 24, gap: 12, maxWidth: 400, padding: 24, width: '100%' },
  popupTitle: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 20, textAlign: 'center' },
  popupText: { color: WQ.text, fontFamily: WQ_FONT.regular, fontSize: 15, textAlign: 'center' },
  popupActions: { flexDirection: 'row', gap: 12, marginTop: 6 },

  // inputs and errors
  label: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 13, marginBottom: 4 },
  input: {
    backgroundColor: WQ.white,
    borderColor: WQ.lineStrong,
    borderRadius: WQ.radiusSm,
    borderWidth: 1.5,
    color: WQ.ink,
    fontFamily: WQ_FONT.regular,
    fontSize: 16,
    minHeight: 46,
    paddingHorizontal: 12,
  },
  error: { color: WQ.error, fontFamily: WQ_FONT.bold, fontSize: 13 },
});
