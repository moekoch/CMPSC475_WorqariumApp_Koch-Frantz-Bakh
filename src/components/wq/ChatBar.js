import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Text from '../../components/AppText';
import { WQ, WQ_FONT } from '../../constants/wq';
import { api } from '../../lib/api';

// longest message allowed (the server cuts to the same length)
const MAX_MESSAGE_LENGTH = 120;

// what a message or person can be reported for: [value the server expects, label]
const REPORT_REASONS = [
  ['profanity', 'Bad language'],
  ['hate', 'Hateful words'],
  ['harassment', 'Mean or bullying'],
  ['threat', 'Threats'],
  ['privacy', 'Personal info or links'],
  ['sexual', 'Not appropriate'],
  ['spam', 'Spam'],
  ['other', 'Something else'],
];

// Room chat for the Map and Library (same as the web chat bar). The newest message is written here,
// the server checks every message, and the newest one from someone else can be reported or ignored.
// `chat` is the chat part of what useSession returns.
export default function ChatBar({ chat }) {
  const { self, latestMessage, sendChat, chatBreakUntil, moderationNotice, clearModerationNotice } = chat;

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  // a line under the latest message: { text, isError, undo? }
  const [note, setNote] = useState(null);

  // which report is open: 'message' | 'user' | null
  const [reporting, setReporting] = useState(null);

  // ticks once a second on a chat break so the field unlocks when it ends
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!chatBreakUntil) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [chatBreakUntil]);

  const isOnBreak = Boolean(chatBreakUntil) && new Date(chatBreakUntil).getTime() > now;
  const breakEndsAt = isOnBreak
    ? new Date(chatBreakUntil).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : '';

  const send = async () => {
    const message = draft.replace(/\s+/g, ' ').trim();
    if (!message || sending || isOnBreak) return;
    setSending(true);
    setNote(null);
    const result = await sendChat(message);
    setSending(false);
    if (result.ok) setDraft('');
    else setNote({ text: result.error ?? 'Could not send that.', isError: true });
  };

  // report the newest message or the person who wrote it
  const submitReport = async (reason) => {
    const body = reporting === 'message'
      ? { messageId: latestMessage.messageId, reason }
      : { userId: latestMessage.id, reason };
    try {
      await api('/api/reports', { method: 'POST', body });
      setNote({ text: reporting === 'message' ? 'Thanks for telling us. A moderator will take a look.' : 'Report submitted. Thank you for helping keep the community safe.', isError: false });
    } catch (error) {
      const messages = {
        401: 'Your session has expired. Please sign in again.',
        409: 'You already have an open report for this user.',
        429: 'You have submitted too many reports. Please wait an hour before trying again.',
      };
      setNote({ text: messages[error.status] ?? error.message, isError: true });
    }
    setReporting(null);
  };

  // stop seeing someone's chat
  const ignore = async () => {
    const { id, username } = latestMessage;
    try {
      await api('/api/blocks', { method: 'POST', body: { userId: id } });
      setNote({ text: `You won't see messages from ${username} anymore.`, isError: false, undo: { id, username } });
    } catch (error) {
      setNote({ text: error.message, isError: true });
    }
  };

  const undoIgnore = async ({ id, username }) => {
    try {
      await api(`/api/blocks/${id}`, { method: 'DELETE' });
      setNote({ text: `${username} is no longer ignored.`, isError: false });
    } catch (error) {
      setNote({ text: error.message, isError: true });
    }
  };

  const shownNote = note ?? (moderationNotice ? { text: moderationNotice, isError: true } : null);
  const canActOnLatest = Boolean(latestMessage && self && latestMessage.id !== self.id && latestMessage.messageId);

  const latestText = shownNote?.text
    ?? (isOnBreak
      ? `You're on a chat break until ${breakEndsAt}.`
      : latestMessage
        ? `${latestMessage.username}: ${latestMessage.text}`
        : 'Nobody has said anything yet. Say hello!');

  return (
    <View style={styles.bar} accessibilityLabel="Room chat">
      <View style={styles.top}>
        <Text
          style={[styles.latest, shownNote?.isError && styles.latestError]}
          numberOfLines={2}
          accessibilityRole="text"
          accessibilityLiveRegion="polite"
        >
          {latestText}
        </Text>
        {!!shownNote?.undo && (
          <Pressable onPress={() => undoIgnore(shownNote.undo)} accessibilityRole="button" style={styles.link}>
            <Text style={styles.linkText}>Undo</Text>
          </Pressable>
        )}
      </View>

      {!shownNote && canActOnLatest && !reporting && (
        <View style={styles.actions}>
          <Pressable onPress={() => setReporting('message')} accessibilityRole="button" style={styles.link}>
            <Text style={styles.linkText}>Report message</Text>
          </Pressable>
          <Pressable onPress={() => setReporting('user')} accessibilityRole="button" style={styles.link}>
            <Text style={styles.linkText}>Report user</Text>
          </Pressable>
          <Pressable onPress={ignore} accessibilityRole="button" style={styles.link}>
            <Text style={styles.linkText}>Ignore {latestMessage.username}</Text>
          </Pressable>
        </View>
      )}

      {!!reporting && (
        <View style={styles.report}>
          <Text style={styles.reportTitle}>
            {reporting === 'message' ? 'What was wrong with that message?' : `Report ${latestMessage?.username ?? 'user'} for…`}
          </Text>
          <View style={styles.chips}>
            {REPORT_REASONS.map(([value, label]) => (
              <Pressable key={value} onPress={() => submitReport(value)} accessibilityRole="button" style={styles.chip}>
                <Text style={styles.chipText}>{label}</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => setReporting(null)} accessibilityRole="button" style={styles.link}>
              <Text style={styles.linkText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      )}

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          value={draft}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder={isOnBreak ? `Chat break until ${breakEndsAt}` : 'Say hello…'}
          placeholderTextColor={WQ.text}
          editable={!isOnBreak}
          returnKeyType="send"
          onSubmitEditing={send}
          onChangeText={(text) => {
            setDraft(text);
            setNote(null);
            if (moderationNotice) clearModerationNotice();
          }}
          accessibilityLabel="Message the room"
        />
        <Pressable
          onPress={send}
          disabled={!draft.trim() || sending || isOnBreak}
          accessibilityRole="button"
          accessibilityLabel="Send message"
          style={[styles.send, (!draft.trim() || sending || isOnBreak) && styles.sendOff]}
        >
          <Ionicons name="paper-plane-outline" size={18} color={WQ.lime} />
          <Text style={styles.sendText}>Send</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: WQ.surface,
    borderColor: WQ.line,
    borderRadius: WQ.radiusLg,
    borderWidth: 1,
    gap: 6,
    marginHorizontal: 10,
    marginTop: 8,
    padding: 10,
  },
  top: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  latest: { color: WQ.ink, flex: 1, fontFamily: WQ_FONT.medium, fontSize: 13 },
  latestError: { color: WQ.error },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  link: { justifyContent: 'center', minHeight: 44, paddingHorizontal: 8 },
  linkText: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 13, textDecorationLine: 'underline' },
  report: { gap: 4 },
  reportTitle: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 12 },
  chips: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { backgroundColor: WQ.mint, borderColor: WQ.lineStrong, borderRadius: WQ.radiusPill, borderWidth: 1, justifyContent: 'center', minHeight: 44, paddingHorizontal: 12 },
  chipText: { color: WQ.ink, fontFamily: WQ_FONT.medium, fontSize: 12 },
  form: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  input: {
    backgroundColor: WQ.white,
    borderColor: WQ.lineStrong,
    borderRadius: WQ.radiusPill,
    borderWidth: 1,
    color: WQ.ink,
    flex: 1,
    fontFamily: WQ_FONT.regular,
    fontSize: 14,
    minHeight: 44,
    paddingHorizontal: 14,
  },
  send: { alignItems: 'center', backgroundColor: WQ.ink, borderRadius: WQ.radiusPill, flexDirection: 'row', gap: 4, justifyContent: 'center', minHeight: 44, paddingHorizontal: 14 },
  sendOff: { opacity: 0.45 },
  sendText: { color: WQ.lime, fontFamily: WQ_FONT.bold, fontSize: 13 },
});
