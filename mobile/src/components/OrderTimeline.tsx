import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ACTIVE_TRACKING_STEPS, COLORS } from '../theme/theme';
import { OrderStatus, StatusHistoryEntry } from '../types';

interface OrderTimelineProps {
  currentStatus: OrderStatus;
  statusHistory: StatusHistoryEntry[];
}

export function OrderTimeline({ currentStatus, statusHistory }: OrderTimelineProps) {
  const historyMap = new Map<string, StatusHistoryEntry>();
  for (const entry of statusHistory) {
    historyMap.set(entry.status, entry);
  }

  if (currentStatus === 'Cancelled') {
    const cancelEntry = historyMap.get('Cancelled');
    return (
      <View style={styles.cancelledCard}>
        <View style={styles.cancelledHeader}>
          <Ionicons name="close-circle" size={24} color={COLORS.danger} />
          <Text style={styles.cancelledTitle}>Order Cancelled</Text>
        </View>
        {cancelEntry?.note ? (
          <Text style={styles.cancelledNote}>{cancelEntry.note}</Text>
        ) : null}
        {cancelEntry?.timestamp ? (
          <Text style={styles.timestamp}>
            {new Date(cancelEntry.timestamp).toLocaleString()}
          </Text>
        ) : null}
      </View>
    );
  }

  const currentIdx = ACTIVE_TRACKING_STEPS.indexOf(
    currentStatus as (typeof ACTIVE_TRACKING_STEPS)[number]
  );

  return (
    <View style={styles.container}>
      {ACTIVE_TRACKING_STEPS.map((step, index) => {
        const completed = index <= currentIdx;
        const isCurrent = index === currentIdx;
        const isLast = index === ACTIVE_TRACKING_STEPS.length - 1;
        const entry = historyMap.get(step);

        return (
          <View key={step} style={styles.row}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  completed ? styles.dotActive : styles.dotInactive,
                  isCurrent && styles.dotCurrent,
                ]}
              >
                {completed ? (
                  <Ionicons
                    name={step === 'Delivered' ? 'checkmark-done' : 'checkmark'}
                    size={13}
                    color="#FFFFFF"
                  />
                ) : (
                  <Text style={styles.stepNum}>{index + 1}</Text>
                )}
              </View>
              {!isLast ? (
                <View
                  style={[
                    styles.line,
                    index < currentIdx ? styles.lineActive : styles.lineInactive,
                  ]}
                />
              ) : null}
            </View>

            <View style={styles.content}>
              <Text
                style={[
                  styles.stepTitle,
                  completed ? styles.stepTitleActive : styles.stepTitleInactive,
                ]}
              >
                {step}
              </Text>
              {entry?.note ? (
                <Text style={styles.note}>{entry.note}</Text>
              ) : (
                <Text style={styles.pendingHint}>
                  {completed ? 'Completed' : 'Pending'}
                </Text>
              )}
              {entry?.timestamp ? (
                <Text style={styles.timestamp}>
                  {new Date(entry.timestamp).toLocaleString()}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 4,
  },
  row: {
    flexDirection: 'row',
    minHeight: 62,
  },
  rail: {
    width: 30,
    alignItems: 'center',
  },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotActive: {
    backgroundColor: COLORS.primary,
  },
  dotCurrent: {
    borderWidth: 3,
    borderColor: '#A7DFC0',
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  dotInactive: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  stepNum: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  line: {
    width: 2,
    flex: 1,
    marginVertical: 3,
  },
  lineActive: {
    backgroundColor: COLORS.primary,
  },
  lineInactive: {
    backgroundColor: COLORS.border,
  },
  content: {
    flex: 1,
    paddingLeft: 10,
    paddingBottom: 14,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  stepTitleActive: {
    color: COLORS.text,
  },
  stepTitleInactive: {
    color: COLORS.textMuted,
  },
  note: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  pendingHint: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  timestamp: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 3,
  },
  cancelledCard: {
    backgroundColor: COLORS.dangerBg,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  cancelledHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cancelledTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.danger,
  },
  cancelledNote: {
    fontSize: 13,
    color: '#7F1D1D',
    marginTop: 6,
  },
});
