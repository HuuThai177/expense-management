import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { listCategories, type LocalCategory } from '../db/categories';
import { subscribeToTransactionChanges } from '../db/transactionEvents';
import {
  deleteTransaction,
  listTransactions,
  updateTransaction,
  type LocalTransactionWithCategory,
  type TransactionType,
} from '../db/transactions';
import { syncNow } from '../services/syncEngine';

interface TransactionsScreenProps {
  onBackToDashboard: () => void;
}

interface EditState {
  id: string;
  type: TransactionType;
  amount: string;
  categoryId: string | null;
  note: string;
  occurredAt: string;
}

export default function TransactionsScreen({ onBackToDashboard }: TransactionsScreenProps) {
  const [transactions, setTransactions] = useState<LocalTransactionWithCategory[]>([]);
  const [categories, setCategories] = useState<LocalCategory[]>([]);
  const [editing, setEditing] = useState<EditState | null>(null);
  const loadRequestId = useRef(0);

  const loadData = useCallback(async () => {
    const requestId = loadRequestId.current + 1;
    loadRequestId.current = requestId;

    const [transactionRows, categoryRows] = await Promise.all([
      listTransactions(),
      listCategories(),
    ]);

    if (requestId !== loadRequestId.current) {
      return;
    }

    setTransactions(transactionRows);
    setCategories(categoryRows);
  }, []);

  useEffect(() => {
    loadData();
    return subscribeToTransactionChanges(loadData);
  }, [loadData]);

  const openEdit = (transaction: LocalTransactionWithCategory) => {
    setEditing({
      id: transaction.id,
      type: transaction.type,
      amount: String(transaction.amount),
      categoryId: transaction.category_id,
      note: transaction.note ?? '',
      occurredAt: toInputDateTime(transaction.occurred_at),
    });
  };

  const saveEdit = async () => {
    if (!editing) {
      return;
    }

    const amount = Number(editing.amount.replace(/[^\d]/g, ''));
    const occurredAt = parseInputDateTime(editing.occurredAt);

    if (!amount || amount <= 0) {
      Alert.alert('Dữ liệu chưa hợp lệ', 'Số tiền phải lớn hơn 0.');
      return;
    }

    if (!occurredAt) {
      Alert.alert('Dữ liệu chưa hợp lệ', 'Thời gian cần theo định dạng YYYY-MM-DD HH:mm.');
      return;
    }

    await updateTransaction(editing.id, {
      type: editing.type,
      amount,
      categoryId: editing.categoryId,
      note: editing.note.trim() || null,
      occurredAt,
    });

    setEditing(null);
    await loadData();
    syncNow().catch(() => {
      // Transaction remains pending and will retry later.
    });
  };

  const confirmDelete = (transaction: LocalTransactionWithCategory) => {
    Alert.alert(
      'Xóa giao dịch',
      `Xóa ${formatVnd(transaction.amount)} đ khỏi danh sách?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            await deleteTransaction(transaction.id);
            setTransactions((current) => current.filter((item) => item.id !== transaction.id));
            await loadData();
            syncNow().catch(() => {
              // Soft delete remains pending and will retry later.
            });
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBackToDashboard}>
          <Text style={styles.backButtonText}>‹ Báo cáo</Text>
        </TouchableOpacity>
        <View style={styles.headerTitleBlock}>
          <Text style={styles.title}>Giao Dịch</Text>
          <Text style={styles.subtitle}>Sửa, xóa và đồng bộ offline-first</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
        {transactions.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Chưa có giao dịch</Text>
            <Text style={styles.emptyText}>Các khoản thu/chi mới sẽ xuất hiện tại đây.</Text>
          </View>
        ) : transactions.map((transaction) => {
          const isIncome = transaction.type === 'income';

          return (
            <View key={transaction.id} style={styles.transactionRow}>
              <View style={[styles.typeStripe, { backgroundColor: isIncome ? '#10B981' : '#EF4444' }]} />
              <View style={styles.transactionBody}>
                <View style={styles.rowTop}>
                  <Text style={styles.transactionTitle}>
                    {transaction.note || transaction.category_name || (isIncome ? 'Khoản thu' : 'Khoản chi')}
                  </Text>
                  <Text style={[styles.amount, { color: isIncome ? '#10B981' : '#EF4444' }]}>
                    {isIncome ? '+' : '-'}{formatVnd(transaction.amount)} đ
                  </Text>
                </View>
                <Text style={styles.meta}>
                  {transaction.category_name ?? 'Chưa phân loại'} • {formatDateTime(transaction.occurred_at)} • {transaction.sync_status}
                </Text>
                <View style={styles.actions}>
                  <TouchableOpacity style={styles.actionButton} onPress={() => openEdit(transaction)}>
                    <Text style={styles.actionText}>Sửa</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.actionButton, styles.deleteButton]} onPress={() => confirmDelete(transaction)}>
                    <Text style={[styles.actionText, styles.deleteText]}>Xóa</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        })}
        <View style={{ height: 60 }} />
      </ScrollView>

      <Modal visible={!!editing} transparent animationType="fade" onRequestClose={() => setEditing(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Sửa giao dịch</Text>

            <View style={styles.segmented}>
              <TouchableOpacity
                style={[styles.segment, editing?.type === 'expense' && styles.segmentExpense]}
                onPress={() => setEditing((value) => value ? { ...value, type: 'expense' } : value)}
              >
                <Text style={styles.segmentText}>Chi</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.segment, editing?.type === 'income' && styles.segmentIncome]}
                onPress={() => setEditing((value) => value ? { ...value, type: 'income' } : value)}
              >
                <Text style={styles.segmentText}>Thu</Text>
              </TouchableOpacity>
            </View>

            <Field label="Số tiền">
              <TextInput
                keyboardType="number-pad"
                value={editing?.amount ?? ''}
                onChangeText={(amount) => setEditing((value) => value ? { ...value, amount } : value)}
                style={styles.input}
              />
            </Field>

            <Field label="Ghi chú">
              <TextInput
                value={editing?.note ?? ''}
                onChangeText={(note) => setEditing((value) => value ? { ...value, note } : value)}
                style={styles.input}
                placeholder="Ví dụ: Cà phê sáng"
                placeholderTextColor="#64748B"
              />
            </Field>

            <Field label="Thời gian">
              <TextInput
                value={editing?.occurredAt ?? ''}
                onChangeText={(occurredAt) => setEditing((value) => value ? { ...value, occurredAt } : value)}
                style={styles.input}
                placeholder="YYYY-MM-DD HH:mm"
                placeholderTextColor="#64748B"
              />
            </Field>

            <Text style={styles.label}>Danh mục</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroller}>
              <TouchableOpacity
                style={[styles.categoryChip, !editing?.categoryId && styles.categoryChipActive]}
                onPress={() => setEditing((value) => value ? { ...value, categoryId: null } : value)}
              >
                <Text style={styles.categoryChipText}>Không chọn</Text>
              </TouchableOpacity>
              {categories
                .filter((category) => !editing?.type || !category.type || category.type === editing.type)
                .map((category) => (
                  <TouchableOpacity
                    key={category.id}
                    style={[styles.categoryChip, editing?.categoryId === category.id && styles.categoryChipActive]}
                    onPress={() => setEditing((value) => value ? { ...value, categoryId: category.id } : value)}
                  >
                    <Text style={styles.categoryChipText}>{category.icon} {category.name}</Text>
                  </TouchableOpacity>
                ))}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setEditing(null)}>
                <Text style={styles.cancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={saveEdit}>
                <Text style={styles.saveText}>Lưu</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

function formatVnd(value: number) {
  return Math.round(value).toLocaleString('vi-VN');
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

function toInputDateTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const pad = (input: number) => String(input).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function parseInputDateTime(value: string) {
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/);

  if (!match) {
    return null;
  }

  const [, year, month, day, hour, minute] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));

  return Number.isNaN(date.getTime()) ? null : date;
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    backgroundColor: '#0c0f1d',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  backButton: {
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.3)',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  backButtonText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '800',
  },
  headerTitleBlock: {
    flex: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
  },
  subtitle: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 3,
  },
  listContent: {
    padding: 20,
  },
  emptyBox: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    backgroundColor: 'rgba(30, 41, 59, 0.35)',
    borderRadius: 8,
    padding: 22,
    alignItems: 'center',
  },
  emptyTitle: {
    color: '#E2E8F0',
    fontWeight: '800',
    fontSize: 16,
  },
  emptyText: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 6,
  },
  transactionRow: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    backgroundColor: 'rgba(30, 41, 59, 0.35)',
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 12,
  },
  typeStripe: {
    width: 4,
  },
  transactionBody: {
    flex: 1,
    padding: 14,
  },
  rowTop: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  transactionTitle: {
    flex: 1,
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '800',
  },
  amount: {
    fontSize: 14,
    fontWeight: '900',
  },
  meta: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 6,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  actionButton: {
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.24)',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  deleteButton: {
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  actionText: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '800',
  },
  deleteText: {
    color: '#FCA5A5',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: '#0F172A',
    borderRadius: 8,
    padding: 18,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 16,
  },
  segmented: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  segment: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 6,
    alignItems: 'center',
    paddingVertical: 10,
  },
  segmentExpense: {
    backgroundColor: 'rgba(239, 68, 68, 0.22)',
    borderColor: '#EF4444',
  },
  segmentIncome: {
    backgroundColor: 'rgba(16, 185, 129, 0.22)',
    borderColor: '#10B981',
  },
  segmentText: {
    color: '#E2E8F0',
    fontWeight: '900',
  },
  field: {
    marginBottom: 12,
  },
  label: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 7,
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 6,
    color: '#FFFFFF',
    backgroundColor: '#020617',
    paddingHorizontal: 12,
  },
  categoryScroller: {
    marginBottom: 16,
  },
  categoryChip: {
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginRight: 8,
  },
  categoryChipActive: {
    backgroundColor: '#1E293B',
    borderColor: '#10B981',
  },
  categoryChipText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '800',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  cancelText: {
    color: '#CBD5E1',
    fontWeight: '900',
  },
  saveButton: {
    backgroundColor: '#10B981',
    borderRadius: 6,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  saveText: {
    color: '#04130f',
    fontWeight: '900',
  },
});
