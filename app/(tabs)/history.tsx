import { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, SectionList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  Clock,
  MapPin,
  ChevronRight,
  Trash2,
  Navigation,
  FlaskConical,
  Library,
  Layers3,
  Route as RouteIcon,
  Compass,
  Sparkles,
} from 'lucide-react-native';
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

function HistoryTypeAvatar({ type }: { type: string }) {
  if (type === 'lab') {
    return (
      <View style={[styles.avatarBox, { backgroundColor: '#ECFDF5' }]}>
        <FlaskConical color="#059669" size={18} />
      </View>
    );
  }
  if (type === 'library') {
    return (
      <View style={[styles.avatarBox, { backgroundColor: '#FFFBEB' }]}>
        <Library color="#D97706" size={18} />
      </View>
    );
  }
  if (type === 'staircase' || type === 'exit') {
    return (
      <View style={[styles.avatarBox, { backgroundColor: '#FEF2F2' }]}>
        <Layers3 color="#DC2626" size={18} />
      </View>
    );
  }
  return (
    <View style={[styles.avatarBox, { backgroundColor: colors.primary[50] }]}>
      <MapPin color={colors.primary[500]} size={18} />
    </View>
  );
}

export default function HistoryScreen() {
  const entries = useHistoryStore((s) => s.entries);
  const clearHistory = useHistoryStore((s) => s.clearHistory);
  const grouped = useMemo(() => groupByDate(entries), [entries]);

  const stats = useMemo(() => {
    const totalDist = entries.reduce((acc, e) => acc + (e.distance || 30), 0);
    const totalDuration = entries.reduce((acc, e) => acc + (e.duration || 45), 0);
    const avgDuration = entries.length > 0 ? Math.round(totalDuration / entries.length) : 0;
    return { totalDist: Math.round(totalDist), avgDuration };
  }, [entries]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" animated />

      {/* Screen Header */}
      <View style={styles.header}>
        <View style={{ flex: 1, marginRight: spacing[12] }}>
          <Text style={styles.eyebrow}>NAVIGATION ARCHIVE · SIT CAMPUS</Text>
          <Text style={styles.headerTitle}>Navigation History</Text>
          <Text style={styles.headerSubtitle}>Review and re-trigger past indoor routes.</Text>
        </View>
        {entries.length > 0 && (
          <Pressable style={styles.clearButton} onPress={clearHistory}>
            <Trash2 color={colors.error[500]} size={16} />
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
        )}
      </View>

      {entries.length === 0 ? (
        <View style={styles.emptyContainer}>
          <EmptyState
            icon={<Clock color={colors.primary[300]} size={64} />}
            title="No Navigation History"
            message="Your completed indoor AR navigation routes will appear here."
            action={
              <Button
                label="Start Indoor Navigation"
                onPress={() => router.push('/(tabs)/navigate')}
                size="md"
                icon={<Navigation color="#FFFFFF" size={16} />}
              />
            }
          />
        </View>
      ) : (
        <SectionList
          sections={grouped}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <View style={styles.statsCard}>
              <View style={styles.statItem}>
                <RouteIcon color={colors.primary[500]} size={18} />
                <Text style={styles.statValue}>{entries.length}</Text>
                <Text style={styles.statLabel}>Total Routes</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Compass color={colors.accent[600]} size={18} />
                <Text style={styles.statValue}>{stats.totalDist}m</Text>
                <Text style={styles.statLabel}>Distance Walked</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Clock color={colors.success[600]} size={18} />
                <Text style={styles.statValue}>~{stats.avgDuration}s</Text>
                <Text style={styles.statLabel}>Avg Duration</Text>
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.historyItem, pressed && { opacity: 0.88 }]}
              onPress={() =>
                router.push({ pathname: '/(tabs)/navigate', params: { destinationId: item.destinationId } })
              }
            >
              <HistoryTypeAvatar type={item.destinationType} />
              <View style={styles.historyInfo}>
                <Text style={styles.historyName}>{item.destinationName}</Text>
                <View style={styles.historyMetaRow}>
                  <Badge label={getLocationTypeLabel(item.destinationType)} variant="neutral" />
                  {item.distance && (
                    <Text style={styles.historyMetaText}>
                      {item.distance}m · {item.duration}s est.
                    </Text>
                  )}
                </View>
              </View>
              <View style={styles.goPillBtn}>
                <Navigation color="#FFFFFF" size={12} />
                <Text style={styles.goPillText}>Go</Text>
              </View>
            </Pressable>
          )}
          renderSectionHeader={({ section: { title, data } }) => (
            <View style={styles.sectionHeaderWrap}>
              <Text style={styles.sectionHeaderTitle}>{title}</Text>
              <Text style={styles.sectionHeaderCount}>{data.length} TRIPS</Text>
            </View>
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
    paddingBottom: spacing[12],
  },
  eyebrow: {
    ...typography.label,
    color: colors.primary[500],
    letterSpacing: 1.1,
    fontSize: 10,
  },
  headerTitle: {
    ...typography.heading1,
    color: colors.textPrimary,
    marginTop: 2,
  },
  headerSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.error[50],
    borderRadius: radius.full,
  },
  clearText: {
    ...typography.caption,
    color: colors.error[600],
    fontWeight: '700',
    fontSize: 11,
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingVertical: spacing[16],
    marginTop: spacing[4],
    marginBottom: spacing[16],
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    ...typography.title,
    color: colors.textPrimary,
    fontWeight: '800',
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 10,
  },
  statDivider: {
    height: 32,
    width: 1,
    backgroundColor: colors.border,
  },
  listContent: {
    paddingHorizontal: spacing[20],
    paddingBottom: 110,
  },
  sectionHeaderWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing[16],
    marginBottom: spacing[8],
  },
  sectionHeaderTitle: {
    ...typography.label,
    color: colors.textSecondary,
    letterSpacing: 0.8,
    fontSize: 11,
  },
  sectionHeaderCount: {
    ...typography.caption,
    color: colors.primary[600],
    fontWeight: '700',
    fontSize: 10,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing[12],
    marginBottom: spacing[8],
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing[12],
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  avatarBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyInfo: {
    flex: 1,
  },
  historyName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  historyMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
    marginTop: 4,
  },
  historyMetaText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 11,
  },
  goPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary[500],
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  goPillText: {
    ...typography.caption,
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 11,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing[20],
  },
});
