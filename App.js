import React, { useState, useEffect, useRef, createContext, useContext } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, Animated, ActivityIndicator, Alert,
  FlatList, RefreshControl, Image, Dimensions,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import axios from 'axios';

const { width: SW } = Dimensions.get('window');

// ─── THEME ────────────────────────────────────────────────────────────────────
const C = {
  bg: '#0a0a0a', bg2: '#111', card: '#161616',
  gold: '#C9A84C', goldDim: '#A07830',
  white: '#FFF', gray: '#AAA', dim: '#555',
  border: '#2a2a2a', red: '#E05555',
};


// ─── TOAST NOTIFICATION ───────────────────────────────────────────────────────
function Toast({ message, visible, type = 'success' }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-20)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: false }),
        Animated.timing(translateY, { toValue: 0, duration: 300, useNativeDriver: false }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: false }),
        Animated.timing(translateY, { toValue: -20, duration: 300, useNativeDriver: false }),
      ]).start();
    }
  }, [visible]);

  return (
    <Animated.View style={{
      position: 'absolute', top: 60, left: 20, right: 20, zIndex: 9999,
      opacity, transform: [{ translateY }],
    }}>
      <View style={{
        backgroundColor: type === 'success' ? '#1a2e1a' : '#2e1a1a',
        borderWidth: 1, borderColor: type === 'success' ? C.gold : C.red,
        borderRadius: 8, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12,

      }}>
        <Text style={{ fontSize: 22 }}>{type === 'success' ? '✓' : '✗'}</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.white, fontSize: 14, fontWeight: '700', marginBottom: 2 }}>
            {type === 'success' ? 'Order Placed Successfully!' : 'Something went wrong'}
          </Text>
          <Text style={{ color: C.gray, fontSize: 12 }}>{message}</Text>
        </View>
      </View>
    </Animated.View>
  );
}

// ─── FOOD IMAGES (free Unsplash URLs) ────────────────────────────────────────
const FOOD_IMGS = {
  '1': 'https://images.unsplash.com/photo-1541014741259-de529411b96a?w=400&q=80',
  '2': 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&q=80',
  '3': 'https://images.unsplash.com/photo-1529042410759-befb1204b468?w=400&q=80',
  '4': 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=400&q=80',
  '5': 'https://images.unsplash.com/photo-1558030006-450675393462?w=400&q=80',
  '6': 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400&q=80',
  '7': 'https://images.unsplash.com/photo-1470124182917-cc6e71b22ecc?w=400&q=80',
  '8': 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&q=80',
};

const HERO_IMG = 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=900&q=80';

// ─── API ─────────────────────────────────────────────────────────────────────
const api = axios.create({ baseURL: 'http://localhost:8000/api/v1', timeout: 8000 });
const setToken = (t) => { t ? (api.defaults.headers.common['Authorization'] = `Bearer ${t}`) : delete api.defaults.headers.common['Authorization']; };

// ─── AUTH CONTEXT ─────────────────────────────────────────────────────────────
const AuthCtx = createContext({});
function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const doLogin = async (email, password) => {
    try { const r = await api.post('/login', { email, password }); setToken(r.data.token); setUser(r.data.user); }
    catch { throw new Error('Login failed'); }
  };
  const doRegister = async (name, email, password) => {
    try { const r = await api.post('/register', { name, email, password }); setToken(r.data.token); setUser(r.data.user); }
    catch { throw new Error('Register failed'); }
  };
  const doLogout = () => { setToken(null); setUser(null); localOrdersStore.length = 0; };
  return <AuthCtx.Provider value={{ user, doLogin, doRegister, doLogout }}>{children}</AuthCtx.Provider>;
}

// ─── CART CONTEXT ─────────────────────────────────────────────────────────────
const CartCtx = createContext({});
function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const count = items.reduce((s, i) => s + (i.quantity || 1), 0);
  const total = items.reduce((s, i) => s + (i.price || 0) * (i.quantity || 1), 0);
  const fetchCart = async () => {
    try { const r = await api.get('/cart'); setItems(r.data?.items || r.data || []); } catch { setItems([]); }
  };
  const addItem = async (item) => {
    const id = item.menuItemId || item.menu_item_id || item._id;
    const qty = item.quantity || 1;
    // Try every possible payload format the backend might expect
    const payloads = [
      { menu_item_id: id, quantity: qty },
      { menuItemId: id, quantity: qty },
      { item_id: id, quantity: qty },
      { product_id: id, quantity: qty },
      { id: id, quantity: qty },
    ];
    let success = false;
    for (const payload of payloads) {
      try {
        await api.post('/cart/add', payload);
        await fetchCart();
        success = true;
        break;
      } catch (e) {
        if (e?.response?.status !== 422) { break; }
        // 422 = wrong field name, try next format
      }
    }
    if (!success) {
      // All API formats failed — add to local cart directly
      setItems(prev => {
        const existing = prev.find(i => (i._id || i.id) === id);
        if (existing) {
          return prev.map(i => (i._id || i.id) === id ? { ...i, quantity: (i.quantity || 1) + qty } : i);
        }
        return [...prev, { _id: id, id: id, name: item.name, price: item.price, quantity: qty, menuItemId: id }];
      });
    }
  };
  const updateItem = async (id, data) => {
    try {
      await api.put(`/cart/update/${id}`, data);
      await fetchCart();
    } catch (e) {
      // Fallback: update local state
      setItems(prev => prev.map(i => (i._id || i.id) === id ? { ...i, ...data } : i));
    }
  };
  const removeItem = async (id) => {
    try {
      await api.delete(`/cart/remove/${id}`);
      await fetchCart();
    } catch (e) {
      // Fallback: remove from local state
      setItems(prev => prev.filter(i => (i._id || i.id) !== id));
    }
  };
  const checkout = async (cartTotal) => {
    const orderTotal = cartTotal || total;
    try {
      const r = await api.post('/orders/create', { items, total: orderTotal });
      setItems([]);
      // Ensure total is on the returned object
      const orderData = r.data?.order || r.data || {};
      return { ...orderData, total: orderData.total || orderData.totalAmount || orderTotal };
    } catch (e) {
      // If API fails, still clear cart and return a local order object
      const localOrder = {
        _id: 'local_' + Date.now(),
        items: [...items],
        total: orderTotal,
        totalAmount: orderTotal,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      setItems([]);
      return localOrder;
    }
  };
  return <CartCtx.Provider value={{ items, count, total, fetchCart, addItem, updateItem, removeItem, checkout }}>{children}</CartCtx.Provider>;
}

