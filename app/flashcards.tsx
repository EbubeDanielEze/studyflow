import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, Bookmark, Brain, Layers3, Lightbulb, RotateCcw } from 'lucide-react-native';
import { getAppPreferences, getFlashcardOverview, getFlashcards, toggleFlashcardBookmark } from '@/lib/repository';
import { SUBJECT_KEYS } from '@/types/database';
import type { AppPreferences, Flashcard, FlashcardOverview, Subject } from '@/types/database';

const SUBJECT_ORDER: Subject[] = [...SUBJECT_KEYS];

export default function FlashcardsScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);
  const [overview, setOverview] = useState<FlashcardOverview | null>(null);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [subjectFilter, setSubjectFilter] = useState<Subject | 'all'>('all');
  const [index, setIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);

  const loadData = useCallback(async () => {
    try {
      const [prefs, flashcardOverview, allCards] = await Promise.all([getAppPreferences(), getFlashcardOverview(), getFlashcards()]);
      setPreferences(prefs);
      setOverview(flashcardOverview);
      setCards(allCards);
      setBookmarkedIds(prefs.bookmarked_flashcard_ids ?? []);
    } catch {
      Alert.alert('Flashcards unavailable', 'Your flashcards could not be loaded. Check your connection and try again.');
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  const visibleCards = useMemo(
    () => (subjectFilter === 'all' ? cards : cards.filter((card) => card.subject === subjectFilter)),
    [cards, subjectFilter]
  );

  useEffect(() => {
    setIndex(0);
    setShowAnswer(false);
  }, [subjectFilter]);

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
      }
    : {
        screen: '#EAF0F8',
        card: '#FFFFFF',
        cardSoft: '#F8FAFC',
        text: '#0F172A',
        muted: '#64748B',
        border: '#D9E2EC',
      };

  const current = visibleCards[index] ?? null;
  const isCurrentBookmarked = Boolean(current && bookmarkedIds.includes(current.id));

  const getSubjectLabel = (subject: Subject) =>
    subject.charAt(0).toUpperCase() + subject.slice(1);

  const nextCard = () => {
    if (visibleCards.length === 0) return;
    setShowAnswer(false);
    setIndex((prev) => (prev + 1) % visibleCards.length);
  };

  const previousCard = () => {
    if (visibleCards.length === 0) return;
    setShowAnswer(false);
    setIndex((prev) => (prev - 1 + visibleCards.length) % visibleCards.length);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.screen }]}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#08101F', '#14315E', '#2563EB']} style={styles.hero}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.88}>
            <ArrowLeft size={18} color="#fff" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.eyebrow}>Memory Tool</Text>
          <Text style={styles.title}>Flashcards</Text>
          <Text style={styles.sub}>Train recall quickly by flipping through short prompts and answers offline.</Text>

          <View style={styles.heroStats}>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{overview?.totalCards ?? 0}</Text>
              <Text style={styles.heroStatLabel}>Cards</Text>
            </View>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{overview?.featuredCards.length ?? 0}</Text>
              <Text style={styles.heroStatLabel}>Starter cards</Text>
            </View>
            <View style={styles.heroStatCard}>
              <Text style={styles.heroStatValue}>{subjectFilter === 'all' ? visibleCards.length : overview?.cardsBySubject[subjectFilter] ?? 0}</Text>
              <Text style={styles.heroStatLabel}>Current deck</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.content}>
          <View style={[styles.tipCard, { backgroundColor: colors.card }]}>
            <View style={styles.tipHeader}>
              <View style={styles.tipIcon}>
                <Brain size={18} color="#1D4ED8" strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.tipTitle, { color: colors.text }]}>How to use it well</Text>
                <Text style={[styles.tipText, { color: colors.muted }]}>Say the answer out loud before you flip the card. That gives flashcards real value.</Text>
              </View>
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            <TouchableOpacity
              style={[styles.filterChip, { backgroundColor: subjectFilter === 'all' ? '#1D4ED8' : colors.card, borderColor: subjectFilter === 'all' ? '#1D4ED8' : colors.border }]}
              onPress={() => setSubjectFilter('all')}
              activeOpacity={0.88}
            >
              <Text style={[styles.filterText, { color: subjectFilter === 'all' ? '#fff' : colors.text }]}>All</Text>
            </TouchableOpacity>
            {SUBJECT_ORDER.map((subject) => {
              const active = subjectFilter === subject;
              return (
                <TouchableOpacity
                  key={subject}
                  style={[styles.filterChip, { backgroundColor: active ? '#1D4ED8' : colors.card, borderColor: active ? '#1D4ED8' : colors.border }]}
                  onPress={() => setSubjectFilter(subject)}
                  activeOpacity={0.88}
                >
                  <Text style={[styles.filterText, { color: active ? '#fff' : colors.text }]}>{getSubjectLabel(subject)}</Text>
                  <Text style={[styles.filterCount, { color: active ? 'rgba(255,255,255,0.78)' : colors.muted }]}>{overview?.cardsBySubject[subject] ?? 0}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {current ? (
            <View style={[styles.cardShell, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.cardTop}>
                <Text style={styles.subjectPill}>{getSubjectLabel(current.subject)}</Text>
                <Text style={[styles.cardCounter, { color: colors.muted }]}>
                  {index + 1} / {visibleCards.length}
                </Text>
              </View>

              <View style={styles.promptBlock}>
                <Text style={[styles.sectionLabel, { color: colors.muted }]}>Prompt</Text>
                <Text style={[styles.promptText, { color: colors.text }]}>{current.prompt}</Text>
              </View>

              {current.hint ? (
                <View style={[styles.hintCard, { backgroundColor: colors.cardSoft }]}>
                  <Lightbulb size={16} color="#D97706" strokeWidth={2.2} />
                  <Text style={[styles.hintText, { color: colors.muted }]}>{current.hint}</Text>
                </View>
              ) : null}

              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: isCurrentBookmarked ? '#DBEAFE' : colors.cardSoft, borderColor: colors.border }]}
                onPress={() => {
                  void toggleFlashcardBookmark(current.id).then((next) => {
                    setBookmarkedIds((prev) =>
                      next ? Array.from(new Set([...prev, current.id])) : prev.filter((item) => item !== current.id)
                    );
                  });
                }}
                activeOpacity={0.88}
              >
                <Bookmark size={16} color="#1D4ED8" strokeWidth={2.2} />
                <Text style={styles.saveBtnText}>{isCurrentBookmarked ? 'Saved to Revision Hub' : 'Save this card'}</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.flipBtn} onPress={() => setShowAnswer((prev) => !prev)} activeOpacity={0.88}>
                <Layers3 size={18} color="#0F172A" strokeWidth={2.2} />
                <Text style={styles.flipBtnText}>{showAnswer ? 'Hide answer' : 'Flip card'}</Text>
              </TouchableOpacity>

              {showAnswer ? (
                <View style={[styles.answerBlock, { borderTopColor: colors.border }]}>
                  <Text style={[styles.sectionLabel, { color: colors.muted }]}>Answer</Text>
                  <Text style={[styles.answerText, { color: colors.text }]}>{current.answer}</Text>
                </View>
              ) : null}

              <View style={styles.navigationRow}>
                <TouchableOpacity style={[styles.navBtn, { backgroundColor: colors.cardSoft }]} onPress={previousCard} activeOpacity={0.88}>
                  <RotateCcw size={16} color="#1D4ED8" strokeWidth={2.2} />
                  <Text style={[styles.navBtnText, { color: colors.text }]}>Previous</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.nextBtn} onPress={nextCard} activeOpacity={0.88}>
                  <Text style={styles.nextBtnText}>Next card</Text>
                  <ArrowRight size={16} color="#0F172A" strokeWidth={2.2} />
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No flashcards in this deck yet</Text>
              <Text style={[styles.emptyText, { color: colors.muted }]}>Switch subjects or add more cards later when we expand the content system.</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  hero: { padding: 24, paddingTop: 22, paddingBottom: 28, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  backBtn: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)', marginBottom: 18 },
  eyebrow: { color: '#BFDBFE', fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  title: { color: '#fff', fontSize: 30, fontWeight: '800', marginBottom: 10 },
  sub: { color: 'rgba(255,255,255,0.74)', fontSize: 15, lineHeight: 23, maxWidth: 360 },
  heroStats: { flexDirection: 'row', gap: 10, marginTop: 22 },
  heroStatCard: { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 18, paddingVertical: 14, paddingHorizontal: 12, alignItems: 'center' },
  heroStatValue: { color: '#fff', fontSize: 20, fontWeight: '800', marginBottom: 3 },
  heroStatLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '700' },
  content: { padding: 20, paddingBottom: 34 },
  tipCard: { borderRadius: 22, padding: 18, marginBottom: 18 },
  tipHeader: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  tipIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#DBEAFE' },
  tipTitle: { fontSize: 17, fontWeight: '800', marginBottom: 4 },
  tipText: { fontSize: 14, lineHeight: 22 },
  filterRow: { paddingBottom: 8, gap: 10, marginBottom: 18 },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10 },
  filterText: { fontSize: 13, fontWeight: '800' },
  filterCount: { fontSize: 12, fontWeight: '700' },
  cardShell: { borderWidth: 1, borderRadius: 24, padding: 18 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 },
  subjectPill: { color: '#1D4ED8', backgroundColor: '#DBEAFE', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, overflow: 'hidden', fontSize: 12, fontWeight: '800' },
  cardCounter: { fontSize: 12, fontWeight: '700' },
  promptBlock: { marginBottom: 14 },
  sectionLabel: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8 },
  promptText: { fontSize: 22, fontWeight: '800', lineHeight: 31 },
  hintCard: { flexDirection: 'row', gap: 10, borderRadius: 18, padding: 14, marginBottom: 16 },
  hintText: { flex: 1, fontSize: 13, lineHeight: 20 },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 13,
    marginBottom: 14,
  },
  saveBtnText: { color: '#1D4ED8', fontSize: 14, fontWeight: '800' },
  flipBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#F59E0B', borderRadius: 16, paddingVertical: 14, marginBottom: 16 },
  flipBtnText: { color: '#0F172A', fontSize: 15, fontWeight: '800' },
  answerBlock: { borderTopWidth: 1, paddingTop: 16, marginBottom: 16 },
  answerText: { fontSize: 15, lineHeight: 24 },
  navigationRow: { flexDirection: 'row', gap: 10 },
  navBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16, paddingVertical: 14 },
  navBtnText: { fontSize: 14, fontWeight: '800' },
  nextBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#DBEAFE', borderRadius: 16, paddingVertical: 14 },
  nextBtnText: { color: '#0F172A', fontSize: 14, fontWeight: '800' },
  emptyCard: { borderRadius: 24, padding: 24, alignItems: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '800', marginBottom: 8 },
  emptyText: { fontSize: 14, lineHeight: 22, textAlign: 'center' },
});
