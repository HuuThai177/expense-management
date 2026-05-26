import React, { useEffect, useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Dimensions,
  PanResponder,
  Animated,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import { createTransaction } from '../db/transactions';
import { syncNow } from '../services/syncEngine';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.25;

interface HomeScreenProps {
  onScrollToDashboard: () => void;
}

export default function HomeScreen({ onScrollToDashboard }: HomeScreenProps) {
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');
  const [showSimulatedCamera, setShowSimulatedCamera] = useState(false);
  const [totalDetected, setTotalDetected] = useState(250000); // 250,000đ mock

  // Swipe animations
  const pan = useRef(new Animated.ValueXY()).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  
  // Custom pulses & grids animations
  const scannerAnim = useRef(new Animated.Value(0)).current;
  const boundingBoxPulse = useRef(new Animated.Value(1)).current;

  // Request permissions on mount
  useEffect(() => {
    (async () => {
      const status = await requestPermission();
      if (!status) {
        setShowSimulatedCamera(true);
      }
    })();
  }, []);

  // Animations
  useEffect(() => {
    // Laser scanning animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(scannerAnim, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: true,
        }),
        Animated.timing(scannerAnim, {
          toValue: 0,
          duration: 3000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Bounding box pulsing animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(boundingBoxPulse, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(boundingBoxPulse, {
          toValue: 0.95,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  // Gesture handler (PanResponder) for Swipe to Log
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (evt, gestureState) => {
        pan.setValue({ x: gestureState.dx, y: gestureState.dy });
        // Fade in indicator overlay based on distance swiped
        const absoluteX = Math.abs(gestureState.dx);
        overlayOpacity.setValue(Math.min(absoluteX / SWIPE_THRESHOLD, 0.85));
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (gestureState.dx > SWIPE_THRESHOLD) {
          // Swipe Right -> Log Income
          triggerLogAction('THU');
        } else if (gestureState.dx < -SWIPE_THRESHOLD) {
          // Swipe Left -> Log Expense
          triggerLogAction('CHI');
        } else {
          // Reset
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: true,
          }).start();
          Animated.timing(overlayOpacity, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const triggerLogAction = (type: 'THU' | 'CHI') => {
    Animated.timing(pan, {
      toValue: { x: type === 'THU' ? SCREEN_WIDTH : -SCREEN_WIDTH, y: 0 },
      duration: 300,
      useNativeDriver: true,
    }).start(async () => {
      try {
        await createTransaction({
          type: type === 'THU' ? 'income' : 'expense',
          amount: totalDetected,
          source: 'camera',
          detectedConfidence: 98.7,
        });

        syncNow().catch(() => {
          // The transaction remains in SQLite with pending/failed status for the next sync.
        });
      } catch (error) {
        Alert.alert(
          'Không thể lưu giao dịch',
          error instanceof Error ? error.message : 'SQLite local chưa ghi được dữ liệu.',
          [{ text: 'OK', onPress: resetScreen }],
        );
        return;
      }

      Alert.alert(
        type === 'THU' ? '🟢 ĐÃ GHI THU NHẬP' : '🔴 ĐÃ GHI CHI TIÊU',
        `Đã lưu khoản ${type}: ${totalDetected.toLocaleString('vi-VN')} đ vào SQLite offline và chờ đồng bộ.`,
        [
          {
            text: 'Tuyệt vời!',
            onPress: resetScreen,
          },
        ]
      );
    });
  };

  const resetScreen = () => {
    pan.setValue({ x: 0, y: 0 });
    overlayOpacity.setValue(0);
    const mocks = [150000, 200000, 350000, 500000, 80000];
    setTotalDetected(mocks[Math.floor(Math.random() * mocks.length)]);
  };

  const swipeOverlayColor = pan.x.interpolate({
    inputRange: [-SWIPE_THRESHOLD, 0, SWIPE_THRESHOLD],
    outputRange: ['rgba(239, 68, 68, 0.45)', 'transparent', 'rgba(16, 185, 129, 0.45)'],
    extrapolate: 'clamp',
  });

  const expenseTextOpacity = pan.x.interpolate({
    inputRange: [-SWIPE_THRESHOLD, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const incomeTextOpacity = pan.x.interpolate({
    inputRange: [0, SWIPE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const scannerTranslateY = scannerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [SCREEN_HEIGHT * 0.2, SCREEN_HEIGHT * 0.7],
  });

  return (
    <View style={styles.container}>
      {/* Background: Real Camera or Beautiful Mock Background */}
      {!showSimulatedCamera && hasPermission && device ? (
        <Camera
          style={StyleSheet.absoluteFillObject}
          device={device}
          isActive={true}
        />
      ) : (
        <View style={[StyleSheet.absoluteFillObject, styles.mockCameraBg]}>
          <View style={styles.meshContainer}>
            {Array.from({ length: 6 }).map((_, i) => (
              <View
                key={`h-${i}`}
                style={[styles.meshLineH, { top: `${(i + 1) * 15}%` }]}
              />
            ))}
            {Array.from({ length: 5 }).map((_, i) => (
              <View
                key={`v-${i}`}
                style={[styles.meshLineV, { left: `${(i + 1) * 20}%` }]}
              />
            ))}
          </View>

          <Animated.View 
            style={[
              styles.hologramMoney,
              { transform: [{ scale: boundingBoxPulse }] }
            ]}
          >
            <View style={styles.moneyBorderTopLeft} />
            <View style={styles.moneyBorderTopRight} />
            <View style={styles.moneyBorderBottomLeft} />
            <View style={styles.moneyBorderBottomRight} />
            <Text style={styles.moneyText}>VNĐ POLYMER BILL</Text>
            <Text style={styles.moneySubtext}>AI SCANNING...</Text>
          </Animated.View>
        </View>
      )}

      {/* Hologram Laser Scanner Line */}
      <Animated.View
        style={[
          styles.scannerLine,
          { transform: [{ translateY: scannerTranslateY }] },
        ]}
      />

      {/* Main Swipe Gestures & Content Overlay */}
      <Animated.View
        style={[
          StyleSheet.absoluteFillObject,
          { transform: [{ translateX: pan.x }] },
        ]}
        {...panResponder.panHandlers}
      >
        {/* Top Total Amount Card - Glassmorphism */}
        <View style={styles.headerContainer}>
          <View style={styles.glassCard}>
            <View style={styles.activeDot} />
            <Text style={styles.detectedLabel}>TỔNG TIỀN AI NHẬN DIỆN</Text>
            <Text style={styles.detectedValue}>
              {totalDetected.toLocaleString('vi-VN')}
              <Text style={styles.currency}> đ</Text>
            </Text>
            <Text style={styles.aiConfidence}>Độ tin cậy: 98.7% (YOLOv10)</Text>
          </View>
        </View>

        {/* Bounding Box representing detected banknote */}
        <Animated.View
          style={[
            styles.boundingBox,
            { transform: [{ scale: boundingBoxPulse }] },
          ]}
        >
          <View style={styles.bbCornerTL} />
          <View style={styles.bbCornerTR} />
          <View style={styles.bbCornerBL} />
          <View style={styles.bbCornerBR} />
          <View style={styles.bbLabelBg}>
            <Text style={styles.bbLabelText}>500k VNĐ | 99%</Text>
          </View>
        </Animated.View>

        {/* Swipe instructions (Zero-typing guide) */}
        <View style={styles.footerContainer}>
          <View style={styles.swipeHintRow}>
            <View style={[styles.hintPill, styles.hintPillLeft]}>
              <Text style={styles.hintArrow}>◀</Text>
              <Text style={styles.hintPillText}>Vuốt TRÁI để CHI</Text>
            </View>
            
            <View style={[styles.hintPill, styles.hintPillRight]}>
              <Text style={styles.hintPillText}>Vuốt PHẢI để THU</Text>
              <Text style={styles.hintArrow}>▶</Text>
            </View>
          </View>

          {/* Quick manual entry buttons (Freemium features demo) */}
          <Text style={styles.manualEntryTitle}>HOẶC CHỌN NHANH 1 CHẠM</Text>
          <View style={styles.quickButtonsContainer}>
            <TouchableOpacity 
              style={[styles.quickBtn, styles.btnExpense]}
              onPress={() => {
                setTotalDetected(30000);
                setTimeout(() => triggerLogAction('CHI'), 100);
              }}
            >
              <Text style={styles.quickBtnEmoji}>☕</Text>
              <Text style={styles.quickBtnText}>Cà phê 30k</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.quickBtn, styles.btnExpense]}
              onPress={() => {
                setTotalDetected(50000);
                setTimeout(() => triggerLogAction('CHI'), 100);
              }}
            >
              <Text style={styles.quickBtnEmoji}>⛽</Text>
              <Text style={styles.quickBtnText}>Đổ xăng 50k</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.quickBtn, styles.btnIncome]}
              onPress={() => {
                setTotalDetected(200000);
                setTimeout(() => triggerLogAction('THU'), 100);
              }}
            >
              <Text style={styles.quickBtnEmoji}>🚗</Text>
              <Text style={styles.quickBtnText}>Cuốc xe +200k</Text>
            </TouchableOpacity>
          </View>

          {/* Swipe Up for Dashboard hint */}
          <TouchableOpacity style={styles.dashboardLink} onPress={onScrollToDashboard}>
            <Text style={styles.dashboardLinkText}>▲ Vuốt lên để xem Thống Kê & Biểu Đồ ▲</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Dragging Overlay Indicators */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFillObject,
          { backgroundColor: swipeOverlayColor, opacity: overlayOpacity },
        ]}
      />

      {/* Swipe Left (Expense) indicator overlay content */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.dragIndicatorOverlay,
          styles.dragLeft,
          { opacity: expenseTextOpacity },
        ]}
      >
        <Text style={styles.dragActionEmoji}>🔴</Text>
        <Text style={styles.dragActionTitle}>Ghi nhận CHI</Text>
        <Text style={styles.dragActionValue}>
          -{totalDetected.toLocaleString('vi-VN')} đ
        </Text>
      </Animated.View>

      {/* Swipe Right (Income) indicator overlay content */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.dragIndicatorOverlay,
          styles.dragRight,
          { opacity: incomeTextOpacity },
        ]}
      >
        <Text style={styles.dragActionEmoji}>🟢</Text>
        <Text style={styles.dragActionTitle}>Ghi nhận THU</Text>
        <Text style={styles.dragActionValue}>
          +{totalDetected.toLocaleString('vi-VN')} đ
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    backgroundColor: '#0c0f1d',
  },
  mockCameraBg: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0c0e18',
  },
  meshContainer: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.15,
  },
  meshLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#1E3A8A',
  },
  meshLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: '#1E3A8A',
  },
  hologramMoney: {
    width: SCREEN_WIDTH * 0.7,
    height: SCREEN_WIDTH * 0.35,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.4)',
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
  },
  moneyText: {
    color: '#3b82f6',
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  moneySubtext: {
    color: '#60a5fa',
    fontSize: 10,
    marginTop: 4,
    letterSpacing: 1,
  },
  moneyBorderTopLeft: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: 15,
    height: 15,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderColor: '#3b82f6',
  },
  moneyBorderTopRight: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 15,
    height: 15,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderColor: '#3b82f6',
  },
  moneyBorderBottomLeft: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    width: 15,
    height: 15,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderColor: '#3b82f6',
  },
  moneyBorderBottomRight: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 15,
    height: 15,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderColor: '#3b82f6',
  },
  scannerLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: '#3b82f6',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
    zIndex: 2,
  },
  headerContainer: {
    position: 'absolute',
    top: 60,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 10,
  },
  glassCard: {
    width: '100%',
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderRadius: 24,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    alignItems: 'center',
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    position: 'absolute',
    top: 14,
    right: 14,
    shadowColor: '#10B981',
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
  detectedLabel: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  detectedValue: {
    color: '#ffffff',
    fontSize: 34,
    fontWeight: '900',
    textShadowColor: 'rgba(59, 130, 246, 0.5)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 8,
  },
  currency: {
    fontSize: 22,
    color: '#60A5FA',
    fontWeight: 'bold',
  },
  aiConfidence: {
    color: '#64748B',
    fontSize: 9,
    marginTop: 6,
    letterSpacing: 0.5,
  },
  boundingBox: {
    position: 'absolute',
    top: SCREEN_HEIGHT * 0.4,
    alignSelf: 'center',
    width: SCREEN_WIDTH * 0.65,
    height: SCREEN_WIDTH * 0.32,
    borderWidth: 1.5,
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.04)',
    borderRadius: 8,
    justifyContent: 'flex-end',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  bbCornerTL: {
    position: 'absolute',
    top: -2,
    left: -2,
    width: 14,
    height: 14,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderColor: '#10B981',
  },
  bbCornerTR: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 14,
    height: 14,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderColor: '#10B981',
  },
  bbCornerBL: {
    position: 'absolute',
    bottom: -2,
    left: -2,
    width: 14,
    height: 14,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderColor: '#10B981',
  },
  bbCornerBR: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 14,
    height: 14,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderColor: '#10B981',
  },
  bbLabelBg: {
    position: 'absolute',
    top: -20,
    left: -2,
    backgroundColor: '#10B981',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  bbLabelText: {
    color: '#0f172a',
    fontSize: 9,
    fontWeight: 'bold',
  },
  footerContainer: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    zIndex: 10,
  },
  swipeHintRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  hintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    borderWidth: 1,
  },
  hintPillLeft: {
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  hintPillRight: {
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  hintPillText: {
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '600',
  },
  hintArrow: {
    color: '#94A3B8',
    fontSize: 10,
    marginHorizontal: 4,
  },
  manualEntryTitle: {
    color: '#64748B',
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    textAlign: 'center',
    marginBottom: 10,
  },
  quickButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 16,
    marginHorizontal: 4,
    backgroundColor: 'rgba(30, 41, 59, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  btnExpense: {
    borderLeftWidth: 3,
    borderLeftColor: '#EF4444',
  },
  btnIncome: {
    borderLeftWidth: 3,
    borderLeftColor: '#10B981',
  },
  quickBtnEmoji: {
    fontSize: 14,
    marginRight: 6,
  },
  quickBtnText: {
    color: '#F8FAFC',
    fontSize: 10,
    fontWeight: 'bold',
  },
  dashboardLink: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  dashboardLinkText: {
    color: '#60A5FA',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    textDecorationLine: 'underline',
  },
  dragIndicatorOverlay: {
    position: 'absolute',
    top: SCREEN_HEIGHT * 0.45,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    width: 200,
  },
  dragLeft: {
    left: 20,
  },
  dragRight: {
    right: 20,
  },
  dragActionEmoji: {
    fontSize: 44,
    marginBottom: 8,
  },
  dragActionTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  dragActionValue: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 4,
  },
});
