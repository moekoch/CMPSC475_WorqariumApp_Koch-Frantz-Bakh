import { useCallback, useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { api } from '../lib/api';
import { connectSocket, disconnectSocket } from '../lib/socket';
import { announceReward } from '../lib/rewards';

// one fish in session positioned 0 to 1
export type Player = {
    id: string;
    username: string;
    avatarKey: string;
    avatarColor?: string;
    x: number;
    y: number;
};

// what someone said: shown over their fish and in the chat bar
export type ChatMessage = {
    id: string;
    messageId?: string;
    username: string;
    text: string;
    at: number;
};

// how long a speech bubble stays up (same as web)
const CHAT_BUBBLE_MS = 6000;

// give up waiting for the server's answer to a chat message
const CHAT_ACK_TIMEOUT_MS = 2500;

// join session and keep track of fish
export function useSession(sessionId: string) {
    // user fish
    const [self, setSelf] = useState<Player | null>(null);

    // others' fish
    const [players, setPlayers] = useState<Record<string, Player>>({});

    // error message
    const [error, setError] = useState('');

    // speech bubbles showing right now, keyed by player id
    const [chatBubbles, setChatBubbles] = useState<Record<string, ChatMessage>>({});

    // newest message in the room
    const [latestMessage, setLatestMessage] = useState<ChatMessage | null>(null);

    // when a chat break ends (ISO text), set by the server when muted
    const [chatBreakUntil, setChatBreakUntil] = useState<string | null>(null);

    // a notice from a moderator
    const [moderationNotice, setModerationNotice] = useState('');

    // socket for screen
    const socketRef = useRef<Socket | null>(null);

    useEffect(() => {
        const socket = connectSocket();
        socketRef.current = socket;

        // ask to join (on every connect and reconnect, or right now if already connected)
        const join = () => {
            setError('');
            socket.emit('session:join', { sessionId });
        };
        socket.on('connect', join);
        // a match against other people paid out (the server records those itself)
        socket.on('wallet:reward', announceReward);
        if (socket.connected) join();

        // timers that take each speech bubble down
        const bubbleTimers = new Map<string, ReturnType<typeof setTimeout>>();

        // someone said something
        socket.on('chat:message', (message: ChatMessage) => {
            if (!message || typeof message.text !== 'string') return;
            setLatestMessage(message);
            setChatBubbles((prev) => ({ ...prev, [message.id]: message }));
            clearTimeout(bubbleTimers.get(message.id));
            bubbleTimers.set(message.id, setTimeout(() => {
                setChatBubbles((prev) => {
                    const next = { ...prev };
                    delete next[message.id];
                    return next;
                });
                bubbleTimers.delete(message.id);
            }, CHAT_BUBBLE_MS));
        });

        // chat break started, ended, or a warning arrived
        socket.on('moderation:muted', (info: { until?: string }) => setChatBreakUntil(info?.until ?? null));
        socket.on('moderation:unmuted', () => setChatBreakUntil(null));
        socket.on('moderation:warning', (info: { message?: string }) => {
            setModerationNotice(info?.message ?? 'Please keep chat friendly.');
        });

        // server sends user fish then others
        socket.on('session:self', (player: Player) => {
            setSelf(player);

            // the server can send a default fish on login, so use the fish and color saved in the tank
            api('/api/users/me/tank')
                .then((tank: { fishKey?: string | null; fishColor?: string }) => {
                    setSelf((prev) => (prev && prev.id === player.id ? {
                        ...prev,
                        avatarKey: tank.fishKey || prev.avatarKey,
                        avatarColor: tank.fishColor || prev.avatarColor,
                    } : prev));
                })
                .catch(() => {});
        });
        socket.on('session:players', (list: Player[]) => {
            setPlayers(Object.fromEntries(list.map((p) => [p.id, p])));
        });

        // someone arrived
        socket.on('player:join', (player: Player) => {
            setPlayers((prev) => ({ ...prev, [player.id]: player }));
        });

        // someone moved
        socket.on('player:move', ({ id, x, y }: { id: string; x: number; y: number }) => {
            setPlayers((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], x, y } } : prev));
        })

        // a fish was changed in the shop or tank
        socket.on('player:avatar', ({ id, avatarKey }: { id: string; avatarKey: string }) => {
            setSelf((prev) => (prev && prev.id === id ? { ...prev, avatarKey } : prev));
            setPlayers((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], avatarKey } } : prev));
        });

        // a fish color was changed in the tank
        socket.on('player:color', ({ id, avatarColor }: { id: string; avatarColor: string }) => {
            setSelf((prev) => (prev && prev.id === id ? { ...prev, avatarColor } : prev));
            setPlayers((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], avatarColor } } : prev));
        });

        // someone left
        socket.on('player:leave', ({ id }: { id: string }) => {
            setPlayers((prev) => {
                const next = { ...prev };
                delete next[id];
                return next;
            });
        });

        // server refused
        socket.on('session:error', (data: { error: string }) => setError(data.error));
        socket.on('connect_error', (err: Error) => {
            setError(err.message === 'unauthorized' ? 'unauthorized' : 'Could not reach the server.');
        });

        // server ended connection
        socket.on('disconnect', (reason: string) => {
            if (reason === 'io server disconnect') {
                setError('You joined from another tab or device.');
            }
        });

        // leave screen
        return () => {
            bubbleTimers.forEach((timer) => clearTimeout(timer));
            socket.emit('session:leave');
            disconnectSocket();
            socketRef.current = null;
        };
    }, [sessionId]);

    // move user fish
    const move = useCallback((x: number, y: number) => {
        // ignore a tap that has no usable spot (the web build can give undefined positions)
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        const nextX = Math.min(1, Math.max(0, x));
        const nextY = Math.min(1, Math.max(0, y));
 
        // show immediately
        setSelf((prev) => (prev ? { ...prev, x: nextX, y: nextY } : prev));
 
        // tell everyone else
        socketRef.current?.emit('move', { x: nextX, y: nextY });
    }, []);

    // say something to the room: resolves { ok: true } or { ok: false, error, code, until }
    const sendChat = useCallback((text: string) => new Promise<{ ok: boolean; error?: string; code?: string; until?: string }>((resolve) => {
        const socket = socketRef.current;
        if (!socket?.connected) {
            resolve({ ok: false, error: 'Not connected yet.' });
            return;
        }
        socket.timeout(CHAT_ACK_TIMEOUT_MS).emit('chat:send', { text }, (timeoutError: Error | null, response?: { ok: boolean; error?: string; code?: string; until?: string }) => {
            if (timeoutError) {
                resolve({ ok: false, error: "Chat isn't available on the server yet." });
                return;
            }
            const result = response ?? { ok: true };
            if (result.code === 'MUTED' && result.until) setChatBreakUntil(result.until);
            resolve(result);
        });
    }), []);

    const clearModerationNotice = useCallback(() => setModerationNotice(''), []);

    return {
        self, players, error, move,
        chatBubbles, latestMessage, sendChat, chatBreakUntil, moderationNotice, clearModerationNotice,
    };
}