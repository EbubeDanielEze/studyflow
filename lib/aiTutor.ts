import type {
  DefinitionLessonBlock,
  KeyPointsLessonBlock,
  Lesson,
  NotationLessonBlock,
  ProcessLessonBlock,
  StructuredLessonBlock,
  StructuredLessonContent,
  TryItYourselfLessonBlock,
  VisualLessonBlock,
  WorkedExampleLessonBlock,
} from '@/types/database';
import { formatScientificText } from '@/lib/mathText';

/**
 * StudyFlow AI Tutor (on-device)
 *
 * The tutor is intentionally honest: it does not call a remote AI service.
 * Every answer is assembled from the structured content of the lesson the
 * learner is currently reading, following the StudyFlow teaching philosophy:
 *
 *   foundation -> explanation -> example -> practice -> revision
 *
 * Because the whole engine runs locally it works fully offline and never
 * sends learner data anywhere.
 */

export type TutorRole = 'tutor' | 'learner';

export interface TutorQuiz {
  prompt: string;
  hint?: string | null;
  answerLines: string[];
}

export interface TutorMessage {
  id: string;
  role: TutorRole;
  text: string;
  quiz?: TutorQuiz | null;
}

export interface TutorContext {
  lesson: Lesson;
  content: StructuredLessonContent;
}

export interface TutorQuickPrompt {
  id: string;
  label: string;
  prompt: string;
}

export const TUTOR_QUICK_PROMPTS: TutorQuickPrompt[] = [
  { id: 'explain', label: 'Explain it simply', prompt: 'Explain this lesson simply, from zero.' },
  { id: 'summary', label: 'Summarize', prompt: 'Summarize the key points of this lesson.' },
  { id: 'example', label: 'Worked example', prompt: 'Walk me through a worked example.' },
  { id: 'formula', label: 'Formulas', prompt: 'What formulas or notation should I know?' },
  { id: 'tip', label: 'Exam tip', prompt: 'Give me an exam tip for this topic.' },
  { id: 'quiz', label: 'Quiz me', prompt: 'Quiz me on this lesson.' },
];

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function blocksOfType<T extends StructuredLessonBlock['type']>(content: StructuredLessonContent, ...types: T[]) {
  return content.blocks.filter((block) => (types as string[]).includes(block.type));
}

function splitSentences(text: string): string[] {
  return (text.match(/[^.!?]+[.!?]?/g) ?? []).map((part) => part.trim()).filter(Boolean);
}

function firstSentence(text: string) {
  const sentences = splitSentences(text);
  return sentences.length > 0 ? sentences[0] : text.trim();
}

function sentenceJoin(lines: string[], max = 3) {
  return lines
    .filter(Boolean)
    .slice(0, max)
    .map((line) => (line.trim().endsWith('.') || line.trim().endsWith('!') || line.trim().endsWith('?') ? line.trim() : `${line.trim()}.`))
    .join(' ');
}

type TutorIntent =
  | 'greeting'
  | 'summary'
  | 'explain'
  | 'example'
  | 'formula'
  | 'tip'
  | 'quiz'
  | 'define'
  | 'fallback';

