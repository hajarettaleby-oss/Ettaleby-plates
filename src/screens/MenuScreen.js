import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Animated, ActivityIndicator, Alert
} from 'react-native';
import { getMenuItems } from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Colors } from '../theme';

const CATEGORIES = ['All', 'Starters', 'Mains', 'Desserts', 'Beverages'];

const MOCK_ITEMS = [
  { _id: '1', name: 'Bastilla au Pigeon', description: 'Traditional Moroccan pie with spiced pigeon, almonds and cinnamon', price: 185, category: 'Starters' },
  { _id: '2', name: 'Harira Royale', description: 'Saffron-infused tomato and lentil soup, garnished with gold leaf', price: 95, category: 'Starters' },
  { _id: '3', name: 'Lamb Mechoui', description: 'Slow-roasted whole lamb shoulder, preserved lemon chermoula', price: 340, category: 'Mains' },
  { _id: '4', name: 'Sea Bass Chermoula', description: 'Atlantic sea bass, smoked argan oil, heritage tomatoes', price: 285, category: 'Mains' },
  { _id: '5', name: 'Wagyu Tagine', description: 'Japanese wagyu, prunes, almonds, ras el hanout reduction', price: 420, category: 'Mains' },
  { _id: '6', name: 'Pastilla Dessert', description: 'Crispy milk pastilla, rose water cream, pistachio', price: 120, category: 'Desserts' },
  { _id: '7', name: 'Saffron Crème Brûlée', description: 'Classic crème brûlée perfumed with Moroccan saffron', price: 95, category: 'Desserts' },
  { _id: '8', name: 'Moroccan Mint Tea', description: 'Ceremonial fresh mint tea served with almond cookies', price: 55, category: 'Beverages' },
];

const MenuCard = ({ item, onAddToCart, index }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 500, delay: index * 80, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 400, delay: index * 80, useNativeDriver: true }),
    ]).start();
  }, []);

  const onPressIn = () => Animated.spring(scale, { toValue: 0.97, useNativeDriver: true }).start();
  const onPressOut = () => Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();

  return (
    <Animated.View style={[styles.card, { opacity, transform: [{ translateY }, { scale }] }]}>
      <TouchableOpacity onPressIn={onPressIn} onPressOut={onPressOut} activeOpacity={1}>
        <View style={styles.cardHeader}>
          <View style={styles.cardDot} />
          <Text style={styles.cardCategory}>{item.category}</Text>
        </View>
        <Text style={styles.cardName}>{item.name}</Text>
        <Text style={styles.cardDesc}>{item.description}</Text>
        <View style={styles.cardFooter}>
          <Text style={styles.cardPrice}>{item.price} MAD</Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => onAddToCart(item)}>
            <Text style={styles.addBtnText}>+ Add to Cart</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

export default function MenuScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const { addItem } = useCart();
  const { user } = useAuth();

  useEffect(() => {
    fetchMenu();
  }, []);

  const fetchMenu = async () => {
    try {
      const res = await getMenuItems();
      setItems(res.data?.items || res.data || []);
    } catch (e) {
      // Use mock data when backend is not available
      setItems(MOCK_ITEMS);
    } finally {
      setLoading(false);
    }
  };

  const filtered = activeCategory === 'All'
    ? items
    : items.filter(i => i.category === activeCategory);

  const handleAddToCart = async (item) => {
    if (!user) {
      Alert.alert('Sign In Required', 'Please sign in to add items to your cart.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => navigation.navigate('Profile') }
      ]);
      return;
    }
    try {
      await addItem({ menuItemId: item._id, quantity: 1 });
      Alert.alert('Added!', `${item.name} added to cart.`);
    } catch (e) {
      Alert.alert('Error', 'Failed to add item to cart.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerLabel}>CULINARY SELECTION</Text>
        <Text style={styles.headerTitle}>Our Menu</Text>
      </View>

      {/* Categories */}
      <FlatList
        horizontal
        data={CATEGORIES}
        keyExtractor={(c) => c}
        showsHorizontalScrollIndicator={false}
        style={styles.categoryList}
        contentContainerStyle={styles.categoryContent}
        renderItem={({ item: cat }) => (
          <TouchableOpacity
            style={[styles.catBtn, activeCategory === cat && styles.catBtnActive]}
            onPress={() => setActiveCategory(cat)}
          >
            <Text style={[styles.catText, activeCategory === cat && styles.catTextActive]}>
              {cat}
            </Text>
          </TouchableOpacity>
        )}
      />

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.gold} />
          <Text style={styles.loadingText}>Loading our selection...</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id?.toString() || Math.random().toString()}
          renderItem={({ item, index }) => (
            <MenuCard item={item} onAddToCart={handleAddToCart} index={index} />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerLabel: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.gold,
    fontSize: 10,
    letterSpacing: 4,
    marginBottom: 6,
  },
  headerTitle: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: Colors.white,
    fontSize: 42,
  },
  categoryList: { maxHeight: 56, borderBottomWidth: 1, borderBottomColor: Colors.border },
  categoryContent: { paddingHorizontal: 20, paddingVertical: 12, gap: 8 },
  catBtn: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: 8,
  },
  catBtnActive: {
    backgroundColor: Colors.gold,
    borderColor: Colors.gold,
  },
  catText: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.whiteMuted,
    fontSize: 12,
    letterSpacing: 1,
  },
  catTextActive: { color: Colors.background },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  loadingText: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteMuted,
    fontSize: 14,
  },
  listContent: { padding: 16, paddingBottom: 80 },
  card: {
    backgroundColor: Colors.backgroundCard,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 4,
    padding: 20,
    marginBottom: 12,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  cardDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.gold },
  cardCategory: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.gold,
    fontSize: 10,
    letterSpacing: 2,
  },
  cardName: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: Colors.white,
    fontSize: 22,
    marginBottom: 8,
  },
  cardDesc: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteMuted,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 14,
  },
  cardPrice: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: Colors.gold,
    fontSize: 22,
  },
  addBtn: {
    backgroundColor: Colors.gold,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 2,
  },
  addBtnText: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.background,
    fontSize: 12,
    letterSpacing: 0.5,
  },
});
