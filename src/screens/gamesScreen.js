import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/AppText';
import BlackjackImage from '../../assets/images/games/Blackjack.png';
import GoFishImage from '../../assets/images/games/GoFish.png';
import SpadesImage from '../../assets/images/games/Spades.png';
import RoomHeading from '../components/wq/RoomHeading';
import WqScreen from '../components/wq/WqScreen';
import { WQ, WQ_FONT, WQ_SHADOW, WQ_UI } from '../constants/wq';
import WaterBackground, { GAMES_ROOM } from '../components/aquarium/WaterBackground';
import { GAME_REWARDS } from '../lib/rewards';

const GAMES = [
  { title: 'Go Fish', subtitle: 'Make a match, build a book.', detail: 'A quick, cheerful game of memory and timing.', image: GoFishImage, route: 'goFish', friend: 'goFishFriend', tag: 'QUICK PLAY' },
  { title: 'Blackjack', subtitle: 'Get close to 21.', detail: 'Read the table and know when to hold.', image: BlackjackImage, route: 'blackjack', friend: 'blackjackFriend', tag: 'QUICK PLAY' },
  { title: 'Spades', subtitle: 'Bid smart. Win the trick.', detail: 'A four-player classic, with your team against theirs.', image: SpadesImage, route: 'spades', friend: 'spadesFriend', tag: 'TEAM PLAY' },
];

export default function GamesScreen({ navigation }) {
  return (
    <WqScreen crumb="Games" active="Games" navigation={navigation}>
      {/* the games room, standing behind the list */}
      <WaterBackground imageSource={GAMES_ROOM} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* dark banner, so the heading never sits straight on the room picture */}
        <RoomHeading
          tone="ink"
          eyebrow="THE REEF ARCADE"
          title="Pick your game"
          subtitle="Three ways to make a splash. Choose a table and dive in."
        >
          <View style={styles.rewards} accessible accessibilityLabel={`Every round earns coins: ${GAME_REWARDS.win} for a win, ${GAME_REWARDS.draw} for a tie, ${GAME_REWARDS.loss} for playing.`}>
            {[['Win', GAME_REWARDS.win], ['Tie', GAME_REWARDS.draw], ['Play', GAME_REWARDS.loss]].map(([label, coins]) => (
              <View key={label} style={styles.reward}>
                <Text style={styles.rewardCoins}>+{coins}</Text>
                <Text style={styles.rewardLabel}>{label}</Text>
              </View>
            ))}
          </View>
        </RoomHeading>

        {GAMES.map((game) => (
          <View key={game.route} style={styles.card}>
            <View style={styles.copy}>
              <Text style={styles.tag}>{game.tag}</Text>
              <Text style={styles.gameTitle}>{game.title}</Text>
              <Text style={styles.subtitle}>{game.subtitle}</Text>
              <Text style={styles.detail}>{game.detail}</Text>
              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Play ${game.title}`}
                  onPress={() => navigation.navigate(game.route)}
                  style={({ pressed }) => [styles.play, pressed && styles.pressed]}
                >
                  <Text style={styles.playText}>Play now</Text>
                </Pressable>
                {game.friend && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Challenge a friend to ${game.title}`}
                    onPress={() => navigation.navigate(game.friend)}
                    style={({ pressed }) => [styles.challenge, pressed && styles.pressed]}
                  >
                    <Text style={styles.challengeText}>Challenge</Text>
                  </Pressable>
                )}
              </View>
            </View>
            <Image
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              source={game.image}
              resizeMode="contain"
              style={styles.image}
            />
          </View>
        ))}
      </ScrollView>
    </WqScreen>
  );
}

const styles = StyleSheet.create({
  content: { ...WQ_UI.page },
  // coin rewards, inside the dark banner
  rewards: { flexDirection: 'row', gap: 8, marginTop: 8 },
  reward: { alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.12)', borderColor: 'rgba(255,255,255,0.28)', borderRadius: 12, borderWidth: 1, flex: 1, paddingVertical: 6 },
  rewardCoins: { color: WQ.lime, fontFamily: WQ_FONT.extra, fontSize: 16 },
  rewardLabel: { color: WQ.onInk, fontFamily: WQ_FONT.medium, fontSize: 12 },
  // solid cards: the room picture never shows through behind text
  card: {
    alignItems: 'center',
    backgroundColor: WQ.surfaceStrong,
    borderColor: WQ.line,
    borderRadius: WQ.radiusLg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    padding: 14,
    ...WQ_SHADOW,
  },
  copy: { flex: 1, gap: 2, minWidth: 0 },
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: WQ.mint,
    borderColor: WQ.line,
    borderRadius: WQ.radiusPill,
    borderWidth: 1,
    color: WQ.ink,
    fontFamily: WQ_FONT.extra,
    fontSize: 10,
    letterSpacing: 1,
    marginBottom: 2,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  gameTitle: { color: WQ.heading, fontFamily: WQ_FONT.extra, fontSize: 22 },
  subtitle: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 14 },
  detail: { color: WQ.text, fontFamily: WQ_FONT.regular, fontSize: 13, lineHeight: 18 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  play: { alignItems: 'center', backgroundColor: WQ.ink, borderRadius: WQ.radiusPill, justifyContent: 'center', minHeight: 44, paddingHorizontal: 16 },
  playText: { color: WQ.lime, fontFamily: WQ_FONT.bold, fontSize: 14 },
  challenge: { alignItems: 'center', backgroundColor: WQ.mint, borderColor: WQ.lineStrong, borderRadius: WQ.radiusPill, borderWidth: 1.5, justifyContent: 'center', minHeight: 44, paddingHorizontal: 14 },
  challengeText: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 13 },
  image: { height: 88, width: 88 },
  pressed: { opacity: 0.85 },
});
