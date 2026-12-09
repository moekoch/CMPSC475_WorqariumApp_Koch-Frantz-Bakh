import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '../components/AppText';
import BubbleLoader from '../components/aquarium/BubbleLoader';
import WaterBackground, { GAMES_ROOM } from '../components/aquarium/WaterBackground';
import { AERO, Glass, GlossButton, TopPill } from '../components/GoFishUI';
import { getFish } from '../constants/fishAssets';
import { CARD_BACK, CARD_IMAGES } from '../constants/gameConstants';
import { COLORS, FONTS, RADII } from '../constants/theme';
import { connectSocket, disconnectSocket } from '../lib/socket';

const SHARK = require('../../assets/images/fish/shark.png');
const SUIT_CODES = { Clubs: 'C', Diamonds: 'D', Hearts: 'H', Spades: 'S' };

function clearQueueAckTimer(timerRef) {
  if (timerRef.current) {
    clearTimeout(timerRef.current);
    timerRef.current = null;
  }
}

function requestMatchmaking(socket, timerRef, setError, setIsQueued, setAvailablePlayers) {
  clearQueueAckTimer(timerRef);
  setError('');
  setIsQueued(true);
  setAvailablePlayers([]);
  timerRef.current = setTimeout(() => {
    setIsQueued(false);
    setError('Blackjack matchmaking did not respond. Please try again.');
  }, 8000);
  socket.emit('blackjack:queue:join', (result) => {
    clearQueueAckTimer(timerRef);
    if (!result?.ok) {
      setIsQueued(false);
      setError(result?.message || 'Could not join the Blackjack queue.');
    }
  });
}

function cardCode(card) {
  if (typeof card?.code === 'string') return card.code;
  return `${card?.rank ?? ''}${SUIT_CODES[card?.suit] ?? card?.suit ?? ''}`;
}

function getScore(hand) {
  let score = 0;
  let aces = 0;

  for (const card of hand) {
    if (card?.hidden) continue;
    if (card.rank === 'A') {
      score += 11;
      aces += 1;
    } else {
      score += ['J', 'Q', 'K'].includes(card.rank) ? 10 : Number(card.rank);
    }
  }

  while (score > 21 && aces > 0) {
    score -= 10;
    aces -= 1;
  }

  return score;
}

function getPlayerOutcome(outcome, hand, dealerHand) {
  if (outcome === 'win') return 'won';
  if (outcome === 'lost' || outcome === 'loss') return 'lost';
  if (outcome === 'draw') return 'tied';

  const playerScore = getScore(hand);
  const dealerScore = getScore(dealerHand);
  if (playerScore === dealerScore) return 'tied';
  return playerScore > 21 || (dealerScore <= 21 && playerScore < dealerScore)
    ? 'lost'
    : 'won';
}

function getResultMessage(game) {
  const yourOutcome = getPlayerOutcome(game.outcome, game.hand, game.dealerHand);
  const opponent = game.opponent;
  const opponentHand = opponent.hand || [];
  const opponentScore = opponent.score ?? getScore(opponentHand);
  const opponentOutcome = getPlayerOutcome(opponent.result, opponentHand, game.dealerHand);
  const yourMessage = yourOutcome === 'tied'
    ? "It's a tie."
    : yourOutcome === 'won'
      ? 'You won!'
      : 'You lost.';
  const opponentName = opponent.username || 'Your opponent';
  const opponentMessage = opponentScore > 21
    ? `${opponentName} busted with ${opponentScore}.`
    : opponentOutcome === 'tied'
      ? `${opponentName} tied with the dealer at ${opponentScore}.`
      : opponentOutcome === 'won'
        ? `${opponentName} won with ${opponentScore}.`
        : `${opponentName} lost with ${opponentScore}.`;

  return `${yourMessage} ${opponentMessage}`;
}

