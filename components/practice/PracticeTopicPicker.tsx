import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react-native';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

type PracticeTopicPickerColors = {
  card: string;
  cardSoft: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  accentSoft: string;
};

type PracticeTopicPickerProps = {
  topics: string[];
  selectedTopics: string[];
  onToggleTopic: (topic: string) => void;
  onClearTopics: () => void;
  colors: PracticeTopicPickerColors;
};

const DEFAULT_VISIBLE_LIMIT = 18;

export default function PracticeTopicPicker({
  topics,
  selectedTopics,
  onToggleTopic,
  onClearTopics,
  colors,
}: PracticeTopicPickerProps) {
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  const normalizedQuery = query.trim().toLowerCase();
  const selectedSet = useMemo(() => new Set(selectedTopics), [selectedTopics]);
  const filteredTopics = useMemo(
    () =>
      normalizedQuery
        ? topics.filter((topic) => topic.toLowerCase().includes(normalizedQuery))
        : topics,
    [normalizedQuery, topics]
  );
  const availableFilteredTopics = useMemo(
    () => filteredTopics.filter((topic) => !selectedSet.has(topic)),
    [filteredTopics, selectedSet]
  );
  const visibleTopics = showAll || normalizedQuery
    ? availableFilteredTopics
    : availableFilteredTopics.slice(0, DEFAULT_VISIBLE_LIMIT);
  const hiddenCount = Math.max(0, availableFilteredTopics.length - visibleTopics.length);

  if (topics.length === 0) {
    return (
      <View style={[styles.emptyPanel, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>No topics available yet</Text>
        <Text style={[styles.emptyText, { color: colors.muted }]}>Select one or more subjects to load topics for this filter.</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <View style={[styles.searchBox, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
        <Search size={16} color={colors.muted} strokeWidth={2.2} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search topics"
          placeholderTextColor={colors.muted}
          style={[styles.searchInput, { color: colors.text }]}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {query ? (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={() => setQuery('')}
            accessibilityRole="button"
            accessibilityLabel="Clear topic search"
          >
            <X size={16} color={colors.muted} strokeWidth={2.2} />
          </TouchableOpacity>
        ) : null}
      </View>

      {selectedTopics.length > 0 ? (
        <View style={styles.selectedPanel}>
          <View style={styles.selectedHeader}>
            <Text style={[styles.selectedLabel, { color: colors.muted }]}>{selectedTopics.length} selected</Text>
            <TouchableOpacity
              style={[styles.clearSelectionButton, { borderColor: colors.border }]}
              onPress={onClearTopics}
              activeOpacity={0.82}
              accessibilityRole="button"
              accessibilityLabel="Clear selected topics"
            >
              <Text style={[styles.clearSelectionText, { color: colors.muted }]}>Clear</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.topicGrid}>
            {selectedTopics.map((topic) => (
              <TouchableOpacity
                key={topic}
                style={[styles.topicChip, styles.topicChipActive, { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}
                onPress={() => onToggleTopic(topic)}
                activeOpacity={0.82}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${topic}`}
              >
                <Text style={[styles.topicChipText, { color: colors.accent }]} numberOfLines={1}>
                  {topic}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.topicGrid}>
        {visibleTopics.length > 0 ? (
          visibleTopics.map((topic) => {
            const active = selectedSet.has(topic);
            return (
              <TouchableOpacity
                key={topic}
                style={[
                  styles.topicChip,
                  {
                    backgroundColor: active ? colors.accentSoft : colors.cardSoft,
                    borderColor: active ? colors.accent : colors.border,
                  },
                ]}
                onPress={() => onToggleTopic(topic)}
                activeOpacity={0.82}
                accessibilityRole="button"
                accessibilityLabel={`Select ${topic}`}
              >
                <Text style={[styles.topicChipText, { color: active ? colors.accent : colors.text }]} numberOfLines={1}>
                  {topic}
                </Text>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={[styles.emptyPanel, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No matching topics</Text>
            <Text style={[styles.emptyText, { color: colors.muted }]}>Try a broader search term or clear the topic search.</Text>
          </View>
        )}
      </View>

      {hiddenCount > 0 ? (
        <TouchableOpacity
          style={[styles.showMoreButton, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}
          onPress={() => setShowAll((current) => !current)}
          activeOpacity={0.82}
        >
          <Text style={[styles.showMoreText, { color: colors.text }]}>{showAll ? 'Show fewer topics' : `Show ${hiddenCount} more topics`}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 12,
  },
  searchBox: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    fontWeight: '700',
    paddingVertical: 10,
  },
  clearButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedPanel: {
    gap: 8,
  },
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  selectedLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  clearSelectionButton: {
    minHeight: 32,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearSelectionText: {
    fontSize: 11,
    fontWeight: '800',
  },
  topicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  topicChip: {
    maxWidth: '100%',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  topicChipActive: {
    paddingRight: 12,
  },
  topicChipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  showMoreButton: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  showMoreText: {
    fontSize: 12,
    fontWeight: '800',
  },
  emptyPanel: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  emptyTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  emptyText: {
    fontSize: 12,
    lineHeight: 18,
  },
});