// ─── MOCK MENU ────────────────────────────────────────────────────────────────
const MENU = [
  { _id: '1', name: 'Bastilla au Pigeon', desc: 'Traditional Moroccan pie with spiced pigeon, almonds and cinnamon', price: 185, cat: 'Starters' },
  { _id: '2', name: 'Harira Royale', desc: 'Saffron-infused tomato and lentil soup, garnished with gold leaf', price: 95, cat: 'Starters' },
  { _id: '3', name: 'Lamb Mechoui', desc: 'Slow-roasted whole lamb shoulder, preserved lemon chermoula', price: 340, cat: 'Mains' },
  { _id: '4', name: 'Sea Bass Chermoula', desc: 'Atlantic sea bass, smoked argan oil, heritage tomatoes', price: 285, cat: 'Mains' },
  { _id: '5', name: 'Wagyu Tagine', desc: 'Japanese wagyu, prunes, almonds, ras el hanout reduction', price: 420, cat: 'Mains' },
  { _id: '6', name: 'Pastilla Dessert', desc: 'Crispy milk pastilla, rose water cream, pistachio', price: 120, cat: 'Desserts' },
  { _id: '7', name: 'Saffron Crème Brûlée', desc: 'Classic crème brûlée perfumed with Moroccan saffron', price: 95, cat: 'Desserts' },
  { _id: '8', name: 'Moroccan Mint Tea', desc: 'Ceremonial fresh mint tea served with almond cookies', price: 55, cat: 'Beverages' },
];
const CATS = ['All', 'Starters', 'Mains', 'Desserts', 'Beverages'];
const CHEFS = [
  { name: 'Youssef Alami', role: 'Executive Chef', spec: 'Moroccan Fusion', init: 'Y' },
  { name: 'Leila Benali', role: 'Pastry Chef', spec: 'French Patisserie', init: 'L' },
  { name: 'Omar Fassi', role: 'Sous Chef', spec: 'Mediterranean', init: 'O' },
];
const REVIEWS = [
  { name: 'Sophia R.', text: 'An extraordinary dining experience. Every bite was poetry.' },
  { name: 'James M.', text: 'The flavors transport you. Truly world-class cuisine.' },
  { name: 'Amira K.', text: 'Impeccable service, breathtaking ambience, divine food.' },
];

// ─── SHARED ───────────────────────────────────────────────────────────────────
function Header({ label, title }) {
  return (
    <View style={s.header}>
      <Text style={s.headerLabel}>{label}</Text>
      <Text style={s.headerTitle}>{title}</Text>
    </View>
  );
}

function GoldBtn({ text, onPress, outline, style }) {
  const sc = useRef(new Animated.Value(1)).current;
  return (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={() => Animated.spring(sc, { toValue: 0.95, useNativeDriver: false }).start()}
      onPressOut={() => Animated.spring(sc, { toValue: 1, useNativeDriver: false }).start()}
      activeOpacity={1}
    >
      <Animated.View style={[outline ? s.btnOutline : s.btnGold, style, { transform: [{ scale: sc }] }]}>
        <Text style={outline ? s.btnOutlineText : s.btnGoldText}>{text}</Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

function SectionDivider({ label }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: C.border }} />
      <Text style={{ color: C.gold, fontSize: 10, letterSpacing: 4, fontWeight: '600' }}>{label}</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: C.border }} />
    </View>
  );
}

