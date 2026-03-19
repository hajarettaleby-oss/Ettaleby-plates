import React, { useRef, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Animated, Dimensions, Image
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../theme';

const { width } = Dimensions.get('window');

const CHEFS = [
  { name: 'Chef Youssef Alami', role: 'Executive Chef', specialty: 'Moroccan Fusion' },
  { name: 'Chef Leila Benali', role: 'Pastry Chef', specialty: 'French Patisserie' },
  { name: 'Chef Omar Fassi', role: 'Sous Chef', specialty: 'Mediterranean' },
];

const TESTIMONIALS = [
  { name: 'Sophia R.', text: 'An extraordinary dining experience. Every bite was poetry on a plate.', stars: 5 },
  { name: 'James M.', text: 'The flavors transport you. Ettaleby Plates is truly world-class.', stars: 5 },
  { name: 'Amira K.', text: 'Impeccable service, breathtaking ambience, and divine cuisine.', stars: 5 },
];

const FadeInView = ({ delay = 0, children, style }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 800, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 700, delay, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
};

const PressableButton = ({ onPress, children, style, variant = 'gold' }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () => Animated.spring(scale, { toValue: 0.95, useNativeDriver: true }).start();
  const onPressOut = () => Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();

  return (
    <TouchableOpacity onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut} activeOpacity={1}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </TouchableOpacity>
  );
};

