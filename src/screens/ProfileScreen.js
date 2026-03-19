import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, Animated, KeyboardAvoidingView,
  Platform, ScrollView
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { Colors } from '../theme';

const InputField = ({ label, value, onChangeText, placeholder, secureTextEntry }) => (
  <View style={styles.inputGroup}>
    <Text style={styles.inputLabel}>{label}</Text>
    <TextInput
      style={styles.input}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={Colors.whiteMuted}
      secureTextEntry={secureTextEntry}
      autoCapitalize="none"
    />
  </View>
);

function AuthForm({ onSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const opacity = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, []);

  const handleSubmit = async () => {
    if (!email || !password) {
      Alert.alert('Missing Fields', 'Please fill in all required fields.');
      return;
    }
    setLoading(true);
    try {
      if (isLogin) {
        await login({ email, password });
      } else {
        if (!name) { Alert.alert('Missing Fields', 'Please enter your name.'); setLoading(false); return; }
        await register({ name, email, password });
      }
    } catch (e) {
      Alert.alert('Error', e?.response?.data?.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Animated.View style={[styles.authContainer, { opacity }]}>
      <View style={styles.authHeader}>
        <Text style={styles.authHeaderLabel}>WELCOME TO</Text>
        <Text style={styles.authTitle}>Ettaleby Plates</Text>
        <View style={styles.authDivider} />
      </View>

      <View style={styles.authTabRow}>
        <TouchableOpacity
          style={[styles.authTab, isLogin && styles.authTabActive]}
          onPress={() => setIsLogin(true)}
        >
          <Text style={[styles.authTabText, isLogin && styles.authTabTextActive]}>Sign In</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.authTab, !isLogin && styles.authTabActive]}
          onPress={() => setIsLogin(false)}
        >
          <Text style={[styles.authTabText, !isLogin && styles.authTabTextActive]}>Register</Text>
        </TouchableOpacity>
      </View>

      {!isLogin && (
        <InputField label="Full Name" value={name} onChangeText={setName} placeholder="Your full name" />
      )}
      <InputField label="Email Address" value={email} onChangeText={setEmail} placeholder="your@email.com" />
      <InputField label="Password" value={password} onChangeText={setPassword} placeholder="••••••••" secureTextEntry />

      <TouchableOpacity
        style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
        onPress={handleSubmit}
        disabled={loading}
      >
        <Text style={styles.submitBtnText}>
          {loading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
        </Text>
      </TouchableOpacity>

      <Text style={styles.switchText}>
        {isLogin ? "Don't have an account? " : "Already have an account? "}
        <Text style={styles.switchLink} onPress={() => setIsLogin(!isLogin)}>
          {isLogin ? 'Register' : 'Sign In'}
        </Text>
      </Text>
    </Animated.View>
  );
}

function ProfileView() {
  const { user, logout } = useAuth();
  const scale = useRef(new Animated.Value(1)).current;

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout }
    ]);
  };

  const isVIP = user?.isVIP || user?.vip || (user?.totalOrders && user.totalOrders > 5);

  return (
    <ScrollView style={styles.profileScroll} showsVerticalScrollIndicator={false}>
      <View style={styles.profileHeader}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>
            {(user?.name || user?.email || 'U').charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text style={styles.profileName}>{user?.name || 'Valued Guest'}</Text>
        <Text style={styles.profileEmail}>{user?.email}</Text>
        {isVIP && (
          <View style={styles.vipBadge}>
            <Text style={styles.vipBadgeText}>✦ VIP MEMBER ✦</Text>
          </View>
        )}
      </View>

      <View style={styles.profileCard}>
        <View style={styles.profileRow}>
          <Text style={styles.profileRowLabel}>Member Since</Text>
          <Text style={styles.profileRowValue}>
            {user?.createdAt ? new Date(user.createdAt).getFullYear() : '2024'}
          </Text>
        </View>
        <View style={styles.dividerLine} />
        <View style={styles.profileRow}>
          <Text style={styles.profileRowLabel}>Status</Text>
          <Text style={[styles.profileRowValue, { color: Colors.gold }]}>
            {isVIP ? 'VIP Member' : 'Member'}
          </Text>
        </View>
        {user?.totalOrders !== undefined && (
          <>
            <View style={styles.dividerLine} />
            <View style={styles.profileRow}>
              <Text style={styles.profileRowLabel}>Total Orders</Text>
              <Text style={styles.profileRowValue}>{user.totalOrders}</Text>
            </View>
          </>
        )}
      </View>

      <View style={styles.profileActions}>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutBtnText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

export default function ProfileScreen() {
  const { user, loading } = useAuth();

  if (loading) {
    return <View style={styles.container} />;
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.header}>
        <Text style={styles.headerLabel}>ACCOUNT</Text>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>
      {user ? <ProfileView /> : <ScrollView><AuthForm /></ScrollView>}
    </KeyboardAvoidingView>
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

  // AUTH FORM
  authContainer: { padding: 24, paddingTop: 40 },
  authHeader: { alignItems: 'center', marginBottom: 36 },
  authHeaderLabel: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.gold,
    fontSize: 10,
    letterSpacing: 4,
    marginBottom: 8,
  },
  authTitle: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: Colors.white,
    fontSize: 36,
  },
  authDivider: {
    width: 50,
    height: 1,
    backgroundColor: Colors.gold,
    marginTop: 16,
  },
  authTabRow: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 4,
    marginBottom: 28,
    overflow: 'hidden',
  },
  authTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  authTabActive: { backgroundColor: Colors.gold },
  authTabText: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.whiteMuted,
    fontSize: 13,
    letterSpacing: 1,
  },
  authTabTextActive: { color: Colors.background },
  inputGroup: { marginBottom: 18 },
  inputLabel: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.whiteSecondary,
    fontSize: 11,
    letterSpacing: 2,
    marginBottom: 8,
  },
  input: {
    backgroundColor: Colors.backgroundCard,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 2,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: Colors.white,
    fontFamily: 'Montserrat_400Regular',
    fontSize: 14,
  },
  submitBtn: {
    backgroundColor: Colors.gold,
    paddingVertical: 16,
    borderRadius: 2,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: {
    fontFamily: 'Montserrat_700Bold',
    color: Colors.background,
    fontSize: 14,
    letterSpacing: 2,
  },
  switchText: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  switchLink: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.gold,
    textDecorationLine: 'underline',
  },

  // PROFILE VIEW
  profileScroll: { flex: 1 },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  avatarCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: Colors.gold + '22',
    borderWidth: 2,
    borderColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: Colors.gold,
    fontSize: 40,
  },
  profileName: {
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: Colors.white,
    fontSize: 28,
    marginBottom: 6,
  },
  profileEmail: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteMuted,
    fontSize: 13,
  },
  vipBadge: {
    marginTop: 14,
    backgroundColor: Colors.gold + '22',
    borderWidth: 1,
    borderColor: Colors.gold,
    paddingHorizontal: 20,
    paddingVertical: 7,
    borderRadius: 20,
  },
  vipBadgeText: {
    fontFamily: 'Montserrat_700Bold',
    color: Colors.gold,
    fontSize: 11,
    letterSpacing: 3,
  },
  profileCard: {
    marginHorizontal: 24,
    backgroundColor: Colors.backgroundCard,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 4,
    padding: 20,
  },
  profileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  profileRowLabel: {
    fontFamily: 'Montserrat_400Regular',
    color: Colors.whiteMuted,
    fontSize: 13,
  },
  profileRowValue: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.white,
    fontSize: 13,
  },
  dividerLine: {
    height: 1,
    backgroundColor: Colors.border,
  },
  profileActions: {
    padding: 24,
    paddingTop: 24,
    paddingBottom: 80,
  },
  logoutBtn: {
    borderWidth: 1,
    borderColor: Colors.error,
    paddingVertical: 14,
    borderRadius: 2,
    alignItems: 'center',
  },
  logoutBtnText: {
    fontFamily: 'Montserrat_600SemiBold',
    color: Colors.error,
    fontSize: 13,
    letterSpacing: 1,
  },
});
