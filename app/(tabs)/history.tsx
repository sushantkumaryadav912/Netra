import { View, Text, StyleSheet, Pressable, SectionList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Clock, MapPin, ChevronRight, Trash2, Navigation } from 'lucide-react-native';
import { Card, Badge, Button, EmptyState } from '@/src/components/ui';
import { useHistoryStore } from '@/src/store/historyStore';
import { getLocationTypeLabel } from '@/src/utils/search';
import { colors, typography, spacing, radius } from '@/src/theme';
import type { HistoryEntry } from '@/src/types';
import { router } from 'expo-router';

function groupByDate(entries: HistoryEntry[]): { title: string; data: HistoryEntry[] }[] {
  const groups: Record<string, HistoryEntry[]> = {};
  const now = new Date();

  for (const entry of entries) {
    const date = new Date(entry.timestamp);
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (24 * 60 * 60 * 1000));
    let key: string;
    if (diffDays === 0) key = 'Today';
    else if (diffDays === 1) key = 'Yesterday';
    else if (diffDays < 7) key = 'This Week';
    else if (diffDays < 30) key = 'This Month';
    else key = 'Older';
    if (!groups[key]) groups[key] = [];
    groups[key].push(entry);
  }

  const order = ['Today', 'Yesterday', 'This Week', 'This Month', 'Older'];
  return order
    .filter((k) => groups[k])
    .map((k) => ({ title: k, data: groups[k] }));
}

export default function HistoryScreen() {
  const entries = useHistoryStore((s) => s.entries);
  const clearHistory = useHistoryStore((s) => s.clearHistory);
  const grouped = groupByDate(entries);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" animated />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>History</Text>
        {entries.length > 0 && (
          <Pressable style={styles.clearButton} onPress={clearHistory}>
            <Trash2 color={colors.error[500]} size={18} />
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
        )}
      </View>

      {entries.length === 0 ? (
        <EmptyState
          icon={<Clock color={colors.neutral[300]} size={64} />}
          title="No navigation history"
          message="Your recent destinations will appear here."
          action={
            <Button
              label="Start Navigating"
              onPress={() => router.push('/(tabs)/navigate')}
              size="md"
            />
          }
        />
      ) : (
        <SectionList
          sections={grouped}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Pressable
              style={styles.historyItem}
              onPress={() =>
                router.push({ pathname: '/(tabs)/navigate', params: { destinationId: item.destinationId } })
              }
            >
              <View style={styles.historyIcon}>
                <MapPin color={colors.primary[500]} size={18} />
              </View>
              <View style={styles.historyInfo}>
                <Text style={styles.historyName}>{item.destinationName}</Text>
                <View style={styles.historyMeta}>
                  <Badge label={getLocationTypeLabel(item.destinationType)} variant="neutral" />
                  {item.distance && (
                    <Text style={styles.historyMetaText}>{item.distance}m · {item.duration}s</Text>
                  )}
                </View>
              </View>
              <ChevronRight color={colors.neutral[400]} size={20} />
            </Pressable>
          )}
          renderSectionHeader={({ section: { title } }) => (
            <Text style={styles.sectionHeader}>{title}</Text>
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[20],
    paddingTop: spacing[16],
    paddingBottom: spacing[8],
  },
  headerTitle: {
    ...typography.heading1,
    color: colors.textPrimary,
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
  },
  clearText: {
    ...typography.caption,
    color: colors.error[500],
    fontWeight: '500',
  },
  listContent: {
    paddingHorizontal: spacing[20],
    paddingBottom: spacing[24],
  },
  sectionHeader: {
    ...typography.label,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    marginTop: spacing[16],
    marginBottom: spacing[8],
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing[12],
    marginBottom: spacing[8],
    borderWidth: 1,
    borderColor: colors.border,
  },
  historyIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[12],
  },
  historyInfo: {
    flex: 1,
  },
  historyName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  historyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
    marginTop: spacing[4],
  },
  historyMetaText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
