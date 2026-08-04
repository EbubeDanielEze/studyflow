import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Search } from 'lucide-react-native';
import SubjectCard from '@/components/SubjectCard';
import type { Subject, SubjectConfig } from '@/types/database';
import PracticeChip from './PracticeChip';

type SubjectGroup = 'all' | 'core' | 'science' | 'humanities' | 'business' | 'language';

type PracticeSubjectBrowserProps = {
  subjects: SubjectConfig[];
  questionCounts: Record<string, number>;
  onSelectSubject: (subject: Subject) => void;
  colors: {
    card: string;
    cardSoft: string;
    text: string;
    muted: string;
    border: string;
    accent: string;
    accentSoft: string;
  };
};

const SUBJECT_GROUP_LABELS: Record<SubjectGroup, string> = {
  all: 'All',
  core: 'Core',
  science: 'Science',
  humanities: 'Humanities',
  business: 'Business',
  language: 'Language',
};

const SUBJECT_GROUPS: Record<Exclude<SubjectGroup, 'all'>, Subject[]> = {
  core: ['mathematics', 'english'],
  science: ['physics', 'chemistry', 'biology', 'agricultural_science', 'computer_science'],
  humanities: ['geography', 'government', 'civic_education', 'literature', 'christian_religious_studies'],
  business: ['economics', 'commerce', 'accounting'],
  language: ['igbo'],
};

function resolveSubjectGroup(subject: Subject): Exclude<SubjectGroup, 'all'> {
  const groups = Object.entries(SUBJECT_GROUPS) as [Exclude<SubjectGroup, 'all'>, Subject[]][];
  return groups.find(([, subjects]) => subjects.includes(subject))?.[0] ?? 'core';
}

export default function PracticeSubjectBrowser({
  subjects,
  questionCounts,
  onSelectSubject,
  colors,
}: PracticeSubjectBrowserProps) {
  const [query, setQuery] = useState('');
  const [activeGroup, setActiveGroup] = useState<SubjectGroup>('all');

  const normalizedQuery = query.trim().toLowerCase();

  const filteredSubjects = useMemo(() => {
    return subjects.filter((subject) => {
      const matchesGroup = activeGroup === 'all' ? true : resolveSubjectGroup(subject.key) === activeGroup;
      const matchesQuery =
        normalizedQuery.length === 0
          ? true
          : `${subject.label} ${subject.description}`.toLowerCase().includes(normalizedQuery);
      return matchesGroup && matchesQuery;
    });
  }, [activeGroup, normalizedQuery, subjects]);

  const groupedSubjects = useMemo(() => {
    const groups = new Map<Exclude<SubjectGroup, 'all'>, SubjectConfig[]>();
    filteredSubjects.forEach((subject) => {
      const group = resolveSubjectGroup(subject.key);
      groups.set(group, [...(groups.get(group) ?? []), subject]);
    });
    return groups;
  }, [filteredSubjects]);

  const visibleGroups = useMemo(() => {
    if (activeGroup !== 'all') {
      return ([activeGroup] as Exclude<SubjectGroup, 'all'>[]).filter((group) => groupedSubjects.has(group));
    }
    return (Object.keys(SUBJECT_GROUPS) as Exclude<SubjectGroup, 'all'>[]).filter((group) => groupedSubjects.has(group));
  }, [activeGroup, groupedSubjects]);

  const groupOptions = useMemo(() => {
    const presentGroups = new Set(subjects.map((subject) => resolveSubjectGroup(subject.key)));
    return (['all', ...Array.from(presentGroups)] as SubjectGroup[]);
  }, [subjects]);

  return (
    <View style={[styles.panel, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.searchWrap, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
        <Search size={16} color={colors.muted} strokeWidth={2.2} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search subject name or topic area"
          placeholderTextColor={colors.muted}
          style={[styles.searchInput, { color: colors.text }]}
        />
      </View>

      <View style={styles.chipRow}>
        {groupOptions.map((group) => {
          const active = activeGroup === group;
          return (
            <PracticeChip
              key={group}
              label={SUBJECT_GROUP_LABELS[group]}
              active={active}
              onPress={() => setActiveGroup(group)}
              activeBackgroundColor={colors.accentSoft}
              activeBorderColor={colors.accent}
              activeTextColor={colors.accent}
              inactiveBackgroundColor={colors.cardSoft}
              inactiveBorderColor={colors.border}
              inactiveTextColor={colors.text}
            />
          );
        })}
      </View>

      <View style={styles.summaryRow}>
        <Text style={[styles.summaryText, { color: colors.text }]}>
          {filteredSubjects.length} subject{filteredSubjects.length === 1 ? '' : 's'} match this view
        </Text>
        {query ? (
          <TouchableOpacity onPress={() => setQuery('')} activeOpacity={0.82}>
            <Text style={[styles.clearText, { color: colors.accent }]}>Clear search</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {filteredSubjects.length === 0 ? (
        <View style={[styles.emptyState, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No subjects match yet</Text>
          <Text style={[styles.emptyText, { color: colors.muted }]}>
            Adjust the search or switch the subject group to bring more options back into view.
          </Text>
        </View>
      ) : (
        visibleGroups.map((group) => (
          <View key={group} style={styles.groupBlock}>
            <View style={styles.groupHeader}>
              <Text style={[styles.groupTitle, { color: colors.text }]}>{SUBJECT_GROUP_LABELS[group]}</Text>
              <Text style={[styles.groupMeta, { color: colors.muted }]}>
                {groupedSubjects.get(group)?.length ?? 0} subject{(groupedSubjects.get(group)?.length ?? 0) === 1 ? '' : 's'}
              </Text>
            </View>
            <View style={styles.subjectList}>
              {(groupedSubjects.get(group) ?? []).map((subject) => (
                <SubjectCard
                  key={subject.key}
                  subject={subject}
                  questionCount={questionCounts[subject.key]}
                  onPress={() => onSelectSubject(subject.key)}
                />
              ))}
            </View>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 16,
    gap: 14,
  },
  searchWrap: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  summaryText: {
    fontSize: 13,
    fontWeight: '700',
  },
  clearText: {
    fontSize: 12,
    fontWeight: '800',
  },
  emptyState: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 20,
  },
  groupBlock: {
    gap: 10,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  groupTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  groupMeta: {
    fontSize: 12,
    fontWeight: '700',
  },
  subjectList: {
    gap: 8,
  },
});