function normalizeGameState(payload) {
  if (!payload || typeof payload !== 'object') return null;

  const players = Array.isArray(payload.players) ? payload.players : [];
  const ownPlayer = players.find((player) => player.id === payload.selfId);
  const opponent = payload.opponent ?? players.find((player) => player.id !== payload.selfId);
  const hand = payload.hand ?? ownPlayer?.hand;
  const dealerHand = payload.dealerHand ?? payload.dealer?.hand;
  const status = payload.status ?? payload.phase;

  if (
    !Array.isArray(hand) ||
    !Array.isArray(dealerHand) ||
    !opponent ||
    !['playing', 'finished'].includes(status)
  ) {
    return null;
  }

  return {
    ...payload,
    hand,
    dealerHand,
    opponent,
    status,
    isYourTurn:
      typeof payload.isYourTurn === 'boolean'
        ? payload.isYourTurn
        : payload.selfId != null && payload.turnUserId === payload.selfId,
  };
}

function PlayingCards({ cards, cardWidth, hideSecondCard = false }) {
  if (!cards.length) return <Text style={styles.emptyHint}>No cards</Text>;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={styles.cardRow}>
        {cards.map((card, index) => {
          const hidden = card?.hidden || (hideSecondCard && index === 1);
          const code = cardCode(card);
          return (
            <Image
              key={`${code || 'hidden'}-${index}`}
              accessibilityLabel={hidden ? 'Face-down card' : `${card.rank} playing card`}
              source={hidden ? CARD_BACK : CARD_IMAGES[code] || CARD_BACK}
              resizeMode="stretch"
              style={[styles.card, { width: cardWidth, height: cardWidth * 1.49 }]}
            />
          );
        })}
      </View>
    </ScrollView>
  );
}

