import { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../auth/AuthContext';
import {
  NATIVE_LANGUAGE_OPTIONS,
  type AppLanguage,
} from '../languages';
import { colors } from '../theme';

export function OnboardingScreen() {
  const { completeOnboarding } = useAuth();
  const [selected, setSelected] = useState<AppLanguage>('english');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const onContinue = async () => {
    setSaving(true);
    setError('');
    try {
      await completeOnboarding(selected);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save your language.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Text style={styles.kicker}>Welcome</Text>
      <Text style={styles.title}>What's your native language?</Text>
      <Text style={styles.body}>
        Lesson coaching and meanings will use this language. You'll still practice
        speaking Spanish.
      </Text>

      <View style={styles.list}>
        {NATIVE_LANGUAGE_OPTIONS.map((option) => {
          const active = selected === option.id;
          return (
            <TouchableOpacity
              key={option.id}
              style={[styles.option, active && styles.optionActive]}
              onPress={() => setSelected(option.id)}
              disabled={saving}
            >
              <Text style={styles.flag}>{option.flag}</Text>
              <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TouchableOpacity
        style={[styles.cta, saving && styles.ctaDisabled]}
        onPress={() => void onContinue()}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color={colors.onAccent} />
        ) : (
          <Text style={styles.ctaText}>Continue</Text>
        )}
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },
  kicker: {
    color: colors.accent,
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
    marginBottom: 10,
  },
  body: {
    color: colors.textMuted,
    fontSize: 16,
    lineHeight: 23,
    marginBottom: 24,
  },
  list: {
    gap: 10,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgElevated,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  optionActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  flag: {
    fontSize: 22,
    marginRight: 12,
  },
  optionLabel: {
    color: colors.textMuted,
    fontSize: 17,
    fontWeight: '600',
  },
  optionLabelActive: {
    color: colors.text,
  },
  error: {
    color: colors.danger,
    marginTop: 14,
    fontSize: 14,
  },
  cta: {
    marginTop: 'auto',
    backgroundColor: colors.accent,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  ctaDisabled: {
    opacity: 0.7,
  },
  ctaText: {
    color: colors.onAccent,
    fontSize: 17,
    fontWeight: '700',
  },
});
