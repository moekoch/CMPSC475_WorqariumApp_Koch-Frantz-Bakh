import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/AppText';
import BlackjackImage from '../../assets/images/games/Blackjack.png';
import GoFishImage from '../../assets/images/games/GoFish.png';
import SpadesImage from '../../assets/images/games/Spades.png';
import WqScreen from '../components/wq/WqScreen';
import { WQ, WQ_FONT, WQ_SHADOW } from '../constants/wq';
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
        <View style={styles.heading}>
          <Text style={styles.eyebrow}>THE REEF ARCADE</Text>
          <Text accessibilityRole="header" style={styles.title}>Pick your game</Text>
          <Text style={styles.description}>Three ways to make a splash. Choose a table and dive in.</Text>
          <Text style={styles.description}>
            Every round earns coins: {GAME_REWARDS.win} for a win, {GAME_REWARDS.draw} for a tie, {GAME_REWARDS.loss} just for playing.
          </Text>
        </View>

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
                  <Text style={styles.playText}>Play now ›</Text>
                </Pressable>
                {game.friend && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Challenge a friend to ${game.title}`}
                    onPress={() => navigation.navigate(game.friend)}
                    style={({ pressed }) => [styles.challenge, pressed && styles.pressed]}
                  >
                    <Text style={styles.challengeText}>Challenge ›</Text>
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
  content: { gap: 12, padding: 14, paddingBottom: 110 },
  heading: { gap: 2 },
  eyebrow: { color: WQ.text, fontFamily: WQ_FONT.extra, fontSize: 11, letterSpacing: 1.4 },
  title: { color: WQ.ink, fontFamily: WQ_FONT.extra, fontSize: 28 },
  description: { color: WQ.text, fontFamily: WQ_FONT.regular, fontSize: 14 },
  card: {
    alignItems: 'center',
    backgroundColor: WQ.surface,
    borderColor: WQ.line,
    borderRadius: WQ.radius,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    padding: 14,
    ...WQ_SHADOW,
  },
  copy: { flex: 1, gap: 2, minWidth: 0 },
  tag: { color: WQ.text, fontFamily: WQ_FONT.extra, fontSize: 10, letterSpacing: 1.2 },
  gameTitle: { color: WQ.ink, fontFamily: WQ_FONT.extra, fontSize: 22 },
  subtitle: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 13 },
  detail: { color: WQ.text, fontFamily: WQ_FONT.regular, fontSize: 12 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  play: { alignItems: 'center', backgroundColor: WQ.ink, borderRadius: WQ.radiusPill, justifyContent: 'center', minHeight: 44, paddingHorizontal: 16 },
  playText: { color: WQ.lime, fontFamily: WQ_FONT.bold, fontSize: 14 },
  challenge: { alignItems: 'center', borderColor: WQ.ink, borderRadius: WQ.radiusPill, borderWidth: 1.5, justifyContent: 'center', minHeight: 44, paddingHorizontal: 14 },
  challengeText: { color: WQ.ink, fontFamily: WQ_FONT.bold, fontSize: 13 },
  image: { height: 96, width: 96 },
  pressed: { opacity: 0.85 },
});
