import { useCallback, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, NotebookPen, Save, Trash2 } from 'lucide-react-native';
import { deleteWeakTopicNote, getAppPreferences, getWeakTopicNotes, saveWeakTopicNote } from '@/lib/repository';
import { SUBJECTS, type AppPreferences, type Subject, type WeakTopicNote } from '@/types/database';

export default function WeakNotesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ subject?: string; topic?: string }>();
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [notes, setNotes] = useState<WeakTopicNote[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [subject, setSubject] = useState<Subject>((params.subject as Subject) || 'mathematics');
  const [topic, setTopic] = useState(params.topic ?? '');
  const [title, setTitle] = useState(params.topic ? `${params.topic} recovery note` : '');
  const [body, setBody] = useState('');

  const loadData = useCallback(async () => {
    const currentSubject = (params.subject as Subject) || subject;
    const currentTopic = typeof params.topic === 'string' ? params.topic : undefined;
    const [prefs, topicNotes] = await Promise.all([
      getAppPreferences(),
      getWeakTopicNotes({
        subject: currentSubject,
        topic: currentTopic,
      }),
    ]);
    setPreferences(prefs);
    setNotes(topicNotes);
    if (currentSubject) {
      setSubject(currentSubject);
    }
    if (currentTopic) {
      setTopic(currentTopic);
      setTitle((prev) => prev || `${currentTopic} recovery note`);
    }
  }, [params.subject, params.topic, subject]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  const resolvedTheme =
    preferences?.theme_preference === 'system'
      ? systemScheme === 'dark' ? 'dark' : 'light'
      : preferences?.theme_preference;
  const isDark = resolvedTheme === 'dark';
  const colors = isDark
    ? {
        screen: '#07111F',
        card: '#101A2C',
        cardSoft: '#162235',
        text: '#F8FAFC',
        muted: '#94A3B8',
        border: '#22314A',
        input: '#0F172A',
      }
    : {
        screen: '#EAF0F8',
        card: '#FFFFFF',
        cardSoft: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
        input: '#FFFFFF',
      };

  const subjectLabel = useMemo(
    () => SUBJECTS.find((item) => item.key === subject)?.label ?? subject,
    [subject]
  );

  const resetForm = () => {
    setEditingId(null);
    setTitle(topic ? `${topic} recovery note` : '');
    setBody('');
  };

  const handleSave = async () => {
    if (!topic.trim() || !body.trim()) {
      Alert.alert('Missing note details', 'Add a topic and a note body before saving.');
      return;
    }
    await saveWeakTopicNote({
      id: editingId ?? undefined,
      subject,
      topic,
      title: title.trim() || `${topic} recovery note`,
      body,
    });
    resetForm();
    await loadData();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.88}>
            <ArrowLeft size={18} color="#fff" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.eyebrow}>Weak Topic Notes</Text>
          <Text style={styles.title}>Turn struggles into a study plan</Text>
          <Text style={styles.sub}>
            Save quick notes for topics that keep dragging your score down, then return here before your next focused practice.
          </Text>
        </LinearGradient>

        <View style={styles.content}>
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.headingRow}>
              <NotebookPen size={18} color="#1D4ED8" strokeWidth={2.2} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {editingId ? 'Edit note' : 'New topic note'}
              </Text>
            </View>
            <Text style={[styles.sectionText, { color: colors.muted }]}>
              Build short recovery notes with your mistake pattern, formula reminder, and what to practice next.
            </Text>

            <Text style={[styles.fieldLabel, { color: colors.text }]}>Subject</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subjectRow}>
              {SUBJECTS.map((item) => {
                const active = item.key === subject;
                return (
                  <TouchableOpacity
                    key={item.key}
                    style={[styles.subjectChip, { backgroundColor: active ? '#DBEAFE' : colors.cardSoft, borderColor: active ? '#60A5FA' : colors.border }]}
                    onPress={() => setSubject(item.key)}
                    activeOpacity={0.88}
                  >
                    <Text style={[styles.subjectChipText, { color: active ? '#1D4ED8' : colors.text }]}>{item.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={[styles.fieldLabel, { color: colors.text }]}>Topic</Text>
            <TextInput
              value={topic}
              onChangeText={setTopic}
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
              placeholder="Quadratic equations"
              placeholderTextColor={colors.muted}
            />

            <Text style={[styles.fieldLabel, { color: colors.text }]}>Title</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
              placeholder={`${subjectLabel} note title`}
              placeholderTextColor={colors.muted}
            />

            <Text style={[styles.fieldLabel, { color: colors.text }]}>Note</Text>
            <TextInput
              value={body}
              onChangeText={setBody}
              style={[styles.input, styles.noteInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
              placeholder="What keeps going wrong, what rule to remember, and what to practice next."
              placeholderTextColor={colors.muted}
              multiline
            />

            <View style={styles.actionRow}>
              <TouchableOpacity style={[styles.secondaryBtn, { backgroundColor: colors.cardSoft, borderColor: colors.border }]} onPress={resetForm} activeOpacity={0.88}>
                <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={() => void handleSave()} activeOpacity={0.88}>
                <Save size={16} color="#0F172A" strokeWidth={2.2} />
                <Text style={styles.saveBtnText}>{editingId ? 'Update note' : 'Save note'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.listBlock}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Saved notes for this topic</Text>
            {notes.length > 0 ? (
              notes.map((note) => (
                <View key={note.id} style={[styles.noteCard, { backgroundColor: colors.card }]}>
                  <Text style={[styles.noteTopic, { color: colors.muted }]}>{note.subject} · {note.topic}</Text>
                  <Text style={[styles.noteTitle, { color: colors.text }]}>{note.title}</Text>
                  <Text style={[styles.noteBody, { color: colors.muted }]}>{note.body}</Text>
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={[styles.secondaryBtn, { backgroundColor: colors.cardSoft, borderColor: colors.border }]}
                      onPress={() => {
                        setEditingId(note.id);
                        setSubject(note.subject);
                        setTopic(note.topic);
                        setTitle(note.title);
                        setBody(note.body);
                      }}
                      activeOpacity={0.88}
                    >
                      <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.deleteBtn, { backgroundColor: isDark ? '#3F1D1D' : '#FEE2E2' }]}
                      onPress={() => {
                        void deleteWeakTopicNote(note.id).then(loadData);
                      }}
                      activeOpacity={0.88}
                    >
                      <Trash2 size={16} color={isDark ? '#FCA5A5' : '#B91C1C'} strokeWidth={2.2} />
                      <Text style={[styles.deleteBtnText, { color: isDark ? '#FCA5A5' : '#B91C1C' }]}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            ) : (
              <Text style={[styles.emptyText, { color: colors.muted, backgroundColor: colors.card }]}>
                No note saved for this topic yet. Create one now so your next practice session starts with a sharper reminder.
              </Text>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  hero: { padding: 24, paddingTop: 22, paddingBottom: 28, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginBottom: 18,
  },
  eyebrow: { color: '#BFDBFE', fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  title: { color: '#fff', fontSize: 30, fontWeight: '800', marginBottom: 10 },
  sub: { color: 'rgba(255,255,255,0.74)', fontSize: 15, lineHeight: 23, maxWidth: 380 },
  content: { padding: 20, paddingBottom: 34, gap: 18 },
  card: { borderRadius: 22, padding: 18 },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 10 },
  sectionText: { fontSize: 14, lineHeight: 21, marginBottom: 8 },
  fieldLabel: { fontSize: 13, fontWeight: '700', marginTop: 10, marginBottom: 8 },
  subjectRow: { gap: 10, paddingBottom: 6 },
  subjectChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10 },
  subjectChipText: { fontSize: 12, fontWeight: '800' },
  input: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  noteInput: { minHeight: 120, textAlignVertical: 'top' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  secondaryBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '800' },
  saveBtn: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F59E0B',
    borderRadius: 14,
    paddingVertical: 12,
  },
  saveBtnText: { color: '#0F172A', fontSize: 14, fontWeight: '800' },
  listBlock: { gap: 12 },
  noteCard: { borderRadius: 20, padding: 16 },
  noteTopic: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.7, marginBottom: 8 },
  noteTitle: { fontSize: 16, fontWeight: '800', marginBottom: 6 },
  noteBody: { fontSize: 14, lineHeight: 22 },
  deleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    paddingVertical: 12,
  },
  deleteBtnText: { fontSize: 14, fontWeight: '800' },
  emptyText: { fontSize: 14, lineHeight: 22, borderRadius: 18, padding: 16 },
});