export default function BlackjackXScreen({ navigation }) {
  const [connected, setConnected] = useState(false);
  const [game, setGame] = useState(null);
  const [isQueued, setIsQueued] = useState(false);
  const [availablePlayers, setAvailablePlayers] = useState([]);
  const [selectedPlayerId, setSelectedPlayerId] = useState(null);
  const [error, setError] = useState('');
  const socketRef = useRef(null);
  const queueAckTimerRef = useRef(null);
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = Math.max(40, Math.min(58, (windowWidth - 64) / 5));

  useEffect(() => {
    const socket = connectSocket();
    socketRef.current = socket;

    const handleConnect = () => {
      setConnected(true);
      requestMatchmaking(
        socket,
        queueAckTimerRef,
        setError,
        setIsQueued,
        setAvailablePlayers,
      );
    };
    const handleDisconnect = () => {
      clearQueueAckTimer(queueAckTimerRef);
      setConnected(false);
      setGame(null);
      setIsQueued(false);
      setAvailablePlayers([]);
      setSelectedPlayerId(null);
      setError('Connection lost. Reconnect and find another player.');
    };
    const handleConnectError = (connectionError) => {
      clearQueueAckTimer(queueAckTimerRef);
      setConnected(false);
      setError(
        connectionError.message === 'unauthorized'
          ? 'Your session expired. Please sign in again.'
          : 'Could not reach the game server. Check your connection and try again.',
      );
    };
    const handleState = (payload) => {
      const nextGame = normalizeGameState(payload);
      if (!nextGame) {
        setError('The server sent an invalid Blackjack game state.');
        return;
      }

      clearQueueAckTimer(queueAckTimerRef);
      setGame(nextGame);
      setIsQueued(false);
      setAvailablePlayers([]);
      setSelectedPlayerId(null);
      setError('');
    };
    const handleLobby = (players) => {
      clearQueueAckTimer(queueAckTimerRef);
      setIsQueued(true);
      setAvailablePlayers(Array.isArray(players) ? players : []);
      setError('');
    };
    const handleError = (payload) => {
      setSelectedPlayerId(null);
      setError(
        typeof payload === 'string'
          ? payload
          : payload?.message || 'The Blackjack request failed.',
      );
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('blackjack:state', handleState);
    socket.on('blackjack:lobby', handleLobby);
    socket.on('blackjack:error', handleError);
    if (socket.connected) handleConnect();

    return () => {
      clearQueueAckTimer(queueAckTimerRef);
      socket.emit('blackjack:leave');
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('blackjack:state', handleState);
      socket.off('blackjack:lobby', handleLobby);
      socket.off('blackjack:error', handleError);
      disconnectSocket();
      socketRef.current = null;
    };
  }, []);

  const findOpponent = () => {
    const socket = socketRef.current;
    if (!socket?.connected) {
      setError('Connect to the game server before joining a Blackjack lobby.');
      return;
    }

    setGame(null);
    setSelectedPlayerId(null);
    requestMatchmaking(
      socket,
      queueAckTimerRef,
      setError,
      setIsQueued,
      setAvailablePlayers,
    );
  };

  const selectOpponent = (playerId) => {
    const socket = socketRef.current;
    if (!socket?.connected || selectedPlayerId) return;

    setSelectedPlayerId(playerId);
    setError('');
    socket.emit('blackjack:player:select', { playerId }, (result) => {
      if (!result?.ok) {
        setSelectedPlayerId(null);
        setAvailablePlayers((players) => players.filter((player) => player.id !== playerId));
        setError(result?.message || 'That player is no longer available. Choose someone else.');
      }
    });
  };

  const cancelSearch = () => {
    socketRef.current?.emit('blackjack:leave');
    navigation?.replace?.('games');
  };

  const retryConnection = () => {
    if (socketRef.current?.connected) {
      findOpponent();
      return;
    }
    setError('');
    socketRef.current?.connect();
  };

  const makeMove = (action) => {
    if (!connected || game?.status !== 'playing' || !game.isYourTurn) return;
    socketRef.current?.emit(`blackjack:${action}`);
  };

  const isYourTurn = game?.status === 'playing' && game.isYourTurn;
  const opponentCardCount = Math.max(
    0,
    Math.min(
      52,
      Math.floor(game?.opponent?.cardCount ?? game?.opponent?.hand?.length ?? 0),
    ),
  );
  const opponentCards =
    game?.status === 'finished' && Array.isArray(game.opponent.hand)
      ? game.opponent.hand
      : Array.from({ length: opponentCardCount }, (_, index) => ({ hidden: true, index }));
  return (
    <WaterBackground style={styles.root} imageSource={GAMES_ROOM}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 30 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TopPill
            label="‹ Games"
            accessibilityLabel="Back to Games"
            onPress={cancelSearch}
            styles={styles}
          />
          <Text accessibilityRole="header" style={styles.title}>Blackjack</Text>
        </View>

        {game && (
          <Glass tint={AERO.panel} radius={18} style={styles.messageBox} styles={styles}>
            <Text
              style={styles.message}
              accessibilityRole="text"
              accessibilityLiveRegion="polite"
            >
              {error || (
                game.status === 'finished' ? getResultMessage(game) : game.message
              )}
            </Text>
          </Glass>
        )}

        <Glass tint={AERO.panel} radius={28} style={styles.table} styles={styles}>
          {game ? (
            <>
              <View style={styles.seat}>
                <View style={styles.identity}>
                  <Image
                    accessibilityLabel="Shark dealer"
                    source={SHARK}
                    resizeMode="contain"
                    style={styles.avatar}
                  />
                  <View style={styles.identityCopy}>
                    <Text style={styles.handTitle}>Dealer</Text>
                    {game.status === 'finished' && (
                      <Text style={styles.seatStatus}>Score: {getScore(game.dealerHand)}</Text>
                    )}
                  </View>
                </View>
                <PlayingCards
                  cards={game.dealerHand}
                  cardWidth={cardWidth}
                  hideSecondCard={game.status === 'playing'}
                />
              </View>

              <View style={styles.seat}>
                <View style={styles.identity}>
                  <Image
                    accessibilityLabel={`${game.opponent.username || 'Opponent'} fish`}
                    source={getFish(game.opponent.avatarKey).source}
                    resizeMode="contain"
                    style={styles.avatar}
                  />
                  <View style={styles.identityCopy}>
                    <Text style={styles.handTitle} numberOfLines={1}>
                      {game.opponent.username || 'Opponent'}
                    </Text>
                    <Text style={styles.seatStatus}>
                      {game.status === 'finished'
                        ? `Score: ${game.opponent.score ?? getScore(game.opponent.hand || [])}`
                        : game.opponent.stood
                          ? 'Standing'
                          : isYourTurn
                            ? 'Your turn'
                            : 'Playing'}
                    </Text>
                  </View>
                </View>
                {game.status === 'finished' && Array.isArray(game.opponent.hand) ? (
                  <PlayingCards cards={game.opponent.hand} cardWidth={cardWidth} />
                ) : opponentCardCount ? (
                  <PlayingCards cards={opponentCards} cardWidth={cardWidth} />
                ) : (
                  <Text style={styles.emptyHint}>No cards</Text>
                )}
              </View>

              <View style={[styles.seat, isYourTurn && styles.activeSeat]}>
                <View style={styles.handHeading}>
                  <Text style={styles.handTitle}>Your hand</Text>
                  <Text style={styles.score}>Score: {getScore(game.hand)}</Text>
                </View>
                <PlayingCards cards={game.hand} cardWidth={cardWidth} />
                {isYourTurn ? (
                  <View style={styles.actions}>
                    <GlossButton
                      label="Hit"
                      onPress={() => makeMove('hit')}
                      disabled={!connected}
                      style={styles.actionButton}
                      styles={styles}
                    />
                    <GlossButton
                      label="Stand"
                      variant="aqua"
                      onPress={() => makeMove('stand')}
                      disabled={!connected}
                      style={styles.actionButton}
                      styles={styles}
                    />
                  </View>
                ) : game.status === 'playing' ? (
                  <Text style={styles.seatStatus}>
                    {game.opponent.stood ? 'Waiting for the dealer' : 'Opponent’s turn'}
                  </Text>
                ) : null}
              </View>
            </>
          ) : (
            <View style={styles.waitingArea}>
              {error ? (
                <Text style={styles.messageText} accessibilityLiveRegion="polite">
                  {error}
                </Text>
              ) : (
                <BubbleLoader
                  label={
                    connected
                      ? availablePlayers.length
                        ? 'Choose a player to start a game.'
                        : isQueued
                          ? 'Waiting for another player to join...'
                          : 'Looking for players...'
                      : 'Connecting to the game server...'
                  }
                />
              )}
            {availablePlayers.map((player) => (
              <Pressable
                key={player.id}
                accessibilityRole="button"
                accessibilityLabel={`Play Blackjack with ${player.username}`}
                disabled={!connected || Boolean(selectedPlayerId)}
                onPress={() => selectOpponent(player.id)}
                style={({ pressed }) => [
                  styles.opponentButton,
                  pressed && styles.opponentButtonPressed,
                  (Boolean(selectedPlayerId) || !connected) && styles.opponentButtonDisabled,
                ]}
              >
                <Image
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  source={getFish(player.avatarKey).source}
                  resizeMode="contain"
                  style={styles.opponentButtonAvatar}
                />
                <Text style={styles.opponentButtonText}>
                  {selectedPlayerId === player.id
                    ? `Starting with ${player.username}…`
                    : `Play ${player.username}`}
                </Text>
              </Pressable>
            ))}
            <GlossButton
              label={connected ? 'Cancel search' : 'Try again'}
              onPress={connected ? cancelSearch : retryConnection}
              styles={styles}
            />
            </View>
          )}
        </Glass>

        {game?.status === 'finished' && (
          <Glass tint={AERO.panel} radius={18} style={styles.result} styles={styles}>
            <GlossButton
              label="Find another player"
              onPress={findOpponent}
              disabled={!connected}
              styles={styles}
            />
            <GlossButton
              label="Back to Games"
              variant="aqua"
              onPress={cancelSearch}
              styles={styles}
            />
          </Glass>
        )}
      </ScrollView>
    </WaterBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    alignItems: 'center',
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingBottom: 30,
  },
  header: {
    alignItems: 'center',
    marginBottom: 16,
    width: '100%',
    position: 'relative',
  },
  title: {
    color: '#12403f',
    fontFamily: FONTS.heading,
    fontSize: 32,
    fontWeight: 'bold',
    marginTop: 2,
  },
  topPill: {
    alignItems: 'center',
    backgroundColor: AERO.panel,
    borderColor: AERO.rim,
    borderRadius: 999,
    borderWidth: 1,
    minHeight: 38,
    justifyContent: 'center',
    left: 0,
    overflow: 'hidden',
    position: 'absolute',
    width: 96,
  },
  topPillText: { color: '#12403f', fontFamily: FONTS.bodyBold, fontSize: 14 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  glass: { overflow: 'hidden' },
  gloss: { ...StyleSheet.absoluteFillObject, ...RADII.organicA },
  buttonGradient: { ...StyleSheet.absoluteFillObject, borderRadius: 16 },
  disabledButton: { opacity: 0.55 },
  table: {
    borderColor: COLORS.glassEdge,
    borderRadius: 28,
    borderWidth: 1,
    flex: 1,
    minHeight: 520,
    overflow: 'hidden',
    padding: 16,
    width: '100%',
    ...RADII.organicA,
  },
  waitingArea: {
    flex: 1,
    justifyContent: 'center',
    gap: 18,
    paddingVertical: 36,
  },
  messageText: {
    color: '#12403f',
    fontFamily: FONTS.body,
    fontSize: 14,
    textAlign: 'center',
  },
  opponentButton: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: AERO.rim,
    borderRadius: 16,
    borderWidth: 1,
    elevation: 3,
    flexDirection: 'row',
    gap: 25,
    minHeight: 68,
    paddingHorizontal: 16,
    shadowColor: AERO.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
  },
  opponentButtonPressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  opponentButtonDisabled: { opacity: 0.65 },
  opponentButtonAvatar: { height: 44, width: 64 },
  opponentButtonText: {
    color: AERO.ink,
    flex: 1,
    fontFamily: FONTS.bodyBold,
    fontSize: 16,
  },
  glossButton: {
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    marginTop: 4,
    minHeight: 48,
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: 20,
    paddingVertical: 10,
    width: '100%',
  },
  glossButtonText: {
    fontFamily: FONTS.body,
    fontSize: 16,
    textAlign: 'center',
  },
  glossButtonSmall: { minHeight: 40, paddingHorizontal: 16, paddingVertical: 8 },
  glossButtonShine: {
    height: '55%',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  messageBox: {
    backgroundColor: AERO.panelSoft,
    borderRadius: 14,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  message: {
    color: '#12403f',
    fontFamily: FONTS.body,
    fontSize: 14,
    textAlign: 'center',
  },
  result: { gap: 10, padding: 14, width: '100%' },
  resultTitle: {
    color: AERO.ink,
    fontFamily: FONTS.heading,
    fontSize: 20,
    textAlign: 'center',
  },
  seat: {
    backgroundColor: AERO.panelSoft,
    borderColor: AERO.rimSoft,
    borderRadius: 18,
    borderWidth: 1,
    gap: 8,
    padding: 10,
  },
  activeSeat: { borderColor: AERO.mint, borderWidth: 2 },
  identity: { alignItems: 'center', flexDirection: 'row', gap: 10, minHeight: 48 },
  avatar: { height: 48, width: 58 },
  identityCopy: { flex: 1, minWidth: 0 },
  handHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 26,
  },
  handTitle: { color: AERO.ink, fontFamily: FONTS.bodyBold, fontSize: 16 },
  seatStatus: { color: AERO.inkSoft, fontFamily: FONTS.body, fontSize: 13 },
  score: { color: AERO.inkSoft, fontFamily: FONTS.bodyBold, fontSize: 13 },
  cardRow: { alignItems: 'center', flexDirection: 'row', gap: 5, paddingVertical: 2 },
  card: { borderRadius: 5 },
  emptyHint: { color: AERO.inkSoft, fontFamily: FONTS.body, fontSize: 13 },
  actions: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginTop: 4 },
  actionButton: { flex: 1, maxWidth: 180, width: 'auto' },
});