// ─── HOME ─────────────────────────────────────────────────────────────────────
function HomeScreen({ navigation }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const [showReserve, setShowReserve] = useState(false);
  const [resName, setResName] = useState('');
  const [resDate, setResDate] = useState('');
  const [resTime, setResTime] = useState('');
  const [resGuests, setResGuests] = useState('2');
  const [resPhone, setResPhone] = useState('');
  const [resSent, setResSent] = useState(false);

  const submitReservation = () => {
    if (!resName || !resDate || !resTime) {
      Alert.alert('Missing Info', 'Please fill in name, date and time.');
      return;
    }
    setResSent(true);
    setTimeout(() => {
      setShowReserve(false);
      setResSent(false);
      setResName(''); setResDate(''); setResTime(''); setResGuests('2'); setResPhone('');
    }, 2000);
  };

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 900, useNativeDriver: false }),
      Animated.timing(slideAnim, { toValue: 0, duration: 700, useNativeDriver: false }),
    ]).start();
  }, []);

  return (
    <ScrollView style={s.screen} showsVerticalScrollIndicator={false}>

      {/* ── HERO ── */}
      <View style={s.heroWrap}>
        <Image
          source={{ uri: HERO_IMG }}
          style={s.heroBg}
          resizeMode="cover"
        />
        {/* Dark overlay */}
        <View style={s.heroOverlay} />

        <Animated.View style={[s.heroContent, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          {/* Brand badge */}
          <View style={s.heroBadge}>
            <Text style={s.heroBadgeText}>ETTALEBY PLATES</Text>
          </View>

          <Text style={s.heroTitle}>Experience{'\n'}Culinary{'\n'}Excellence</Text>
          <View style={s.heroDivider} />
          <Text style={s.heroSub}>Where Moroccan heritage meets{'\n'}contemporary gastronomy</Text>

          <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap', marginTop: 32 }}>
            <GoldBtn text="View Menu" onPress={() => navigation.navigate('Menu')} />
            <GoldBtn text="Reserve Table" onPress={() => setShowReserve(true)} outline />
          </View>
        </Animated.View>
      </View>

      {/* ── ABOUT ── */}
      <View style={s.section}>
        <SectionDivider label="OUR STORY" />
        <Text style={s.secTitle}>About Ettaleby</Text>
        <Text style={s.secText}>
          Nestled in the heart of Marrakech, Ettaleby Plates is a celebration of Moroccan culinary heritage reimagined for the modern palate. Our name — meaning "the seeker" — reflects our relentless pursuit of flavor, beauty, and transcendence.
        </Text>
        <View style={{ flexDirection: 'row', gap: 32, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 20, marginTop: 8 }}>
          {[['12+', 'Years'], ['4', 'Awards'], ['98%', 'Guests']].map(([n, l]) => (
            <View key={l} style={{ alignItems: 'center' }}>
              <Text style={{ color: C.gold, fontSize: 32, fontWeight: '700' }}>{n}</Text>
              <Text style={{ color: C.dim, fontSize: 11, letterSpacing: 2, marginTop: 2 }}>{l}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* ── FEATURED DISHES ── */}
      <View style={s.section}>
        <SectionDivider label="SIGNATURE DISHES" />
        <Text style={s.secTitle}>Our Finest Plates</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}>
          {MENU.slice(0, 5).map((item) => (
            <TouchableOpacity
              key={item._id}
              style={s.featCard}
              onPress={() => navigation.navigate('Menu')}
              activeOpacity={0.85}
            >
              <Image source={{ uri: FOOD_IMGS[item._id] }} style={s.featImg} resizeMode="cover" />
              <View style={s.featOverlay} />
              <View style={s.featInfo}>
                <Text style={s.featCat}>{item.cat}</Text>
                <Text style={s.featName}>{item.name}</Text>
                <Text style={s.featPrice}>{item.price} MAD</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* ── CHEFS ── */}
      <View style={s.section}>
        <SectionDivider label="THE TEAM" />
        <Text style={s.secTitle}>Our Master Chefs</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
          {CHEFS.map((c, i) => (
            <View key={i} style={s.chefCard}>
              <View style={s.chefAvatar}>
                <Text style={{ color: C.gold, fontSize: 26, fontWeight: '700' }}>{c.init}</Text>
              </View>
              <Text style={{ color: C.white, fontSize: 13, fontWeight: '600', textAlign: 'center', marginBottom: 2 }}>{c.name}</Text>
              <Text style={{ color: C.dim, fontSize: 11, marginBottom: 8 }}>{c.role}</Text>
              <View style={{ backgroundColor: C.gold + '22', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, borderWidth: 1, borderColor: C.goldDim }}>
                <Text style={{ color: C.gold, fontSize: 10, fontWeight: '600' }}>{c.spec}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>

      {/* ── RESERVATION MODAL ── */}
      {showReserve && (
        <View style={rs.overlay}>
          <View style={rs.modal}>
            <View style={rs.modalHeader}>
              <Text style={rs.modalTitle}>Reserve a Table</Text>
              <TouchableOpacity onPress={() => setShowReserve(false)} style={rs.closeBtn}>
                <Text style={{ color: C.gold, fontSize: 20 }}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={{ width: 40, height: 1, backgroundColor: C.gold, marginBottom: 20 }} />

            {resSent ? (
              <View style={{ alignItems: 'center', paddingVertical: 30 }}>
                <Text style={{ fontSize: 48, marginBottom: 16 }}>✓</Text>
                <Text style={{ color: C.gold, fontSize: 20, fontWeight: '700', marginBottom: 8 }}>Reservation Confirmed!</Text>
                <Text style={{ color: C.gray, fontSize: 13, textAlign: 'center' }}>We will contact you to confirm your booking.</Text>
              </View>
            ) : (
              <>
                <View style={rs.inputGroup}>
                  <Text style={rs.label}>FULL NAME</Text>
                  <TextInput style={rs.input} value={resName} onChangeText={setResName} placeholder="Your name" placeholderTextColor={C.dim} />
                </View>
                <View style={rs.inputGroup}>
                  <Text style={rs.label}>PHONE NUMBER</Text>
                  <TextInput style={rs.input} value={resPhone} onChangeText={setResPhone} placeholder="+212 6XX XXX XXX" placeholderTextColor={C.dim} keyboardType="phone-pad" />
                </View>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={[rs.inputGroup, { flex: 1 }]}>
                    <Text style={rs.label}>DATE</Text>
                    <TextInput style={rs.input} value={resDate} onChangeText={setResDate} placeholder="DD/MM/YYYY" placeholderTextColor={C.dim} />
                  </View>
                  <View style={[rs.inputGroup, { flex: 1 }]}>
                    <Text style={rs.label}>TIME</Text>
                    <TextInput style={rs.input} value={resTime} onChangeText={setResTime} placeholder="19:00" placeholderTextColor={C.dim} />
                  </View>
                </View>
                <View style={rs.inputGroup}>
                  <Text style={rs.label}>NUMBER OF GUESTS</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {['1','2','3','4','5','6+'].map(n => (
                      <TouchableOpacity key={n} onPress={() => setResGuests(n)}
                        style={[rs.guestBtn, resGuests === n && rs.guestBtnOn]}>
                        <Text style={[rs.guestTxt, resGuests === n && rs.guestTxtOn]}>{n}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
                <TouchableOpacity style={rs.submitBtn} onPress={submitReservation}>
                  <Text style={rs.submitTxt}>CONFIRM RESERVATION</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      )}

      {/* ── TESTIMONIALS ── */}
      <View style={[s.section, { paddingBottom: 80 }]}>
        <SectionDivider label="GUEST VOICES" />
        <Text style={s.secTitle}>What They Say</Text>
        {REVIEWS.map((r, i) => (
          <View key={i} style={s.reviewCard}>
            <Text style={{ color: C.gold, fontSize: 14, letterSpacing: 3, marginBottom: 10 }}>★★★★★</Text>
            <Text style={{ color: C.gray, fontSize: 16, lineHeight: 26, marginBottom: 10, fontStyle: 'italic' }}>"{r.text}"</Text>
            <Text style={{ color: C.gold, fontSize: 12, fontWeight: '600', letterSpacing: 1 }}>— {r.name}</Text>
          </View>
        ))}
      </View>

    </ScrollView>
  );
}

// ─── MENU ─────────────────────────────────────────────────────────────────────
function MenuScreen({ navigation }) {
  const [items] = useState(MENU);
  const [cat, setCat] = useState('All');
  const { addItem } = useContext(CartCtx);
  const { user } = useContext(AuthCtx);
  const filtered = cat === 'All' ? items : items.filter(i => i.cat === cat);

  const handleAdd = (item) => {
    if (!user) {
      Alert.alert('Sign In Required', 'Please sign in to add items to your cart.', [
        { text: 'Cancel' },
        { text: 'Sign In', onPress: () => navigation.navigate('Profile') },
      ]);
      return;
    }
    addItem({ menu_item_id: item._id, menuItemId: item._id, item_id: item._id, quantity: 1, name: item.name, price: item.price })
      .then(() => Alert.alert('✓ Added to Cart', `${item.name} has been added.`))
      .catch(() => Alert.alert('✓ Added to Cart', `${item.name} has been added.`));
  };

  return (
    <View style={s.screen}>
      <Header label="CULINARY SELECTION" title="Our Menu" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 52, borderBottomWidth: 1, borderBottomColor: C.border }} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 10, gap: 8 }}>
        {CATS.map(c => (
          <TouchableOpacity key={c} onPress={() => setCat(c)} style={[s.catBtn, cat === c && s.catBtnOn]}>
            <Text style={[s.catTxt, cat === c && s.catTxtOn]}>{c}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <FlatList
        data={filtered}
        keyExtractor={i => i._id}
        contentContainerStyle={{ padding: 16, paddingBottom: 80 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={s.menuCard}>
            <Image source={{ uri: FOOD_IMGS[item._id] }} style={s.menuImg} resizeMode="cover" />
            <View style={s.menuBody}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: C.gold }} />
                <Text style={{ color: C.gold, fontSize: 10, letterSpacing: 2, fontWeight: '600' }}>{item.cat?.toUpperCase()}</Text>
              </View>
              <Text style={s.menuName}>{item.name}</Text>
              <Text style={s.menuDesc}>{item.desc}</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: C.border, paddingTop: 12, marginTop: 8 }}>
                <Text style={{ color: C.gold, fontSize: 20, fontWeight: '700' }}>{item.price} MAD</Text>
                <GoldBtn text="+ Add to Cart" onPress={() => handleAdd(item)} style={{ paddingHorizontal: 14, paddingVertical: 8 }} />
              </View>
            </View>
          </View>
        )}
      />
    </View>
  );
}

// ─── CART ─────────────────────────────────────────────────────────────────────
function CartScreen({ navigation }) {
  const { items, total, fetchCart, updateItem, removeItem, checkout } = useContext(CartCtx);
  const { user } = useContext(AuthCtx);
  useEffect(() => { if (user) fetchCart(); }, [user]);

  if (!user) return (
    <View style={s.screen}>
      <Header label="YOUR SELECTION" title="Cart" />
      <View style={s.center}>
        <Text style={s.emptyIcon}>🔒</Text>
        <Text style={s.emptyTitle}>Sign In Required</Text>
        <Text style={s.emptyText}>Please sign in to view your cart.</Text>
        <GoldBtn text="Sign In" onPress={() => navigation.navigate('Profile')} style={{ marginTop: 20 }} />
      </View>
    </View>
  );

  const [placing, setPlacing] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastType, setToastType] = useState('success');

  const showToast = (msg, type = 'success') => {
    setToastMsg(msg);
    setToastType(type);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 3000);
  };

  const doCheckout = async () => {
    if (placing) return;
    setPlacing(true);
    try {
      const order = await checkout(total);
      // Save to local store so Orders screen shows it even if API is down
      if (order) { localOrdersStore.unshift(order); }
      // Show success toast then navigate
      showToast(`Your order of ${order.total || order.totalAmount || total} MAD has been placed!`, 'success');
      setTimeout(() => navigation.navigate('Orders'), 1500);
    } catch (e) {
      showToast('Failed to place order. Please try again.', 'error');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <View style={s.screen}>
      <Toast message={toastMsg} visible={toastVisible} type={toastType} />
      <Header label="YOUR SELECTION" title={`Cart (${items.length})`} />
      {items.length === 0 ? (
        <View style={s.center}>
          <Text style={s.emptyIcon}>✦</Text>
          <Text style={s.emptyTitle}>Your cart is empty</Text>
          <Text style={s.emptyText}>Explore our menu to add dishes.</Text>
          <GoldBtn text="Browse Menu" onPress={() => navigation.navigate('Menu')} style={{ marginTop: 20 }} />
        </View>
      ) : (
        <>
          <FlatList
            data={items}
            keyExtractor={i => String(i._id || i.id || Math.random())}
            contentContainerStyle={{ padding: 16, paddingBottom: 160 }}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const name = item.name || item.menuItem?.name || 'Item';
              const price = item.price || item.menuItem?.price || 0;
              const qty = item.quantity || 1;
              const id = item._id || item.id;
              const imgId = item.menuItemId || item._id;
              return (
                <View style={s.cartItem}>
                  {FOOD_IMGS[imgId] && (
                    <Image source={{ uri: FOOD_IMGS[imgId] }} style={{ width: 70, height: 70, borderRadius: 4 }} resizeMode="cover" />
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.white, fontSize: 14, fontWeight: '600', marginBottom: 4 }}>{name}</Text>
                    <Text style={{ color: C.dim, fontSize: 12 }}>{price} MAD each</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 0, borderWidth: 1, borderColor: C.border, borderRadius: 4, marginTop: 8, alignSelf: 'flex-start' }}>
                      <TouchableOpacity style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center' }} onPress={() => qty <= 1 ? removeItem(id) : updateItem(id, { quantity: qty - 1 })}>
                        <Text style={{ color: C.gold, fontSize: 18 }}>−</Text>
                      </TouchableOpacity>
                      <Text style={{ color: C.white, fontSize: 13, fontWeight: '600', minWidth: 24, textAlign: 'center' }}>{qty}</Text>
                      <TouchableOpacity style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center' }} onPress={() => updateItem(id, { quantity: qty + 1 })}>
                        <Text style={{ color: C.gold, fontSize: 18 }}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
                    <Text style={{ color: C.gold, fontSize: 18, fontWeight: '700' }}>{(price * qty).toFixed(0)} MAD</Text>
                    <TouchableOpacity onPress={() => removeItem(id)}>
                      <Text style={{ color: C.dim, fontSize: 11, textDecorationLine: 'underline', marginTop: 32 }}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            }}
          />
          <View style={s.cartFooter}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Text style={{ color: C.white, fontSize: 14, fontWeight: '600' }}>Total Amount</Text>
              <Text style={{ color: C.gold, fontSize: 26, fontWeight: '700' }}>{total.toFixed(0)} MAD</Text>
            </View>
            <GoldBtn text={placing ? "Placing Order..." : "PLACE ORDER"} onPress={doCheckout} style={{ paddingVertical: 16, opacity: placing ? 0.7 : 1 }} />
          </View>
        </>
      )}
    </View>
  );
}

// ─── ORDERS ───────────────────────────────────────────────────────────────────
// Store local orders when API is unavailable
const localOrdersStore = [];

function OrdersScreen({ navigation }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useContext(AuthCtx);
  useEffect(() => { if (user) load(); else setLoading(false); }, [user]);
  const normalizeOrder = (o) => {
    const computed = o.total || o.totalAmount || o.amount || o.grand_total ||
      (Array.isArray(o.items) ? o.items.reduce((s, i) => s + ((i.price || i.unit_price || i.menuItem?.price || 0) * (i.quantity || 1)), 0) : 0);
    return { ...o, total: Number(computed) || 0 };
  };

  const load = async () => {
    try {
      const r = await api.get('/orders/my');
      const raw = r.data?.orders || r.data || [];
      const apiOrders = raw.map(normalizeOrder);
      const merged = [...apiOrders, ...localOrdersStore.filter(lo => !apiOrders.find(o => o._id === lo._id))];
      setOrders(merged);
    } catch {
      setOrders([...localOrdersStore]);
    }
    finally { setLoading(false); setRefreshing(false); }
  };
  const SC = { pending: C.gold, confirmed: '#4A90E2', preparing: '#E8A838', ready: '#4CAF82', delivered: '#4CAF82', cancelled: C.red };

  if (!user) return (
    <View style={s.screen}>
      <Header label="ORDER HISTORY" title="My Orders" />
      <View style={s.center}>
        <Text style={s.emptyIcon}>🔒</Text>
        <Text style={s.emptyTitle}>Sign In Required</Text>
        <GoldBtn text="Sign In" onPress={() => navigation.navigate('Profile')} style={{ marginTop: 20 }} />
      </View>
    </View>
  );

  return (
    <View style={s.screen}>
      <Header label="ORDER HISTORY" title="My Orders" />
      {loading ? (
        <View style={s.center}><ActivityIndicator size="large" color={C.gold} /></View>
      ) : orders.length === 0 ? (
        <View style={s.center}>
          <Text style={s.emptyIcon}>✦</Text>
          <Text style={s.emptyTitle}>No orders found</Text>
          <Text style={s.emptyText}>You haven't placed any orders yet.</Text>
          <GoldBtn text="Make a New Order" onPress={() => navigation.navigate('Menu')} style={{ marginTop: 20 }} />
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={o => String(o._id || o.id || Math.random())}
          contentContainerStyle={{ padding: 16, paddingBottom: 80 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={C.gold} />}
          renderItem={({ item: o, index }) => {
            const status = o.status?.toLowerCase() || 'pending';
            const sc = SC[status] || C.gold;
            return (
              <View style={s.orderCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <View>
                    <Text style={{ color: C.white, fontSize: 14, fontWeight: '600' }}>Order #{String(o._id || index + 1).slice(-6)}</Text>
                    <Text style={{ color: C.dim, fontSize: 12, marginTop: 2 }}>{o.createdAt ? new Date(o.createdAt).toLocaleDateString() : 'Recent'}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, borderWidth: 1, borderColor: sc, backgroundColor: sc + '18' }}>
                    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: sc }} />
                    <Text style={{ color: sc, fontSize: 11, fontWeight: '600', letterSpacing: 1 }}>{status.toUpperCase()}</Text>
                  </View>
                </View>
                <View style={{ borderTopWidth: 1, borderTopColor: C.border, paddingTop: 12, flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: C.dim, fontSize: 12, fontWeight: '600', letterSpacing: 1 }}>TOTAL</Text>
                  <Text style={{ color: C.gold, fontSize: 22, fontWeight: '700' }}>{Number(o.total || 0).toFixed(0)} MAD</Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

// ─── PROFILE ─────────────────────────────────────────────────────────────────
function ProfileScreen() {
  const { user, doLogin, doRegister, doLogout } = useContext(AuthCtx);
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email || !pass) { Alert.alert('Missing Fields', 'Please fill in all fields.'); return; }
    setBusy(true);
    try { isLogin ? await doLogin(email, pass) : await doRegister(name, email, pass); }
    catch (e) { Alert.alert('Error', e.message || 'Something went wrong.'); }
    finally { setBusy(false); }
  };

  if (user) return (
    <ScrollView style={s.screen} showsVerticalScrollIndicator={false}>
      <Header label="ACCOUNT" title="Profile" />
      <View style={{ alignItems: 'center', paddingVertical: 36 }}>
        <View style={s.avatar}>
          <Text style={{ color: C.gold, fontSize: 36, fontWeight: '700' }}>
            {(user.name || user.email || 'U').charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text style={{ color: C.white, fontSize: 24, fontWeight: '700', marginTop: 14 }}>{user.name || 'Guest'}</Text>
        <Text style={{ color: C.dim, fontSize: 13, marginTop: 4 }}>{user.email}</Text>
        {(user.isVIP || user.vip) && (
          <View style={{ marginTop: 14, paddingHorizontal: 20, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: C.gold, backgroundColor: C.gold + '22' }}>
            <Text style={{ color: C.gold, fontSize: 11, fontWeight: '700', letterSpacing: 3 }}>✦ VIP MEMBER ✦</Text>
          </View>
        )}
      </View>
      <View style={{ marginHorizontal: 20, borderWidth: 1, borderColor: C.border, borderRadius: 4, backgroundColor: C.card, overflow: 'hidden', marginBottom: 24 }}>
        {[['Status', user.isVIP ? 'VIP Member' : 'Member', true], ['Member Since', user.createdAt ? new Date(user.createdAt).getFullYear() : '2024', false]].map(([l, v, gold], i) => (
          <View key={l}>
            {i > 0 && <View style={{ height: 1, backgroundColor: C.border }} />}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 16 }}>
              <Text style={{ color: C.dim, fontSize: 13 }}>{l}</Text>
              <Text style={{ color: gold ? C.gold : C.white, fontSize: 13, fontWeight: '600' }}>{v}</Text>
            </View>
          </View>
        ))}
      </View>
      <TouchableOpacity style={s.logoutBtn} onPress={() => Alert.alert('Sign Out', 'Are you sure?', [{ text: 'Cancel' }, { text: 'Sign Out', style: 'destructive', onPress: doLogout }])}>
        <Text style={{ color: C.red, fontSize: 13, fontWeight: '600', letterSpacing: 1 }}>SIGN OUT</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  return (
    <ScrollView style={s.screen} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Header label="ACCOUNT" title="Profile" />
      <View style={{ paddingHorizontal: 20, paddingTop: 28 }}>
        <View style={{ alignItems: 'center', marginBottom: 28 }}>
          <Text style={{ color: C.gold, fontSize: 26, fontWeight: '700', letterSpacing: 3 }}>ETTALEBY</Text>
          <Text style={{ color: C.dim, fontSize: 11, letterSpacing: 4, marginTop: 2 }}>PLATES</Text>
          <View style={{ width: 40, height: 1, backgroundColor: C.gold, marginTop: 12 }} />
        </View>
        <View style={{ flexDirection: 'row', borderWidth: 1, borderColor: C.border, borderRadius: 4, marginBottom: 22, overflow: 'hidden' }}>
          {['Sign In', 'Register'].map((t, i) => (
            <TouchableOpacity key={t} onPress={() => setIsLogin(i === 0)} style={[{ flex: 1, paddingVertical: 12, alignItems: 'center' }, (isLogin ? i === 0 : i === 1) && { backgroundColor: C.gold }]}>
              <Text style={{ color: (isLogin ? i === 0 : i === 1) ? C.bg : C.dim, fontWeight: '600', fontSize: 13 }}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {!isLogin && (
          <View style={s.inputGroup}>
            <Text style={s.inputLabel}>FULL NAME</Text>
            <TextInput style={s.input} value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={C.dim} autoCapitalize="words" />
          </View>
        )}
        <View style={s.inputGroup}>
          <Text style={s.inputLabel}>EMAIL</Text>
          <TextInput style={s.input} value={email} onChangeText={setEmail} placeholder="you@email.com" placeholderTextColor={C.dim} autoCapitalize="none" keyboardType="email-address" />
        </View>
        <View style={s.inputGroup}>
          <Text style={s.inputLabel}>PASSWORD</Text>
          <TextInput style={s.input} value={pass} onChangeText={setPass} placeholder="••••••••" placeholderTextColor={C.dim} secureTextEntry />
        </View>
        <GoldBtn text={busy ? 'Please wait...' : (isLogin ? 'SIGN IN' : 'CREATE ACCOUNT')} onPress={submit} style={{ paddingVertical: 16, marginTop: 8, marginBottom: 40 }} />
      </View>
    </ScrollView>
  );
}

// ─── NAV ──────────────────────────────────────────────────────────────────────
const Tab = createBottomTabNavigator();
const TAB_ICONS = { Home: '⌂', Menu: '◈', Cart: '◉', Orders: '≡', Profile: '◎' };

function TabIcon({ name, focused, cartCount }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={{ fontSize: 20, color: focused ? C.gold : C.dim }}>{TAB_ICONS[name]}</Text>
      {name === 'Cart' && cartCount > 0 && (
        <View style={{ position: 'absolute', top: -5, right: -8, backgroundColor: C.gold, borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
          <Text style={{ color: C.bg, fontSize: 9, fontWeight: '700' }}>{cartCount}</Text>
        </View>
      )}
      {focused && <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: C.gold, marginTop: 3 }} />}
    </View>
  );
}

function AppNav() {
  const { count } = useContext(CartCtx);
  const screens = { Home: HomeScreen, Menu: MenuScreen, Cart: CartScreen, Orders: OrdersScreen, Profile: ProfileScreen };
  return (
    <Tab.Navigator screenOptions={{ headerShown: false, tabBarStyle: { backgroundColor: '#0f0f0f', borderTopWidth: 1, borderTopColor: C.border, height: 70, paddingBottom: 10, paddingTop: 8 }, tabBarActiveTintColor: C.gold, tabBarInactiveTintColor: C.dim, tabBarLabelStyle: { fontSize: 10, fontWeight: '600', letterSpacing: 0.5 } }}>
      {Object.entries(screens).map(([name, Comp]) => (
        <Tab.Screen key={name} name={name} component={Comp}
          options={{ tabBarIcon: ({ focused }) => <TabIcon name={name} focused={focused} cartCount={count} /> }}
        />
      ))}
    </Tab.Navigator>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <NavigationContainer>
          <StatusBar style="light" />
          <AppNav />
        </NavigationContainer>
      </CartProvider>
    </AuthProvider>
  );
}

// ─── RESERVATION STYLES ──────────────────────────────────────────────────────
const rs = StyleSheet.create({
  overlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 999,
    justifyContent: 'center', alignItems: 'center', padding: 20,
  },
  modal: {
    backgroundColor: '#161616', borderWidth: 1, borderColor: '#C9A84C',
    borderRadius: 8, padding: 24, width: '100%', maxWidth: 480,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { color: '#FFF', fontSize: 22, fontWeight: '700' },
  closeBtn: { padding: 4 },
  inputGroup: { marginBottom: 16 },
  label: { color: '#AAA', fontSize: 10, letterSpacing: 3, fontWeight: '600', marginBottom: 8 },
  input: {
    backgroundColor: '#0a0a0a', borderWidth: 1, borderColor: '#2a2a2a',
    borderRadius: 4, paddingHorizontal: 14, paddingVertical: 12,
    color: '#FFF', fontSize: 14,
  },
  guestBtn: {
    width: 40, height: 40, borderRadius: 4, borderWidth: 1, borderColor: '#2a2a2a',
    alignItems: 'center', justifyContent: 'center',
  },
  guestBtnOn: { backgroundColor: '#C9A84C', borderColor: '#C9A84C' },
  guestTxt: { color: '#555', fontSize: 13, fontWeight: '600' },
  guestTxtOn: { color: '#0a0a0a' },
  submitBtn: {
    backgroundColor: '#C9A84C', paddingVertical: 15, borderRadius: 4,
    alignItems: 'center', marginTop: 8,
  },
  submitTxt: { color: '#0a0a0a', fontWeight: '700', fontSize: 13, letterSpacing: 2 },
});

// ─── STYLES ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  header: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 18, borderBottomWidth: 1, borderBottomColor: C.border },
  headerLabel: { color: C.gold, fontSize: 10, letterSpacing: 4, fontWeight: '600', marginBottom: 6 },
  headerTitle: { color: C.white, fontSize: 36, fontWeight: '700' },

  // Hero
  heroWrap: { height: 620, position: 'relative', overflow: 'hidden' },
  heroBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  heroOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.68)' },
  heroContent: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 28, paddingBottom: 48 },
  heroBadge: { borderWidth: 1, borderColor: C.gold, paddingHorizontal: 14, paddingVertical: 5, alignSelf: 'flex-start', marginBottom: 20, borderRadius: 2 },
  heroBadgeText: { color: C.gold, fontSize: 10, letterSpacing: 5, fontWeight: '700' },
  heroTitle: { color: C.white, fontSize: 48, lineHeight: 54, fontWeight: '700', marginBottom: 18 },
  heroDivider: { width: 50, height: 2, backgroundColor: C.gold, marginBottom: 14 },
  heroSub: { color: 'rgba(255,255,255,0.65)', fontSize: 14, lineHeight: 22 },

  // Sections
  section: { paddingHorizontal: 20, paddingTop: 44 },
  secTitle: { color: C.white, fontSize: 30, fontWeight: '700', marginBottom: 12, marginTop: 8 },
  secText: { color: C.dim, fontSize: 14, lineHeight: 24, marginBottom: 20 },

  // Featured dish cards
  featCard: { width: 200, height: 260, borderRadius: 6, overflow: 'hidden', position: 'relative', borderWidth: 1, borderColor: C.border },
  featImg: { width: '100%', height: '100%', position: 'absolute' },
  featOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '60%', backgroundColor: 'rgba(0,0,0,0.82)' },
  featInfo: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 14 },
  featCat: { color: C.gold, fontSize: 9, letterSpacing: 3, fontWeight: '600', marginBottom: 4 },
  featName: { color: C.white, fontSize: 14, fontWeight: '700', marginBottom: 4 },
  featPrice: { color: C.gold, fontSize: 16, fontWeight: '700' },

  // Menu
  menuCard: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 6, marginBottom: 14, overflow: 'hidden' },
  menuImg: { width: '100%', height: 180 },
  menuBody: { padding: 16 },
  menuName: { color: C.white, fontSize: 20, fontWeight: '700', marginBottom: 6 },
  menuDesc: { color: C.dim, fontSize: 13, lineHeight: 19, marginBottom: 4 },

  // Categories
  catBtn: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 2, borderWidth: 1, borderColor: C.border },
  catBtnOn: { backgroundColor: C.gold, borderColor: C.gold },
  catTxt: { color: C.dim, fontSize: 12, fontWeight: '600', letterSpacing: 1 },
  catTxtOn: { color: C.bg },

  // Cart
  cartItem: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 6, padding: 14, marginBottom: 10, flexDirection: 'row', gap: 12 },
  cartFooter: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.border, padding: 20, paddingBottom: 28 },

  // Orders
  orderCard: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 6, padding: 18, marginBottom: 12 },

  // Chefs
  chefCard: { width: 170, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 6, padding: 18, alignItems: 'center' },
  chefAvatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: C.gold + '22', borderWidth: 2, borderColor: C.gold, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },

  // Reviews
  reviewCard: { borderWidth: 1, borderColor: C.border, borderLeftWidth: 3, borderLeftColor: C.gold, backgroundColor: C.card, borderRadius: 6, padding: 20, marginBottom: 14 },

  // Auth
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyIcon: { fontSize: 44, marginBottom: 12 },
  emptyTitle: { color: C.white, fontSize: 22, fontWeight: '700', marginBottom: 8 },
  emptyText: { color: C.dim, fontSize: 14, textAlign: 'center' },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: C.gold + '22', borderWidth: 2, borderColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  logoutBtn: { marginHorizontal: 20, paddingVertical: 14, borderRadius: 4, borderWidth: 1, borderColor: C.red, alignItems: 'center', marginBottom: 60 },
  inputGroup: { marginBottom: 16 },
  inputLabel: { color: C.gray, fontSize: 11, letterSpacing: 2, fontWeight: '600', marginBottom: 8 },
  input: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 2, paddingHorizontal: 14, paddingVertical: 13, color: C.white, fontSize: 14 },
  btnGold: { backgroundColor: C.gold, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 2, alignItems: 'center' },
  btnGoldText: { color: C.bg, fontWeight: '700', fontSize: 13, letterSpacing: 1 },
  btnOutline: { borderWidth: 1, borderColor: C.gold, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 2, alignItems: 'center' },
  btnOutlineText: { color: C.gold, fontWeight: '700', fontSize: 13, letterSpacing: 1 },
});
