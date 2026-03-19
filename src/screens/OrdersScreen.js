import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl
} from 'react-native';
import { getMyOrders } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Colors } from '../theme';

const STATUS_COLORS = {
  pending: Colors.gold,
  confirmed: '#4A90E2',
  preparing: '#E8A838',
  ready: Colors.success,
  delivered: '#4CAF82',
  cancelled: Colors.error,
};

const STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  ready: 'Ready',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const OrderCard = ({ order, index }) => {
  const status = order.status?.toLowerCase() || 'pending';
  const statusColor = STATUS_COLORS[status] || Colors.gold;
  const date = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
    : 'Recent';

  return (
    <View style={styles.orderCard}>
      <View style={styles.orderHeader}>
        <View>
          <Text style={styles.orderId}>Order #{order._id?.toString().slice(-6) || index + 1}</Text>
          <Text style={styles.orderDate}>{date}</Text>
        </View>
        <View style={[styles.statusBadge, { borderColor: statusColor, backgroundColor: statusColor + '18' }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]}>
            {STATUS_LABELS[status] || status}
          </Text>
        </View>
      </View>

      {order.items && order.items.length > 0 && (
        <View style={styles.orderItems}>
          {order.items.slice(0, 3).map((item, i) => (
            <Text key={i} style={styles.orderItem}>
              · {item.quantity || 1}x {item.name || item.menuItem?.name || 'Item'}
            </Text>
          ))}
          {order.items.length > 3 && (
            <Text style={styles.orderItemMore}>+{order.items.length - 3} more items</Text>
          )}
        </View>
      )}

      <View style={styles.orderFooter}>
        <Text style={styles.orderTotalLabel}>Total</Text>
        <Text style={styles.orderTotal}>{order.total || order.totalAmount || 0} MAD</Text>
      </View>
    </View>
  );
};

export default function OrdersScreen({ navigation }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (user) fetchOrders();
    else setLoading(false);
  }, [user]);

  const fetchOrders = async () => {
    try {
      const res = await getMyOrders();
      setOrders(res.data?.orders || res.data || []);
    } catch (e) {
      setOrders([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  if (!user) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>🔒</Text>
        <Text style={styles.emptyTitle}>Sign In Required</Text>
        <Text style={styles.emptyText}>Please sign in to view your orders.</Text>
        <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('Profile')}>
          <Text style={styles.actionBtnText}>Sign In</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.emptyContainer}>
        <ActivityIndicator size="large" color={Colors.gold} />
        <Text style={[styles.emptyText, { marginTop: 16 }]}>Loading your orders...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerLabel}>ORDER HISTORY</Text>
        <Text style={styles.headerTitle}>My Orders</Text>
      </View>

      {orders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>✦</Text>
          <Text style={styles.emptyTitle}>No orders found</Text>
          <Text style={styles.emptyText}>You haven't placed any orders yet.</Text>
          <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('Menu')}>
            <Text style={styles.actionBtnText}>Make a New Order</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => (o._id || o.id || Math.random()).toString()}
          renderItem={({ item, index }) => <OrderCard order={item} index={index} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.gold} />
          }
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
  listContent: { padding: 16, paddingBottom: 80 },
  orderCard: {
    backgroundColor: Colors.backgroundCard,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 4,
    padding: 18,
    marginBottom: 12,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  orderId: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.white,
    fontSize: 14,
    marginBottom: 4,
  },
  orderDate: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteMuted,
    fontSize: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 11,
    letterSpacing: 1,
  },
  orderItems: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
    marginBottom: 12,
    gap: 4,
  },
  orderItem: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteSecondary,
    fontSize: 13,
  },
  orderItemMore: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteMuted,
    fontSize: 12,
    marginTop: 4,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
  },
  orderTotalLabel: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.whiteMuted,
    fontSize: 12,
    letterSpacing: 1,
  },
  orderTotal: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: Colors.gold,
    fontSize: 22,
  },
});
