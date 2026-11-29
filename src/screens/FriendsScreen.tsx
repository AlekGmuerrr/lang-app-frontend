import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme';

export function FriendsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.kicker}>Friends</Text>
      <Text style={styles.title}>Coming soon</Text>
      <Text style={styles.body}>
        Practice with friends and language partners will live here. For now,
        keep building skills in Lessons and Free Convo.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: 20,
    paddingTop: 28,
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
    marginBottom: 10,
  },
  body: {
    color: colors.textMuted,
    fontSize: 16,
    lineHeight: 23,
  },
});