function detectIntent(raw: string): TutorIntent {
  const input = raw.toLowerCase();
  if (/\b(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(input) && input.length < 40) {
    return 'greeting';
  }
  if (/(quiz|test me|check my understanding|ask me a question|practice question)/.test(input)) {
    return 'quiz';
  }
  if (/(summar|recap|key point|main point|overview|in short|tl;dr)/.test(input)) {
    return 'summary';
  }
  if (/(formula|equation|notation|symbol|unit of|what is the si unit)/.test(input)) {
    return 'formula';
  }
  if (/\b(exam tip|exams?|waec|jamb|trick|remember|common mistakes?|how to pass)\b/.test(input)) {
    return 'tip';
  }
  if (/(example|worked|solve|walk me|show me how|demonstrate)/.test(input)) {
    return 'example';
  }
  if (/(what is|what are|define|definition|meaning of|mean by)/.test(input)) {
    return 'define';
  }
  if (/(explain|understand|confus|simple|simply|easier|break down|from zero|from scratch|why|how does|how do)/.test(input)) {
    return 'explain';
  }
  return 'fallback';
}

function buildGreeting(ctx: TutorContext): string {
  const title = ctx.lesson.title || ctx.lesson.topic;
  return [
    `I'm your StudyFlow tutor for "${title}".`,
    `Everything I tell you comes straight from this lesson, so it always matches what you are reading.`,
    `Ask me to explain the idea simply, give a worked example, list the formulas, share an exam tip, or quiz you.`,
  ].join(' ');
}

function buildDefine(ctx: TutorContext, raw: string): string {
  const definitions = blocksOfType(ctx.content, 'definition') as DefinitionLessonBlock[];
  const input = raw.toLowerCase();

  const keywordHit = definitions.find((block) => {
    const title = block.title.toLowerCase();
    return input.split(/[^a-z]+/).some((word) => word.length > 3 && title.includes(word));
  });
  const block = keywordHit ?? definitions[0];

  if (block) {
    const lines = [`${block.title}: ${firstSentence(block.body)}`];
    if (block.callout) {
      lines.push(`Worth remembering: ${firstSentence(block.callout)}`);
    }
    return lines.join('\n\n');
  }

  return `This lesson does not open with a formal definition, so start with the summary: ${firstSentence(ctx.lesson.summary)}`;
}

function buildExplain(ctx: TutorContext): string {
  const definitions = blocksOfType(ctx.content, 'definition') as DefinitionLessonBlock[];
  const explanations = blocksOfType(ctx.content, 'explanation') as DefinitionLessonBlock[];
  const processes = blocksOfType(ctx.content, 'process') as ProcessLessonBlock[];

  const lines: string[] = [];
  if (definitions[0]) {
    lines.push(`Start here: ${sentenceJoin(splitSentences(definitions[0].body), 2)}`);
  }
  if (explanations[0]) {
    lines.push(sentenceJoin(splitSentences(explanations[0].body), 2));
  }
  if (processes[0] && processes[0].steps.length > 0) {
    const steps = processes[0].steps
      .slice(0, 4)
      .map((step, index) => `${index + 1}. ${step.title ? `${step.title} — ` : ''}${firstSentence(step.body)}`)
      .join('\n');
    lines.push(`The method in short:\n${steps}`);
  }
  lines.push(
    `If that still feels heavy, focus on the first idea only, then tap "Quiz me" — small wins build the full picture.`,
  );
  return lines.join('\n\n');
}

function buildSummary(ctx: TutorContext): string {
  const keyPoints = blocksOfType(ctx.content, 'key-points') as KeyPointsLessonBlock[];
  const points = keyPoints.flatMap((block) => block.points).filter(Boolean);

  if (points.length > 0) {
    return [
      `Here is ${ctx.lesson.title} compressed into what you must walk away with:`,
      ...points.slice(0, 5).map((point) => `• ${point}`),
    ].join('\n');
  }

  const notations = blocksOfType(ctx.content, 'notation') as NotationLessonBlock[];
  const symbols = notations.flatMap((block) => block.entries.map((entry) => `${entry.symbol} — ${entry.meaning}`));
  const definitions = blocksOfType(ctx.content, 'definition') as DefinitionLessonBlock[];
  const lines = [
    ...(definitions[0] ? [firstSentence(definitions[0].body)] : [firstSentence(ctx.lesson.summary)]),
    ...symbols.slice(0, 3),
  ];
  return [`The essentials of this lesson:`, ...lines.map((line) => `• ${line}`)].join('\n');
}

function buildExample(ctx: TutorContext, asked: number): string {
  const examples = blocksOfType(ctx.content, 'worked-example', 'case-study') as WorkedExampleLessonBlock[];
  if (examples.length === 0) {
    const processes = blocksOfType(ctx.content, 'process') as ProcessLessonBlock[];
    if (processes[0]) {
      const steps = processes[0].steps
        .slice(0, 4)
        .map((step, index) => `${index + 1}. ${step.title ? `${step.title}: ` : ''}${firstSentence(step.body)}`)
        .join('\n');
      return `This lesson has no full worked example, but the method runs like this:\n${steps}`;
    }
    return 'This lesson is concept-only, so there is no worked example yet. Try "Explain it simply" or "Quiz me" instead.';
  }

  const block = examples[asked % examples.length];
  const steps = block.steps
    .slice(0, 5)
    .map((step, index) => `${index + 1}. ${step.title ? `${step.title}: ` : ''}${step.body}`)
    .join('\n');
  const result = block.result ? `\n\nAnswer: ${block.result}` : '';
  return `Worked example — ${block.title}\n\n${block.prompt}\n\n${steps}${result}`;
}

function buildFormulas(ctx: TutorContext): string {
  const notations = blocksOfType(ctx.content, 'notation') as NotationLessonBlock[];
  const entries = notations.flatMap((block) => block.entries);
  const visuals = blocksOfType(ctx.content, 'graph', 'chart', 'simulation') as VisualLessonBlock[];
  const equations = visuals.map((block) => block.equation).filter(Boolean) as string[];

  if (entries.length === 0 && equations.length === 0) {
    return 'This lesson does not rely on formal notation — it is mostly ideas and reasoning. Ask me for a summary or a worked example instead.';
  }

  const lines = entries.slice(0, 8).map((entry) => `• ${entry.symbol} — ${entry.meaning}`);
  if (equations.length > 0) {
    lines.push(...equations.slice(0, 3).map((equation) => `• ${equation}`));
  }
  return [`The notation system for ${ctx.lesson.topic}:`, ...lines, '', 'Write each symbol with its unit every time you use it — examiners award marks for that.'].join('\n');
}

function buildTip(ctx: TutorContext, asked: number): string {
  const callouts = ctx.content.blocks
    .map((block) => ('callout' in block ? block.callout : null))
    .filter(Boolean) as string[];
  const tryBlocks = blocksOfType(ctx.content, 'try-it-yourself') as TryItYourselfLessonBlock[];
  const followUps = tryBlocks.map((block) => block.follow_up).filter(Boolean) as string[];

  const pool = [...followUps, ...callouts];
  const generic = [
    `In exam questions on ${ctx.lesson.topic}, state the formula first, then substitute values with units, then compute. That order earns method marks even when arithmetic slips.`,
    `When a question on ${ctx.lesson.topic} looks unfamiliar, rewrite it in your own words and match it to one of the key points from this lesson — it is almost always one of them in disguise.`,
  ];

  if (pool.length > 0) {
    const tip = pool[asked % pool.length];
    return `Exam tip: ${tip}\n\n(Ask again for another angle on this topic.)`;
  }
  return `Exam tip: ${generic[asked % generic.length]}`;
}

function buildQuiz(ctx: TutorContext, asked: number): TutorQuiz {
  const tryBlocks = blocksOfType(ctx.content, 'try-it-yourself') as TryItYourselfLessonBlock[];
  if (tryBlocks.length > 0) {
    const block = tryBlocks[asked % tryBlocks.length];
    return {
      prompt: block.prompt,
      hint: block.follow_up ?? null,
      answerLines: (block.answer_lines ?? []).filter(Boolean),
    };
  }

  const keyPoints = blocksOfType(ctx.content, 'key-points') as KeyPointsLessonBlock[];
  const points = keyPoints.flatMap((block) => block.points).filter(Boolean);
  if (points.length > 0) {
    const point = points[asked % points.length];
    return {
      prompt: `Without scrolling back, complete this key idea from the lesson: "${firstSentence(point)}" — explain it in your own words, then check yourself.`,
      hint: 'Say it out loud before revealing the answer.',
      answerLines: [point],
    };
  }

  return {
    prompt: `In your own words, what is the central idea of ${ctx.lesson.title}?`,
    hint: 'Two or three sentences is enough.',
    answerLines: [ctx.lesson.summary],
  };
}

export function buildTutorGreeting(ctx: TutorContext): TutorMessage {
  return { id: createId('tutor'), role: 'tutor', text: buildGreeting(ctx) };
}

export function buildTutorReply(rawInput: string, ctx: TutorContext, askedSoFar: number): TutorMessage {
  const intent = detectIntent(rawInput);
  const slot = Math.max(0, askedSoFar);

  switch (intent) {
    case 'greeting':
      return { id: createId('tutor'), role: 'tutor', text: buildGreeting(ctx) };
    case 'define':
      return { id: createId('tutor'), role: 'tutor', text: buildDefine(ctx, rawInput) };
    case 'explain':
      return { id: createId('tutor'), role: 'tutor', text: buildExplain(ctx) };
    case 'summary':
      return { id: createId('tutor'), role: 'tutor', text: buildSummary(ctx) };
    case 'example':
      return { id: createId('tutor'), role: 'tutor', text: buildExample(ctx, slot) };
    case 'formula':
      return { id: createId('tutor'), role: 'tutor', text: buildFormulas(ctx) };
    case 'tip':
      return { id: createId('tutor'), role: 'tutor', text: buildTip(ctx, slot) };
    case 'quiz':
      return {
        id: createId('tutor'),
        role: 'tutor',
        text: 'Try this — attempt it before revealing the answer:',
        quiz: buildQuiz(ctx, slot),
      };
    case 'fallback':
    default:
      return {
        id: createId('tutor'),
        role: 'tutor',
        text:
          `I am strongest on "${ctx.lesson.title}" itself. Try asking:\n` +
          `• "Explain it simply" — rebuild the idea from zero\n` +
          `• "Worked example" — watch the method in action\n` +
          `• "Quiz me" — check whether it stuck\n` +
          `Or ask "what is <term>" for any term in this lesson.`,
      };
  }
}

export function createLearnerMessage(text: string): TutorMessage {
  return { id: createId('learner'), role: 'learner', text };
}

export function formatTutorText(text: string) {
  return formatScientificText(text);
}
