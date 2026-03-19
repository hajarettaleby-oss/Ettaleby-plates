import React, { useEffect, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Animated, ActivityIndicator, Alert
} from 'react-native';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Colors } from '../theme';

const CartItem = ({ item, onUpdate, onRemove }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const name = item.name || item.menuItem?.name || 'Item';
  const price = item.price || item.menuItem?.price || 0;
  const qty = item.quantity || 1;
  const itemId = item._id || item.id;

  return (
    <View style={styles.cartItem}>
      <View style={styles.cartItemLeft}>
        <View style={styles.itemDot} />
        <View style={{ flex: 1 }}>
          <Text style={styles.itemName}>{name}</Text>
          <Text style={styles.itemPrice}>{price} MAD each</Text>
        </View>
      </View>
      <View style={styles.cartItemRight}>
        <View style={styles.qtyRow}>
          <TouchableOpacity
            style={styles.qtyBtn}
            onPress={() => qty <= 1 ? onRemove(itemId) : onUpdate(itemId, { quantity: qty - 1 })}
          >
            <Text style={styles.qtyBtnText}>−</Text>
          </TouchableOpacity>
          <Text style={styles.qtyText}>{qty}</Text>
          <TouchableOpacity
            style={styles.qtyBtn}
            onPress={() => onUpdate(itemId, { quantity: qty + 1 })}
          >
            <Text style={styles.qtyBtnText}>+</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.itemSubtotal}>{(price * qty).toFixed(0)} MAD</Text>
        <TouchableOpacity style={styles.removeBtn} onPress={() => onRemove(itemId)}>
          <Text style={styles.removeBtnText}>Remove</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default function CartScreen({ navigation }) {
  const { cartItems, cartLoading, total, fetchCart, updateItem, removeItem, checkout } = useCart();
  const { user } = useAuth();

  useEffect(() => {
    if (user) fetchCart();
  }, [user]);

  const handleCheckout = async () => {
    if (cartItems.length === 0) return;
    Alert.alert(
      'Confirm Order',
      `Total: ${total.toFixed(0)} MAD\n\nProceed with your order?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Place Order', onPress: async () => {
            try {
              await checkout();
              Alert.alert('Order Placed!', 'Your order has been received.', [
                { text: 'View Orders', onPress: () => navigation.navigate('Orders') }
              ]);
            } catch (e) {
              Alert.alert('Error', 'Failed to place order. Please try again.');
            }
          }
        }
      ]
    );
  };

  if (!user) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>🔒</Text>
        <Text style={styles.emptyTitle}>Sign In Required</Text>
        <Text style={styles.emptyText}>Please sign in to view your cart.</Text>
        <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('Profile')}>
          <Text style={styles.actionBtnText}>Sign In</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (cartLoading) {
    return (
      <View style={styles.emptyContainer}>
        <ActivityIndicator size="large" color={Colors.gold} />
        <Text style={[styles.emptyText, { marginTop: 16 }]}>Loading your cart...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerLabel}>YOUR SELECTION</Text>
        <Text style={styles.headerTitle}>Cart</Text>
        {cartItems.length > 0 && (
          <Text style={styles.headerCount}>{cartItems.length} item{cartItems.length !== 1 ? 's' : ''}</Text>
        )}
      </View>

      {cartItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>✦</Text>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptyText}>Explore our menu to add exquisite dishes.</Text>
          <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('Menu')}>
            <Text style={styles.actionBtnText}>Browse Menu</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            data={cartItems}
            keyExtractor={(item) => (item._id || item.id || Math.random()).toString()}
            renderItem={({ item }) => (
              <CartItem item={item} onUpdate={updateItem} onRemove={removeItem} />
            )}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />

          <View style={styles.footer}>
            <View style={styles.totalRow}>
              <View>
                <Text style={styles.totalLabel}>Total Amount</Text>
                <Text style={styles.totalSubLabel}>Including all items</Text>
              </View>
              <Text style={styles.totalAmount}>{total.toFixed(0)} MAD</Text>
            </View>
            <TouchableOpacity style={styles.checkoutBtn} onPress={handleCheckout}>
              <Text style={styles.checkoutBtnText}>Place Order</Text>
            </TouchableOpacity>
          </View>
        </>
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
  headerCount: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteMuted,
    fontSize: 13,
    marginTop: 4,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    gap: 12,
  },
  emptyIcon: { fontSize: 48, marginBottom: 8 },
  emptyTitle: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: Colors.white,
    fontSize: 28,
  },
  emptyText: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteMuted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
  actionBtn: {
    marginTop: 16,
    backgroundColor: Colors.gold,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 2,
  },
  actionBtnText: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.background,
    fontSize: 13,
    letterSpacing: 1,
  },
  listContent: { padding: 16, paddingBottom: 160 },
  cartItem: {
    backgroundColor: Colors.backgroundCard,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 4,
    padding: 16,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  cartItemLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, flex: 1 },
  itemDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.gold,
    marginTop: 6,
  },
  itemName: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.white,
    fontSize: 14,
    marginBottom: 4,
  },
  itemPrice: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteMuted,
    fontSize: 12,
  },
  cartItemRight: { alignItems: 'flex-end', gap: 8 },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 2,
  },
  qtyBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.gold,
    fontSize: 18,
    lineHeight: 20,
  },
  qtyText: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.white,
    fontSize: 14,
    minWidth: 24,
    textAlign: 'center',
  },
  itemSubtotal: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: Colors.gold,
    fontSize: 18,
  },
  removeBtn: { paddingVertical: 2 },
  removeBtnText: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteMuted,
    fontSize: 11,
    textDecorationLine: 'underline',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.backgroundCard,
    borderTopWidth: 1,
    borderTopColor: Colors.borderGold,
    padding: 20,
    paddingBottom: 32,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  totalLabel: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.white,
    fontSize: 14,
  },
  totalSubLabel: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteMuted,
    fontSize: 11,
    marginTop: 2,
  },
  totalAmount: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: Colors.gold,
    fontSize: 28,
  },
  checkoutBtn: {
    backgroundColor: Colors.gold,
    paddingVertical: 16,
    borderRadius: 2,
    alignItems: 'center',
  },
  checkoutBtnText: {
    fontFamily: 'Montserrat_700Bold',
    color: Colors.background,
    fontSize: 14,
    letterSpacing: 2,
  },
});
