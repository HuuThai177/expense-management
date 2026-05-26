import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, ScrollView, Dimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import HomeScreen from '../screens/HomeScreen';
import DashboardScreen from '../screens/DashboardScreen';
import LoginScreen from '../screens/LoginScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import { getStoredAuth, logout, type AuthUser } from '../services/auth';
import { syncNow } from '../services/syncEngine';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function AppEntry() {
  const scrollViewRef = useRef<ScrollView>(null);
  const [dashboardRefreshKey, setDashboardRefreshKey] = useState(0);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    getStoredAuth()
      .then((auth) => {
        setAuthUser(auth?.user ?? null);
        if (auth) {
          syncNow().catch(() => {
            // Offline-first: the app remains usable while sync retries later.
          });
        }
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  const scrollToDashboard = () => {
    setDashboardRefreshKey((value) => value + 1);
    syncNow()
      .then(() => setDashboardRefreshKey((value) => value + 1))
      .catch(() => {
        // Dashboard still reads SQLite local data.
      });
    scrollViewRef.current?.scrollTo({
      y: SCREEN_HEIGHT,
      animated: true,
    });
  };

  const scrollToCamera = () => {
    scrollViewRef.current?.scrollTo({
      y: 0,
      animated: true,
    });
  };

  const scrollToTransactions = () => {
    scrollViewRef.current?.scrollTo({
      y: SCREEN_HEIGHT * 2,
      animated: true,
    });
  };

  const handleLogout = async () => {
    await logout();
    setAuthUser(null);
  };

  if (checkingAuth) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar style="light" />
        <ActivityIndicator color="#10B981" />
      </View>
    );
  }

  if (!authUser) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <LoginScreen
          onAuthenticated={(user) => {
            setAuthUser(user);
            syncNow().catch(() => {
              // The user can continue offline.
            });
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView
        ref={scrollViewRef}
        pagingEnabled={true}
        showsVerticalScrollIndicator={false}
        bounces={false}
        style={styles.container}
      >
        {/* Page 1: Camera AI View */}
        <HomeScreen onScrollToDashboard={scrollToDashboard} />

        {/* Page 2: Dashboard View */}
        <DashboardScreen
          onLogout={handleLogout}
          onOpenTransactions={scrollToTransactions}
          onScrollToCamera={scrollToCamera}
          refreshKey={dashboardRefreshKey}
          user={authUser}
        />

        {/* Page 3: Transaction Management */}
        <TransactionsScreen onBackToDashboard={scrollToDashboard} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0c0f1d',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0c0f1d',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
