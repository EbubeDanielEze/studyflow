import { View, Text, StyleSheet } from 'react-native';
import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react-native';

interface TimerProps {
  totalSeconds: number;
  onTimeUp: () => void;
  paused?: boolean;
  isDark?: boolean;
}

function formatTime(secondsLeft: number): string {
  const hours = Math.floor(secondsLeft / 3600);
  const minutes = Math.floor((secondsLeft % 3600) / 60);
  const seconds = secondsLeft % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function Timer({ totalSeconds, onTimeUp, paused = false, isDark = false }: TimerProps) {
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);

  useEffect(() => {
    setSecondsLeft(totalSeconds);
  }, [totalSeconds]);

  useEffect(() => {
    if (paused) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [onTimeUp, paused]);

  const isUrgent = secondsLeft <= 60;
  const colors = isDark
    ? {
        bg: '#F8FAFC',
        border: '#D9E2EC',
        text: '#0F172A',
        icon: '#475569',
        subtext: '#64748B',
        urgentBg: '#3A1015',
        urgentBorder: '#EF4444',
        urgentText: '#FCA5A5',
        urgentIcon: '#F87171',
      }
    : {
        bg: '#F8FAFC',
        border: '#E2E8F0',
        text: '#0F172A',
        icon: '#475569',
        subtext: '#64748B',
        urgentBg: '#FEF2F2',
        urgentBorder: '#FCA5A5',
        urgentText: '#DC2626',
        urgentIcon: '#DC2626',
      };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isUrgent ? colors.urgentBg : colors.bg,
          borderColor: isUrgent ? colors.urgentBorder : colors.border,
        },
      ]}
    >
      <Clock size={16} color={isUrgent ? colors.urgentIcon : colors.icon} strokeWidth={2} />
      <View>
        <Text style={[styles.time, { color: isUrgent ? colors.urgentText : colors.text }]}>{formatTime(secondsLeft)}</Text>
        <Text style={[styles.caption, { color: colors.subtext }]}>time left</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  time: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  caption: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
});
