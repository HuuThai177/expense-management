import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { login, register, type AuthUser } from '../services/auth';

interface LoginScreenProps {
  onAuthenticated: (user: AuthUser) => void;
}

export default function LoginScreen({ onAuthenticated }: LoginScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('Demo User');
  const [email, setEmail] = useState('demo@expense-ai.local');
  const [password, setPassword] = useState('password123');
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập email và mật khẩu.');
      return;
    }

    if (mode === 'register' && !name.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên người dùng.');
      return;
    }

    setSubmitting(true);

    try {
      const response = mode === 'login'
        ? await login(email.trim(), password, Platform.OS)
        : await register(name.trim(), email.trim(), password, Platform.OS);

      onAuthenticated(response.user);
    } catch (error) {
      Alert.alert(
        mode === 'login' ? 'Đăng nhập thất bại' : 'Đăng ký thất bại',
        error instanceof Error ? error.message : 'Không thể kết nối máy chủ.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <View style={styles.panel}>
        <View style={styles.brandMark}>
          <Text style={styles.brandMarkText}>AI</Text>
        </View>

        <Text style={styles.eyebrow}>Expense Management</Text>
        <Text style={styles.title}>{mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}</Text>
        <Text style={styles.subtitle}>
          Đồng bộ giao dịch offline, báo cáo tài chính và dữ liệu camera AI theo tài khoản.
        </Text>

        <View style={styles.segmented}>
          <TouchableOpacity
            style={[styles.segment, mode === 'login' && styles.segmentActive]}
            onPress={() => setMode('login')}
          >
            <Text style={[styles.segmentText, mode === 'login' && styles.segmentTextActive]}>
              Đăng nhập
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segment, mode === 'register' && styles.segmentActive]}
            onPress={() => setMode('register')}
          >
            <Text style={[styles.segmentText, mode === 'register' && styles.segmentTextActive]}>
              Đăng ký
            </Text>
          </TouchableOpacity>
        </View>

        {mode === 'register' && (
          <View style={styles.field}>
            <Text style={styles.label}>Tên</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Nguyễn Văn A"
              placeholderTextColor="#64748B"
              style={styles.input}
              autoCapitalize="words"
            />
          </View>
        )}

        <View style={styles.field}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor="#64748B"
            style={styles.input}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Mật khẩu</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            placeholderTextColor="#64748B"
            style={styles.input}
            secureTextEntry
          />
        </View>

        <TouchableOpacity
          style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
          onPress={submit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#06130f" />
          ) : (
            <Text style={styles.submitText}>
              {mode === 'login' ? 'Vào ứng dụng' : 'Tạo và đăng nhập'}
            </Text>
          )}
        </TouchableOpacity>

        <Text style={styles.hint}>Tài khoản demo: demo@expense-ai.local / password123</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0c0f1d',
    justifyContent: 'center',
    padding: 20,
  },
  panel: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(15, 23, 42, 0.86)',
    borderRadius: 8,
    padding: 24,
  },
  brandMark: {
    width: 46,
    height: 46,
    borderRadius: 8,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },
  brandMarkText: {
    color: '#06130f',
    fontSize: 16,
    fontWeight: '900',
  },
  eyebrow: {
    color: '#60A5FA',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '900',
    marginTop: 8,
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 22,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: '#0F172A',
    borderRadius: 8,
    padding: 4,
    marginBottom: 18,
  },
  segment: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: '#1E293B',
  },
  segmentText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '800',
  },
  segmentTextActive: {
    color: '#E2E8F0',
  },
  field: {
    marginBottom: 14,
  },
  label: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
  },
  input: {
    height: 46,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#334155',
    backgroundColor: '#0F172A',
    color: '#FFFFFF',
    paddingHorizontal: 12,
    fontSize: 14,
  },
  submitButton: {
    height: 48,
    borderRadius: 6,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitText: {
    color: '#06130f',
    fontSize: 14,
    fontWeight: '900',
  },
  hint: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 16,
    textAlign: 'center',
  },
});