export default function HomeScreen({ navigation }) {
  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* HERO */}
      <View style={styles.hero}>
        <LinearGradient
          colors={['#0a0a0a', 'transparent', '#0a0a0a']}
          locations={[0, 0.4, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.heroPattern} />
        <FadeInView style={styles.heroContent}>
          <Text style={styles.heroLabel}>EST. 2024 · MARRAKECH</Text>
          <Text style={styles.heroTitle}>Experience{'\n'}Culinary{'\n'}Excellence</Text>
          <View style={styles.heroDivider} />
          <Text style={styles.heroSubtitle}>
            Where Moroccan heritage meets{'\n'}contemporary gastronomy
          </Text>
          <View style={styles.heroButtons}>
            <PressableButton
              onPress={() => navigation.navigate('Menu')}
              style={styles.btnGold}
            >
              <Text style={styles.btnGoldText}>View Menu</Text>
            </PressableButton>
            <PressableButton
              onPress={() => {}}
              style={styles.btnOutline}
            >
              <Text style={styles.btnOutlineText}>Reserve Table</Text>
            </PressableButton>
          </View>
        </FadeInView>
      </View>

      {/* ABOUT */}
      <FadeInView delay={200} style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.goldLine} />
          <Text style={styles.sectionLabel}>OUR STORY</Text>
          <View style={styles.goldLine} />
        </View>
        <Text style={styles.sectionTitle}>About Ettaleby Plates</Text>
        <Text style={styles.sectionText}>
          Nestled in the heart of Marrakech, Ettaleby Plates is a celebration of Moroccan culinary heritage reimagined for the modern palate. Our name — meaning "the seeker" — reflects our relentless pursuit of flavor, beauty, and transcendence.
        </Text>
        <View style={styles.statsRow}>
          {[['12+', 'Years'], ['4', 'Awards'], ['98%', 'Satisfaction']].map(([num, label]) => (
            <View key={label} style={styles.statItem}>
              <Text style={styles.statNum}>{num}</Text>
              <Text style={styles.statLabel}>{label}</Text>
            </View>
          ))}
        </View>
      </FadeInView>

      {/* CHEFS */}
      <FadeInView delay={300} style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.goldLine} />
          <Text style={styles.sectionLabel}>MEET THE TEAM</Text>
          <View style={styles.goldLine} />
        </View>
        <Text style={styles.sectionTitle}>Our Master Chefs</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chefsScroll}>
          {CHEFS.map((chef, i) => (
            <View key={i} style={styles.chefCard}>
              <View style={styles.chefAvatar}>
                <Text style={styles.chefAvatarText}>{chef.name.charAt(6)}</Text>
              </View>
              <Text style={styles.chefName}>{chef.name}</Text>
              <Text style={styles.chefRole}>{chef.role}</Text>
              <View style={styles.chefBadge}>
                <Text style={styles.chefBadgeText}>{chef.specialty}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </FadeInView>

      {/* TESTIMONIALS */}
      <FadeInView delay={400} style={[styles.section, styles.sectionLast]}>
        <View style={styles.sectionHeader}>
          <View style={styles.goldLine} />
          <Text style={styles.sectionLabel}>GUEST VOICES</Text>
          <View style={styles.goldLine} />
        </View>
        <Text style={styles.sectionTitle}>What Our Guests Say</Text>
        {TESTIMONIALS.map((t, i) => (
          <View key={i} style={styles.testimonialCard}>
            <Text style={styles.testimonialStars}>{'★'.repeat(t.stars)}</Text>
            <Text style={styles.testimonialText}>"{t.text}"</Text>
            <Text style={styles.testimonialName}>— {t.name}</Text>
          </View>
        ))}
      </FadeInView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  // HERO
  hero: {
    height: 680,
    backgroundColor: '#0c0c0c',
    justifyContent: 'flex-end',
    paddingBottom: 60,
    overflow: 'hidden',
  },
  heroPattern: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.04,
    backgroundColor: '#C9A84C',
  },
  heroContent: { paddingHorizontal: 32 },
  heroLabel: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.gold,
    fontSize: 11,
    letterSpacing: 4,
    marginBottom: 20,
  },
  heroTitle: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: Colors.white,
    fontSize: 56,
    lineHeight: 62,
    marginBottom: 24,
  },
  heroDivider: {
    width: 60,
    height: 1,
    backgroundColor: Colors.gold,
    marginBottom: 20,
  },
  heroSubtitle: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteMuted,
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 40,
  },
  heroButtons: { flexDirection: 'row', gap: 14 },
  btnGold: {
    backgroundColor: Colors.gold,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 2,
  },
  btnGoldText: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.background,
    fontSize: 13,
    letterSpacing: 1,
  },
  btnOutline: {
    borderWidth: 1,
    borderColor: Colors.gold,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 2,
  },
  btnOutlineText: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.gold,
    fontSize: 13,
    letterSpacing: 1,
  },

  // SECTIONS
  section: {
    paddingHorizontal: 24,
    paddingTop: 60,
  },
  sectionLast: { paddingBottom: 80 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  goldLine: { flex: 1, height: 1, backgroundColor: Colors.borderGold },
  sectionLabel: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.gold,
    fontSize: 10,
    letterSpacing: 3,
  },
  sectionTitle: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: Colors.white,
    fontSize: 36,
    marginBottom: 16,
  },
  sectionText: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteMuted,
    fontSize: 14,
    lineHeight: 24,
    marginBottom: 32,
  },

  // STATS
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 24,
    gap: 32,
  },
  statItem: { alignItems: 'center' },
  statNum: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: Colors.gold,
    fontSize: 36,
  },
  statLabel: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteMuted,
    fontSize: 11,
    letterSpacing: 2,
  },

  // CHEFS
  chefsScroll: { marginTop: 8, marginHorizontal: -24, paddingHorizontal: 24 },
  chefCard: {
    width: 180,
    backgroundColor: Colors.backgroundCard,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 4,
    padding: 20,
    marginRight: 14,
    alignItems: 'center',
  },
  chefAvatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: Colors.gold + '22',
    borderWidth: 2,
    borderColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  chefAvatarText: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: Colors.gold,
    fontSize: 28,
  },
  chefName: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.white,
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 4,
  },
  chefRole: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteMuted,
    fontSize: 11,
    marginBottom: 10,
  },
  chefBadge: {
    backgroundColor: Colors.gold + '22',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.goldDark,
  },
  chefBadgeText: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.gold,
    fontSize: 10,
  },

  // TESTIMONIALS
  testimonialCard: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 3,
    borderLeftColor: Colors.gold,
    backgroundColor: Colors.backgroundCard,
    borderRadius: 4,
    padding: 24,
    marginBottom: 16,
  },
  testimonialStars: {
    color: Colors.gold,
    fontSize: 16,
    marginBottom: 12,
    letterSpacing: 2,
  },
  testimonialText: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: Colors.whiteSecondary,
    fontSize: 18,
    lineHeight: 28,
    fontStyle: 'italic',
    marginBottom: 12,
  },
  testimonialName: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.gold,
    fontSize: 12,
    letterSpacing: 1,
  },
});
