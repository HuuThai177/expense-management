import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Dimensions,
  ScrollView,
  TouchableOpacity,
  Animated,
  type DimensionValue,
} from 'react-native';
import Svg, { Path, Defs, LinearGradient, Circle, Stop } from 'react-native-svg';
import { type FinancialReport } from '../db/reports';
import { subscribeToTransactionChanges } from '../db/transactionEvents';
import { getFinancialReport } from '../services/reports';
import { type AuthUser } from '../services/auth';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface DashboardScreenProps {
  onOpenTransactions: () => void;
  onScrollToCamera: () => void;
  onLogout: () => void;
  refreshKey?: number;
  user: AuthUser;
}

export default function DashboardScreen({
  onLogout,
  onOpenTransactions,
  onScrollToCamera,
  refreshKey = 0,
  user,
}: DashboardScreenProps) {
  const [report, setReport] = useState<FinancialReport>(emptyReport);
  const [loading, setLoading] = useState(true);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleChart = useRef(new Animated.Value(0.95)).current;
  const loadReport = useCallback(async () => {
    setLoading(true);

    try {
      setReport(await getFinancialReport());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleChart, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
    ]).start();
  }, [refreshKey]);

  useEffect(() => {
    loadReport();
  }, [loadReport, refreshKey]);

  useEffect(() => subscribeToTransactionChanges(() => {
    loadReport();
  }), [loadReport]);

  const chartHeight = 120;
  const chartWidth = SCREEN_WIDTH - 60;
  const incomePath = buildLinePath(report.dailyTrend.map((point) => point.income), chartWidth, chartHeight);
  const expensePath = buildLinePath(report.dailyTrend.map((point) => point.expense), chartWidth, chartHeight);
  const incomeFillPath = `${incomePath} L ${chartWidth},${chartHeight} L 0,${chartHeight} Z`;
  const expenseFillPath = `${expensePath} L ${chartWidth},${chartHeight} L 0,${chartHeight} Z`;
  const maxCategoryAmount = Math.max(...report.categoryBreakdown.map((category) => category.amount), 1);
  const totalFlow = report.totals.income + report.totals.expense;
  const incomeProgress = progressPercent(report.totals.income, totalFlow);
  const expenseProgress = progressPercent(report.totals.expense, totalFlow);

  return (
    <Animated.View 
      style={[
        styles.container, 
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
      ]}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        
        {/* Navigation Indicator / Back button */}
        <TouchableOpacity style={styles.backButton} onPress={onScrollToCamera}>
          <Text style={styles.backButtonText}>▼ Vuốt xuống hoặc bấm để quét tiếp ▼</Text>
          <View style={styles.pullIndicator} />
        </TouchableOpacity>

        {/* Dashboard Title */}
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <View style={styles.headerTitleBlock}>
              <Text style={styles.title}>Báo Cáo Tài Chính</Text>
              <Text style={styles.subtitle}>{user.name} • {user.email}</Text>
            </View>
            <TouchableOpacity style={styles.logoutButton} onPress={onLogout}>
              <Text style={styles.logoutText}>Thoát</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Main Wallet Balance - Glowing Glassmorphism Card */}
        <View style={styles.balanceCard}>
          <View style={styles.cardGlow} />
          <Text style={styles.balanceLabel}>SỐ DƯ HIỆN TẠI</Text>
          <Text style={styles.balanceValue}>
            {formatCompactVnd(report.totals.balance)}<Text style={styles.currency}> đ</Text>
          </Text>
          <View style={styles.badgeRow}>
            <View style={styles.trendBadge}>
              <Text style={styles.trendText}>{formatSignedVnd(report.totals.monthBalance)} tháng này</Text>
            </View>
            <Text style={styles.syncStatus}>
              {loading ? 'Đang tải dữ liệu...' : report.source === 'api' ? 'Dữ liệu từ MySQL API' : 'Dữ liệu SQLite offline'}
            </Text>
          </View>
        </View>

        {/* Income / Expense Mini Cards Row */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, styles.statCardIncome]}>
            <Text style={styles.statLabel}>TỔNG THU</Text>
            <Text style={styles.statValueIncome}>+{formatShortVnd(report.totals.income)}</Text>
            <View style={styles.statProgressBg}>
              <View style={[styles.statProgressFill, { width: incomeProgress, backgroundColor: '#10B981' }]} />
            </View>
          </View>

          <View style={[styles.statCard, styles.statCardExpense]}>
            <Text style={styles.statLabel}>TỔNG CHI</Text>
            <Text style={styles.statValueExpense}>-{formatShortVnd(report.totals.expense)}</Text>
            <View style={styles.statProgressBg}>
              <View style={[styles.statProgressFill, { width: expenseProgress, backgroundColor: '#EF4444' }]} />
            </View>
          </View>
        </View>

        {/* Trend Section - Custom SVG Glow Charts */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Xu Hướng Tuần Này</Text>
          <Text style={styles.sectionDesc}>Tổng hợp từ giao dịch đã lưu và dữ liệu đã đồng bộ</Text>
        </View>

        <Animated.View style={[styles.chartCard, { transform: [{ scale: scaleChart }] }]}>
          {/* Chart Header */}
          <View style={styles.chartLegendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
              <Text style={styles.legendText}>Thu Nhập</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
              <Text style={styles.legendText}>Chi Tiêu</Text>
            </View>
          </View>

          {/* SVG Line Chart with Glow */}
          <View style={styles.chartWrapper}>
            <Svg height={chartHeight} width={chartWidth}>
              <Defs>
                <LinearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#10B981" stopOpacity="0.3" />
                  <Stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                </LinearGradient>
                <LinearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#EF4444" stopOpacity="0.25" />
                  <Stop offset="100%" stopColor="#EF4444" stopOpacity="0.0" />
                </LinearGradient>
              </Defs>
              
              {/* Income path background & stroke */}
              <Path d={incomeFillPath} fill="url(#incomeGrad)" />
              <Path d={incomePath} fill="none" stroke="#10B981" strokeWidth="3" />
              
              {/* Expense path background & stroke */}
              <Path d={expenseFillPath} fill="url(#expenseGrad)" />
              <Path d={expensePath} fill="none" stroke="#EF4444" strokeWidth="3" />

              <Circle cx={chartWidth} cy={lastPointY(report.dailyTrend.map((point) => point.income), chartHeight)} r="5" fill="#10B981" />
              <Circle cx={chartWidth} cy={lastPointY(report.dailyTrend.map((point) => point.income), chartHeight)} r="10" fill="none" stroke="#10B981" strokeOpacity="0.5" strokeWidth="2" />
            </Svg>
          </View>

          {/* X Axis Labels */}
          <View style={styles.chartXLabels}>
            {report.dailyTrend.map((point) => (
              <Text key={point.date} style={styles.xLabel}>{point.label}</Text>
            ))}
          </View>
        </Animated.View>

        {/* Category Breakdown (Glass list) */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Phân Phối Chi Tiêu</Text>
        </View>

        <View style={styles.categoriesCard}>
          {report.categoryBreakdown.length === 0 ? (
            <Text style={styles.emptyText}>Chưa có dữ liệu chi tiêu.</Text>
          ) : report.categoryBreakdown.map((category) => (
            <View key={category.name} style={styles.categoryItem}>
              <View style={styles.categoryIconBg}>
                <Text style={styles.categoryEmoji}>{category.icon}</Text>
              </View>
              <View style={styles.categoryInfo}>
                <View style={styles.categoryTitleRow}>
                  <Text style={styles.categoryTitle}>{category.name}</Text>
                  <Text style={styles.categoryAmount}>{formatVnd(category.amount)} đ</Text>
                </View>
                <View style={styles.categoryProgressBg}>
                  <View
                    style={[
                      styles.categoryProgressFill,
                      {
                        width: progressPercent(category.amount, maxCategoryAmount),
                        backgroundColor: category.color,
                      },
                    ]}
                  />
                </View>
              </View>
            </View>
          ))}
        </View>

        {/* Recent logs - demonstrating the 1-touch sync logs */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Giao Dịch Gần Đây (AI Logs)</Text>
          <Text style={styles.sectionDesc}>Giao dịch từ SQLite local hoặc MySQL sau đồng bộ</Text>
        </View>

        <View style={styles.recentLogsList}>
          {report.recentTransactions.length === 0 ? (
            <Text style={styles.emptyText}>Chưa có giao dịch gần đây.</Text>
          ) : report.recentTransactions.map((transaction) => {
            const isIncome = transaction.type === 'income';
            return (
              <View key={transaction.id} style={styles.logRow}>
                <View style={[styles.logIndicator, { backgroundColor: isIncome ? '#10B981' : '#EF4444' }]} />
                <View style={styles.logMeta}>
                  <Text style={styles.logText}>{transaction.note || transaction.categoryName || 'Giao dịch'}</Text>
                  <Text style={styles.logDate}>
                    {formatDateTime(transaction.occurredAt)} • {transaction.syncStatus}
                  </Text>
                </View>
                <Text style={[styles.logValue, { color: isIncome ? '#10B981' : '#EF4444' }]}>
                  {isIncome ? '+' : '-'}{formatVnd(transaction.amount)} đ
                </Text>
              </View>
            );
          })}
        </View>

        <TouchableOpacity style={styles.transactionsButton} onPress={onOpenTransactions}>
          <Text style={styles.transactionsButtonText}>Quản lý toàn bộ giao dịch</Text>
        </TouchableOpacity>

        <View style={{ height: 60 }} />
      </ScrollView>
    </Animated.View>
  );
}

const emptyReport: FinancialReport = {
  source: 'sqlite',
  generatedAt: new Date(0).toISOString(),
  totals: {
    income: 0,
    expense: 0,
    balance: 0,
    monthIncome: 0,
    monthExpense: 0,
    monthBalance: 0,
  },
  dailyTrend: Array.from({ length: 7 }).map((_, index) => ({
    date: `empty-${index}`,
    label: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][index],
    income: 0,
    expense: 0,
  })),
  categoryBreakdown: [],
  recentTransactions: [],
};

function buildLinePath(values: number[], width: number, height: number) {
  const max = Math.max(...values, 1);
  const usableHeight = height - 18;
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const points = values.map((value, index) => ({
    x: index * step,
    y: height - 10 - (value / max) * usableHeight,
  }));

  if (points.length === 0) {
    return `M 0,${height - 10} L ${width},${height - 10}`;
  }

  return points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x},${point.y}`)
    .join(' ');
}

function lastPointY(values: number[], height: number) {
  const max = Math.max(...values, 1);
  const value = values[values.length - 1] ?? 0;
  return height - 10 - (value / max) * (height - 18);
}

function progressPercent(value: number, total: number): DimensionValue {
  if (total <= 0) {
    return '0%';
  }

  return `${Math.max(4, Math.round((value / total) * 100))}%` as DimensionValue;
}

function formatVnd(value: number) {
  return Math.round(value).toLocaleString('vi-VN');
}

function formatShortVnd(value: number) {
  if (value >= 1000000) {
    return `${(value / 1000000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}tr`;
  }

  if (value >= 1000) {
    return `${Math.round(value / 1000).toLocaleString('vi-VN')}k`;
  }

  return value.toLocaleString('vi-VN');
}

function formatCompactVnd(value: number) {
  return Math.round(value).toLocaleString('vi-VN');
}

function formatSignedVnd(value: number) {
  const sign = value >= 0 ? '+' : '-';
  return `${sign}${formatShortVnd(Math.abs(value))}`;
}

function formatDateTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Không rõ thời gian';
  }

  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0c0f1d', // Ultra dark matching camera
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 40,
  },
  backButton: {
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 10,
  },
  backButtonText: {
    color: '#60A5FA',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  pullIndicator: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  header: {
    marginBottom: 20,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTitleBlock: {
    flex: 1,
  },
  title: {
    color: '#ffffff',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  subtitle: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 4,
  },
  logoutButton: {
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.3)',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  logoutText: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '800',
  },
  balanceCard: {
    width: '100%',
    padding: 24,
    borderRadius: 24,
    backgroundColor: 'rgba(30, 41, 59, 0.45)', // Sleek dark glass
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 16,
    overflow: 'hidden',
  },
  cardGlow: {
    position: 'absolute',
    top: -60,
    right: -60,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    filter: 'blur(30px)',
  },
  balanceLabel: {
    color: '#94A3B8',
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  balanceValue: {
    color: '#ffffff',
    fontSize: 34,
    fontWeight: '900',
  },
  currency: {
    fontSize: 22,
    color: '#60A5FA',
    fontWeight: 'bold',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
  },
  trendBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  trendText: {
    color: '#10B981',
    fontSize: 9,
    fontWeight: 'bold',
  },
  syncStatus: {
    color: '#475569',
    fontSize: 8,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 18,
    backgroundColor: 'rgba(30, 41, 59, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  statCardIncome: {
    marginRight: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#10B981',
  },
  statCardExpense: {
    marginLeft: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#EF4444',
  },
  statLabel: {
    color: '#64748B',
    fontSize: 8,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 4,
  },
  statValueIncome: {
    color: '#10B981',
    fontSize: 20,
    fontWeight: 'bold',
  },
  statValueExpense: {
    color: '#EF4444',
    fontSize: 20,
    fontWeight: 'bold',
  },
  statProgressBg: {
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 1.5,
    marginTop: 8,
  },
  statProgressFill: {
    height: '100%',
    borderRadius: 1.5,
  },
  sectionHeader: {
    marginBottom: 12,
    marginTop: 10,
  },
  sectionTitle: {
    color: '#F1F5F9',
    fontSize: 16,
    fontWeight: 'bold',
  },
  sectionDesc: {
    color: '#475569',
    fontSize: 10,
    marginTop: 2,
  },
  chartCard: {
    width: '100%',
    padding: 20,
    borderRadius: 20,
    backgroundColor: 'rgba(30, 41, 59, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    marginBottom: 24,
  },
  chartLegendRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 14,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  legendText: {
    color: '#94A3B8',
    fontSize: 9,
    fontWeight: '500',
  },
  chartWrapper: {
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartXLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    marginTop: 10,
  },
  xLabel: {
    color: '#475569',
    fontSize: 9,
    fontWeight: 'bold',
  },
  categoriesCard: {
    width: '100%',
    padding: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(30, 41, 59, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    marginBottom: 24,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.03)',
  },
  categoryIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  categoryEmoji: {
    fontSize: 18,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  categoryTitle: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '600',
  },
  categoryAmount: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  categoryProgressBg: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 2,
  },
  categoryProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  recentLogsList: {
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(30, 41, 59, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.03)',
  },
  logIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 12,
  },
  logMeta: {
    flex: 1,
  },
  logText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '600',
  },
  logDate: {
    color: '#475569',
    fontSize: 9,
    marginTop: 2,
  },
  logValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  transactionsButton: {
    height: 46,
    borderRadius: 6,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  transactionsButtonText: {
    color: '#04130f',
    fontSize: 13,
    fontWeight: '900',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 12,
    paddingVertical: 18,
    textAlign: 'center',
  },
});
