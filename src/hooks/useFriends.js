import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { connectSocket, disconnectSocket } from '../lib/socket';

// online friends first, then A to Z (same as web)
const byOnlineThenName = (a, b) => Number(b.online) - Number(a.online) || a.username.localeCompare(b.username);

// The friends list plus the requests other people sent me. The server tells us live when a friend
// comes online or goes offline, or when a request arrives, so the list stays current.
export function useFriends() {
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      const [accepted, incoming] = await Promise.all([
        api('/api/users/me/friends'),
        api('/api/friends?status=pending&direction=incoming'),
      ]);
      setFriends([...accepted].sort(byOnlineThenName));
      setRequests(incoming);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();

    const socket = connectSocket();
    const onPresence = ({ userId, online }) => {
      setFriends((prev) => prev
        .map((friend) => (friend.userId === userId ? { ...friend, online } : friend))
        .sort(byOnlineThenName));
    };
    socket.on('friend:request', refresh);
    socket.on('friend:accepted', refresh);
    socket.on('friend:removed', refresh);
    socket.on('friend:presence', onPresence);

    return () => {
      socket.off('friend:request', refresh);
      socket.off('friend:accepted', refresh);
      socket.off('friend:removed', refresh);
      socket.off('friend:presence', onPresence);
      disconnectSocket();
    };
  }, [refresh]);

  // run a change, then reload. Resolves { ok: true, result } or { ok: false, error }.
  const run = useCallback(async (path, options) => {
    try {
      const result = await api(path, options);
      await refresh();
      return { ok: true, result };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }, [refresh]);

  return {
    friends,
    requests,
    loaded,
    error,
    addFriend: (username) => run('/api/friends', { method: 'POST', body: { username } }),
    acceptRequest: (id) => run(`/api/friends/${id}`, { method: 'PATCH', body: { status: 'accepted' } }),
    declineRequest: (id) => run(`/api/friends/${id}`, { method: 'DELETE' }),
    removeFriend: (id) => run(`/api/friends/${id}`, { method: 'DELETE' }),
  };
}
