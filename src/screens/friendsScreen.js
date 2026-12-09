import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Text from '../components/AppText';
import { FishImage } from '../components/wq/WqFish';
import RoomHeading from '../components/wq/RoomHeading';
import WqScreen from '../components/wq/WqScreen';
import { WQ, WQ_FONT, WQ_UI } from '../constants/wq';
import { useFriends } from '../hooks/useFriends';
import { api, clearToken } from '../lib/api';

// Friends, same as the web drawer: add a friend, answer requests, see who is online (online first)
export default function FriendsScreen({ navigation }) {
  const { friends, requests, loaded, error, addFriend, acceptRequest, declineRequest, removeFriend } = useFriends();
  const onlineCount = friends.filter((friend) => friend.online).length;

  const [me, setMe] = useState(null);
  const [usernameToAdd, setUsernameToAdd] = useState('');
  const [addNote, setAddNote] = useState({ text: '', isError: false });

  // the friend whose "Remove" button is waiting for a second tap
  const [confirmingRemoveId, setConfirmingRemoveId] = useState(null);

  useEffect(() => {
    api('/api/users/me')
      .then(setMe)
      .catch((err) => {
        if (err.status === 401) clearToken().then(() => navigation?.replace?.('login'));
      });
  }, [navigation]);

  const handleAdd = async () => {
    const username = usernameToAdd.trim();
    if (!username) return;
    const result = await addFriend(username);
    if (result.ok) {
      setUsernameToAdd('');
      setAddNote({
        text: result.result.status === 'accepted' ? `You and ${result.result.username} are now friends!` : 'Friend request sent.',
        isError: false,
      });
    } else {
      setAddNote({ text: result.error, isError: true });
    }
  };

  const handleRemove = async (friend) => {
    // first tap asks "Sure?", second tap removes
    if (confirmingRemoveId !== friend.id) {
      setConfirmingRemoveId(friend.id);
      return;
    }
    setConfirmingRemoveId(null);
    await removeFriend(friend.id);
  };

  return (
    <WqScreen crumb="Friends" active="Friends" navigation={navigation} username={me?.username}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <RoomHeading
          eyebrow="YOUR SCHOOL"
          title="Friends"
          subtitle={`${onlineCount} of ${friends.length} online`}
        />

        {/* add a friend by username */}
        <View style={styles.card}>
          <Text style={styles.label}>Add a friend</Text>
          <View style={styles.row}>
            <TextInput
              style={styles.input}
              value={usernameToAdd}
              maxLength={20}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="Their username"
              placeholderTextColor={WQ.text}
              onChangeText={(text) => {
                setUsernameToAdd(text);
                setAddNote({ text: '', isError: false });
              }}
              onSubmitEditing={handleAdd}
              accessibilityLabel="Friend's username"
            />
            <Pressable
              onPress={handleAdd}
              disabled={!usernameToAdd.trim()}
              accessibilityRole="button"
              style={[styles.primary, !usernameToAdd.trim() && styles.off]}
            >
              <Text style={styles.primaryText}>Add</Text>
            </Pressable>
          </View>
          {!!addNote.text && (
            <Text accessibilityLiveRegion="polite" style={[styles.note, addNote.isError && styles.noteError]}>{addNote.text}</Text>
          )}
        </View>

        {!!error && <Text accessibilityRole="alert" style={styles.noteError}>{error}</Text>}

        {/* requests waiting for an answer */}
        {requests.length > 0 && (
          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.label}>Friend requests ({requests.length})</Text>
            {requests.map((request) => (
              <View key={request.id} style={styles.friend}>
                <View style={styles.bubble}><FishImage avatarKey={request.avatarKey} width={34} /></View>
                <Text style={styles.name} numberOfLines={1}>{request.username}</Text>
                <Pressable onPress={() => acceptRequest(request.id)} accessibilityRole="button" accessibilityLabel={`Accept ${request.username}`} style={styles.primarySmall}>
                  <Text style={styles.primaryText}>Accept</Text>
                </Pressable>
                <Pressable onPress={() => declineRequest(request.id)} accessibilityRole="button" accessibilityLabel={`Decline ${request.username}`} style={styles.ghostSmall}>
                  <Text style={styles.ghostText}>Decline</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.label}>Everyone ({friends.length})</Text>
          {friends.map((friend) => (
            <View key={friend.id} style={styles.friend}>
              {/* round bubble frame around the fish */}
              <View style={styles.bubble}><FishImage avatarKey={friend.avatarKey} width={34} /></View>
              <View style={styles.nameBox}>
                <Text style={styles.name} numberOfLines={1}>{friend.username}</Text>
                <View style={styles.status}>
                  <View style={[styles.dot, friend.online && styles.dotOn]} />
                  <Text style={styles.statusText}>{friend.online ? 'Online' : 'Offline'}</Text>
                </View>
              </View>
              <Pressable
                onPress={() => handleRemove(friend)}
                accessibilityRole="button"
                accessibilityLabel={confirmingRemoveId === friend.id ? `Confirm removing ${friend.username}` : `Remove ${friend.username}`}
                style={[styles.ghostSmall, confirmingRemoveId === friend.id && styles.confirm]}
              >
                <Text style={[styles.ghostText, confirmingRemoveId === friend.id && styles.confirmText]}>{confirmingRemoveId === friend.id ? 'Sure?' : 'Remove'}</Text>
              </Pressable>
            </View>
          ))}
          {loaded && friends.length === 0 && <Text style={styles.empty}>No friends yet. Add someone above!</Text>}
        </View>
      </ScrollView>
    </WqScreen>
  );
}

const styles = StyleSheet.create({
  content: { ...WQ_UI.page },
  card: { ...WQ_UI.card },
  label: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 16 },
  row: { flexDirection: 'row', gap: 8 },
  input: { backgroundColor: WQ.white, borderColor: WQ.lineStrong, borderRadius: WQ.radiusPill, borderWidth: 1, color: WQ.ink, flex: 1, fontFamily: WQ_FONT.regular, fontSize: 14, minHeight: 44, paddingHorizontal: 14 },
  primary: { alignItems: 'center', backgroundColor: WQ.ink, borderRadius: WQ.radiusPill, justifyContent: 'center', minHeight: 44, paddingHorizontal: 18 },
  primarySmall: { alignItems: 'center', backgroundColor: WQ.ink, borderRadius: WQ.radiusPill, justifyContent: 'center', minHeight: 44, paddingHorizontal: 12 },
  primaryText: { color: WQ.lime, fontFamily: WQ_FONT.bold, fontSize: 13 },
  ghostSmall: { alignItems: 'center', backgroundColor: WQ.mint, borderColor: WQ.lineStrong, borderRadius: WQ.radiusPill, borderWidth: 1.5, justifyContent: 'center', minHeight: 44, paddingHorizontal: 12 },
  confirm: { backgroundColor: WQ.white, borderColor: WQ.error },
  confirmText: { color: WQ.error },
  ghostText: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 13 },
  off: { opacity: 0.45 },
  note: { color: WQ.ink, fontFamily: WQ_FONT.medium, fontSize: 13 },
  noteError: { color: WQ.error, fontFamily: WQ_FONT.medium, fontSize: 13 },
  friend: { alignItems: 'center', flexDirection: 'row', gap: 8, minHeight: 48 },
  bubble: { alignItems: 'center', backgroundColor: WQ.blueGray ?? WQ.mint, borderColor: WQ.white, borderRadius: 22, borderWidth: 2, height: 44, justifyContent: 'center', overflow: 'hidden', width: 44 },
  nameBox: { flex: 1, minWidth: 0 },
  name: { color: WQ.ink, flex: 1, fontFamily: WQ_FONT.bold, fontSize: 14 },
  status: { alignItems: 'center', flexDirection: 'row', gap: 5 },
  dot: { backgroundColor: WQ.white, borderColor: '#7d8f8d', borderRadius: 5, borderWidth: 2, height: 10, width: 10 },
  dotOn: { backgroundColor: '#2f9a1f', borderColor: '#2f9a1f' },
  statusText: { color: WQ.text, fontFamily: WQ_FONT.regular, fontSize: 12 },
  empty: { color: WQ.text, fontFamily: WQ_FONT.regular, fontSize: 14 },
});
