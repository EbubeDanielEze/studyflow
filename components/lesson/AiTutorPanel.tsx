import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BookOpenCheck, ChevronDown, ChevronUp, GraduationCap, HelpCircle, Send, ShieldCheck, Sparkles, X } from 'lucide-react-native';
import {
  TUTOR_QUICK_PROMPTS,
  buildTutorGreeting,
  buildTutorReply,
  createLearnerMessage,
  formatTutorText,
  type TutorContext,
  type TutorMessage,
} from '@/lib/aiTutor';
import type { LessonTheme } from './design';

interface AiTutorPanelProps {
  theme: LessonTheme;
  context: TutorContext;
  onClose?: () => void;
  fillHeight?: boolean;
}

export function AiTutorPanel({ theme, context, onClose, fillHeight }: AiTutorPanelProps) {
  const [messages, setMessages] = useState<TutorMessage[]>(() => [buildTutorGreeting(context)]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<ScrollView>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMessages([buildTutorGreeting(context)]);
    setRevealed({});
    setThinking(false);
  }, [context]);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const scrollToEnd = useCallback(() => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  }, []);

  const ask = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text || thinking) return;
      setInput('');
      setThinking(true);

      const learnerMessage = createLearnerMessage(text);
      setMessages((prev) => [...prev, learnerMessage]);
      scrollToEnd();

      const askedSoFar = messages.filter((message) => message.role === 'learner').length;
      timerRef.current = setTimeout(() => {
        const reply = buildTutorReply(text, context, askedSoFar);
        setMessages((prev) => [...prev, reply]);
        setThinking(false);
        scrollToEnd();
      }, 420);
    },
    [context, messages, scrollToEnd, thinking],
  );

  const quickPrompts = useMemo(() => TUTOR_QUICK_PROMPTS, []);

  return (
    <View style={[styles.panel, fillHeight && styles.panelFill, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <View style={[styles.headerIcon, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}44` }]}>
          <GraduationCap size={17} color={theme.accent} strokeWidth={2.2} />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>AI Tutor</Text>
          <View style={styles.headerBadgeRow}>
            <ShieldCheck size={11} color={theme.success} strokeWidth={2.4} />
            <Text style={[styles.headerBadge, { color: theme.muted }]}>On-device · built from this lesson</Text>
          </View>
        </View>
        {onClose ? (
          <TouchableOpacity
            style={[styles.closeBtn, { backgroundColor: theme.shellRaised, borderColor: theme.border }]}
            onPress={onClose}
            activeOpacity={0.88}
            accessibilityLabel="Close AI tutor"
          >
            <X size={16} color={theme.text} strokeWidth={2.2} />
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={scrollToEnd}
      >
        {messages.map((message) => (
          <View
            key={message.id}
            style={[
              styles.bubble,
              message.role === 'learner'
                ? [styles.bubbleLearner, { backgroundColor: theme.accentStrong }]
                : [styles.bubbleTutor, { backgroundColor: theme.cardAlt, borderColor: theme.border }],
            ]}
          >
            {message.role === 'tutor' ? (
              <View style={styles.bubbleTutorTag}>
                <Sparkles size={11} color={theme.accent} strokeWidth={2.4} />
                <Text style={[styles.bubbleTutorTagText, { color: theme.accent }]}>Tutor</Text>
              </View>
            ) : null}
            <Text style={[styles.bubbleText, { color: message.role === 'learner' ? '#FFFFFF' : theme.text }]}>
              {formatTutorText(message.text)}
            </Text>

            {message.quiz ? (
              <View style={[styles.quizCard, { backgroundColor: theme.shellRaised, borderColor: `${theme.info}55` }]}>
                <View style={styles.quizHeader}>
                  <HelpCircle size={14} color={theme.info} strokeWidth={2.2} />
                  <Text style={[styles.quizHeaderText, { color: theme.info }]}>Check your understanding</Text>
                </View>
                <Text style={[styles.quizPrompt, { color: theme.text }]}>{formatTutorText(message.quiz.prompt)}</Text>
                {message.quiz.hint ? (
                  <Text style={[styles.quizHint, { color: theme.muted }]}>Hint: {formatTutorText(message.quiz.hint)}</Text>
                ) : null}
                <TouchableOpacity
                  style={[styles.quizRevealBtn, { borderColor: theme.border, backgroundColor: theme.card }]}
                  onPress={() => setRevealed((prev) => ({ ...prev, [message.id]: !prev[message.id] }))}
                  activeOpacity={0.88}
                >
                  <Text style={[styles.quizRevealText, { color: theme.accent }]}>
                    {revealed[message.id] ? 'Hide answer' : 'Reveal answer'}
                  </Text>
                  {revealed[message.id] ? (
                    <ChevronUp size={14} color={theme.accent} strokeWidth={2.2} />
                  ) : (
                    <ChevronDown size={14} color={theme.accent} strokeWidth={2.2} />
                  )}
                </TouchableOpacity>
                {revealed[message.id] ? (
                  <View style={[styles.quizAnswer, { borderTopColor: theme.border }]}>
                    {message.quiz.answerLines.map((line) => (
                      <Text key={line} style={[styles.quizAnswerText, { color: theme.success }]}>
                        {formatTutorText(line)}
                      </Text>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        ))}

        {thinking ? (
          <View style={[styles.bubble, styles.bubbleTutor, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
            <View style={styles.bubbleTutorTag}>
              <Sparkles size={11} color={theme.accent} strokeWidth={2.4} />
              <Text style={[styles.bubbleTutorTagText, { color: theme.accent }]}>Tutor</Text>
            </View>
            <Text style={[styles.thinkingText, { color: theme.muted }]}>Thinking through the lesson…</Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.chipsWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {quickPrompts.map((prompt) => (
            <TouchableOpacity
              key={prompt.id}
              style={[styles.chip, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}33` }]}
              onPress={() => ask(prompt.prompt)}
              activeOpacity={0.88}
            >
              <Text style={[styles.chipText, { color: theme.accent }]}>{prompt.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.composer, { borderTopColor: theme.border, backgroundColor: theme.shell }]}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={`Ask about ${context.lesson.topic}…`}
            placeholderTextColor={theme.muted}
            style={[styles.composerInput, { backgroundColor: theme.cardAlt, borderColor: theme.border, color: theme.text }]}
            onSubmitEditing={() => ask(input)}
            returnKeyType="send"
            multiline={false}
          />
          <TouchableOpacity
            style={[styles.sendBtn, { backgroundColor: theme.accentStrong, opacity: input.trim() && !thinking ? 1 : 0.5 }]}
            onPress={() => ask(input)}
            disabled={!input.trim() || thinking}
            activeOpacity={0.88}
            accessibilityLabel="Send question"
          >
            <Send size={15} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>
        <View style={[styles.honestyRow, { backgroundColor: theme.shell }]}>
          <BookOpenCheck size={11} color={theme.muted} strokeWidth={2.2} />
          <Text style={[styles.honestyText, { color: theme.muted }]}>
            Answers are assembled on your device from this lesson&apos;s content — nothing leaves the app.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderWidth: 1,
    borderRadius: 22,
    overflow: 'hidden',
  },
  panelFill: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  headerBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerBadge: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messages: {
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 140,
    maxHeight: 420,
  },
  messagesContent: {
    padding: 12,
    gap: 10,
  },
  bubble: {
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
    maxWidth: '92%',
  },
  bubbleTutor: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderTopLeftRadius: 6,
  },
  bubbleLearner: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 6,
  },
  bubbleTutorTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bubbleTutorTagText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  bubbleText: {
    fontSize: 13.5,
    lineHeight: 20,
    fontWeight: '500',
  },
  thinkingText: {
    fontSize: 12.5,
    fontStyle: 'italic',
  },
  quizCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    gap: 8,
    marginTop: 2,
  },
  quizHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quizHeaderText: {
    fontSize: 10.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  quizPrompt: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
  quizHint: {
    fontSize: 12,
    lineHeight: 17,
    fontStyle: 'italic',
  },
  quizRevealBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  quizRevealText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  quizAnswer: {
    borderTopWidth: 1,
    paddingTop: 8,
    gap: 4,
  },
  quizAnswerText: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '600',
  },
  chipsWrap: {
    paddingVertical: 8,
  },
  chipsRow: {
    paddingHorizontal: 12,
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 6,
    borderTopWidth: 1,
  },
  composerInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  honestyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  honestyText: {
    fontSize: 10,
    fontWeight: '600',
    flex: 1,
  },
});
