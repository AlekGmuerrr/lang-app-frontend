import { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../auth/AuthContext';
import { API_BASE_URL, PRACTICE_LANGUAGE } from '../config';
import {
  NATIVE_LANGUAGE_OPTIONS,
  languageLabel,
  type AppLanguage,
} from '../languages';
import { colors } from '../theme';

export function SettingsScreen() {
  const { user, profile, logOut, setNativeLanguage } = useAuth();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const current = profile?.nativeLanguage ?? 'english';

  const onSelect = async (id: AppLanguage) => {
    if (id === current || saving) return;
    setSaving(true);
    setError('');
    try {
      await setNativeLanguage(id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not update language.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.kicker}>Settings</Text>
      <Text style={styles.title}>Your preferences</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Signed in as</Text>
        <Text style={styles.value}>{user?.email ?? 'Unknown'}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Learning language</Text>
        <Text style={styles.value}>Spanish</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Native language</Text>
        <Text style={styles.value}>{languageLabel(current)}</Text>
        <Text style={styles.note}>
          Coaching and meanings use this language in lessons.
        </Text>
        <View style={styles.langRow}>
          {NATIVE_LANGUAGE_OPTIONS.map((option) => {
            const active = option.id === current;
            return (
              <TouchableOpacity
                key={option.id}
                style={[styles.langChip, active && styles.langChipActive]}
                onPress={() => void onSelect(option.id)}
                disabled={saving}
              >
                <Text style={styles.langFlag}>{option.flag}</Text>
                <Text
                  style={[
                    styles.langChipText,
                    active && styles.langChipTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        {saving ? (
          <ActivityIndicator
            color={colors.accent}
            style={{ marginTop: 10 }}
          />
        ) : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Backend API</Text>
        <Text style={styles.valueSmall}>{API_BASE_URL}</Text>
        <Text style={styles.note}>
          Practice language key: {PRACTICE_LANGUAGE}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Voice phrases</Text>
        <Text style={styles.note}>Free convo: “hey Alek” / “goodbye Alek”</Text>
        <Text style={styles.note}>
          Lessons: “start lesson” / “next lesson” / “end lesson”
        </Text>
      </View>

      <TouchableOpacity style={styles.logout} onPress={() => void logOut()}>
        <Text style={styles.logoutText}>Sign out</Text>
      </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
  },
  kicker: {
    color: colors.textSoft,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '700',
    marginBottom: 18,
  },
  card: {
    backgroundColor: colors.bgElevated,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  label: {
    color: colors.textSoft,
    fontSize: 12,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  value: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  valueSmall: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  note: {
    color: colors.textMuted,
    marginTop: 6,
    fontSize: 13,
    lineHeight: 18,
  },
  langRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  langChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.bg,
  },
  langChipActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  langFlag: {
    fontSize: 14,
    marginRight: 6,
  },
  langChipText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  langChipTextActive: {
    color: colors.text,
  },
  error: {
    color: colors.danger,
    marginTop: 8,
    fontSize: 13,
  },
  logout: {
    marginTop: 12,
    backgroundColor: colors.bgElevated,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
});
