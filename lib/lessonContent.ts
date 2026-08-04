import { getLessonContentMode } from '@/lib/lessonEngine';
import { getLessonVisualPlan } from '@/lib/lessonVisualPolicy';
import { normalizeMojibake } from '@/lib/mathText';
import type {
  Lesson,
  LessonContentMode,
  LessonDraft,
  StructuredLessonBlock,
  StructuredLessonContent,
} from '@/types/database';

type LessonLike = Pick<LessonDraft, 'subject' | 'title' | 'summary' | 'topic' | 'content' | 'content_mode' | 'structured_content'>;

interface ParsedLegacyLesson {
  intro: string[];
  bullets: string[];
  steps: string[];
  examples: string[];
  tips: string[];
  terms: Array<{ symbol: string; meaning: string }>;
}

const INTERNAL_PROCESS_TITLES = new Set(['Learning Flow', 'The Process']);
const INTERNAL_STEP_TITLES = new Set([
  'Build the idea',
  'Work the method',
  'Lock the takeaway',
  'Start from meaning',
  'Trace the logic',
  'Test the idea',
]);

function safeText(value: string | null | undefined, fallback = '') {
  if (typeof value !== 'string') {
    return fallback;
  }
  return normalizeMojibake(value).trim();
}

function toSentenceList(block: string) {
  return normalizeMojibake(block)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function parseLegacyLesson(content: string): ParsedLegacyLesson {
  const lines = toSentenceList(content);
  const stepsIndex = lines.findIndex((line) => /^steps?:/i.test(line));
  const exampleIndex = lines.findIndex((line) => /^examples?:/i.test(line) || /^example:/i.test(line));
  const tipIndex = lines.findIndex((line) => /^(exam tip|practical explanation|key point|tips?):/i.test(line));
  const unitsIndex = lines.findIndex((line) => /^(units|important terms|key formulas|main relation):/i.test(line));

  const introCutoff = [stepsIndex, exampleIndex, tipIndex, unitsIndex].filter((value) => value >= 0).sort((a, b) => a - b)[0] ?? lines.length;
  const intro = lines
    .slice(0, introCutoff)
    .filter((line) => !line.startsWith('-'))
    .slice(0, 3);

  const bullets = lines.filter((line) => line.startsWith('-')).map((line) => line.replace(/^-+\s*/, '').trim());
  const steps = stepsIndex >= 0
    ? lines
        .slice(stepsIndex + 1, exampleIndex >= 0 ? exampleIndex : tipIndex >= 0 ? tipIndex : undefined)
        .filter((line) => /^\d+[.)]/.test(line) || line.startsWith('-'))
    : [];
  const examples = exampleIndex >= 0
    ? lines
        .slice(exampleIndex + 1, tipIndex >= 0 ? tipIndex : undefined)
        .filter((line) => !/^examples?:/i.test(line) && !/^example:/i.test(line))
    : [];
  const tips = tipIndex >= 0
    ? lines
        .slice(tipIndex)
        .map((line) => line.replace(/^(exam tip|practical explanation|key point|tips?):?/i, '').trim())
        .filter(Boolean)
    : [];

  const terms = lines
    .filter((line) => line.includes('=') || line.includes(':'))
    .map((line) => {
      const [symbol, ...rest] = line.split(/=|:/);
      return { symbol: symbol.trim(), meaning: rest.join(':').trim() };
    })
    .filter((entry) => entry.symbol.length > 0 && entry.meaning.length > 0)
    .slice(0, 4);

  return { intro, bullets, steps, examples, tips, terms };
}

function splitStep(step: string, index: number) {
  const cleaned = step.replace(/^\d+[.)]\s*/, '').replace(/^-+\s*/, '').trim();
  const [first, ...rest] = cleaned.split(':');
  if (rest.length > 0) {
    return { title: first.trim() || `Step ${index + 1}`, body: rest.join(':').trim() };
  }
  return { title: `Step ${index + 1}`, body: cleaned };
}

function sanitizeBlockId(id: string, fallback: string) {
  const cleaned = safeText(id, fallback).replace(/[^a-zA-Z0-9-_]/g, '-');
  return cleaned.length > 0 ? cleaned : fallback;
}

function getDefinitionBlockTitle(title: string, mode: LessonContentMode) {
  const resolvedTitle = safeText(title, 'Lesson');
  if (mode === 'numerical') {
    return resolvedTitle;
  }
  return `Meaning of ${resolvedTitle}`;
}

function buildStudentFacingProcessBlock(title: string, topic: string, mode: LessonContentMode): StructuredLessonBlock {
  const resolvedTitle = safeText(title, 'Lesson');
  const resolvedTopic = safeText(topic, 'this topic');
  const loweredTitle = resolvedTitle.toLowerCase();
  const loweredTopic = resolvedTopic.toLowerCase();

  if (loweredTopic.includes('approximations and estimation') || loweredTitle.includes('approximation')) {
    return {
      id: 'process',
      type: 'process',
      title: 'Rounding to Decimal Places',
      steps: [
        { title: 'Step 1', body: 'Decide the decimal place you want to keep.' },
        { title: 'Step 2', body: 'Look at the next digit to the right of that place.' },
        { title: 'Step 3', body: 'If the next digit is 5 or more, increase the kept digit by 1. If it is less than 5, leave the kept digit unchanged.' },
      ],
    };
  }

  if (loweredTitle.includes('decimal places')) {
    return {
      id: 'process',
      type: 'process',
      title: 'How to Round to Decimal Places',
      steps: [
        { title: 'Step 1', body: 'Identify the decimal place required in the question.' },
        { title: 'Step 2', body: 'Check the digit immediately to the right of that place.' },
        { title: 'Step 3', body: 'Round the retained digit up or leave it unchanged, then rewrite the number correctly.' },
      ],
    };
  }

  if (loweredTitle.includes('significant figures')) {
    return {
      id: 'process',
      type: 'process',
      title: 'Using Significant Figures',
      steps: [
        { title: 'Step 1', body: 'Start counting from the first non-zero digit.' },
        { title: 'Step 2', body: 'Stop when you reach the required number of significant figures.' },
        { title: 'Step 3', body: 'Look at the next digit and round the last kept digit when necessary.' },
      ],
    };
  }

  if (loweredTitle.includes('estimation')) {
    return {
      id: 'process',
      type: 'process',
      title: 'Estimating a Result',
      steps: [
        { title: 'Step 1', body: 'Round the numbers to convenient values that are easy to work with mentally.' },
        { title: 'Step 2', body: 'Carry out the simplified calculation.' },
        { title: 'Step 3', body: 'Compare the estimate with the original numbers to judge whether it is reasonable.' },
      ],
    };
  }

  if (mode === 'numerical') {
    return {
      id: 'process',
      type: 'process',
      title: `How to Apply ${resolvedTitle}`,
      steps: [
        { title: 'Step 1', body: 'Read the question carefully and note the values or conditions given.' },
        { title: 'Step 2', body: `Apply the rule or method used in ${resolvedTitle.toLowerCase()}.` },
        { title: 'Step 3', body: 'Check the final answer to make sure it fits the original question.' },
      ],
    };
  }

  if (mode === 'science') {
    return {
      id: 'process',
      type: 'process',
      title: `How ${resolvedTitle} Works`,
      steps: [
        { title: 'Step 1', body: 'Identify the main parts, materials, or conditions involved.' },
        { title: 'Step 2', body: 'Follow the order in which the process or relationship develops.' },
        { title: 'Step 3', body: 'State the result, effect, or observation clearly.' },
      ],
    };
  }

  return {
    id: 'process',
    type: 'process',
    title: 'Main Points',
    steps: [
      { title: 'Meaning', body: `State clearly what ${resolvedTitle.toLowerCase()} means in ${resolvedTopic.toLowerCase()}.` },
      { title: 'Features', body: `Identify the main ideas, rules, or characteristics connected to ${resolvedTitle.toLowerCase()}.` },
      { title: 'Application', body: 'Use a short example, situation, or explanation to show the idea in context.' },
    ],
  };
}

function buildStudentFacingWorkedExampleBlock(title: string, topic: string, mode: LessonContentMode): StructuredLessonBlock {
  const resolvedTitle = safeText(title, 'Lesson');
  const resolvedTopic = safeText(topic, 'this topic');
  const loweredTitle = resolvedTitle.toLowerCase();
  const loweredTopic = resolvedTopic.toLowerCase();

  if (loweredTopic.includes('approximations and estimation') || loweredTitle.includes('approximation')) {
    return {
      id: 'guided-example',
      type: 'worked-example',
      title: 'Worked Example',
      prompt: 'Round 48.726 to 2 decimal places.',
      steps: [
        { title: 'Step 1', body: 'Look at the third decimal digit. In 48.726, the third decimal digit is 6.' },
        { title: 'Step 2', body: 'Since 6 is greater than 5, increase the second decimal digit by 1.' },
        { title: 'Step 3', body: 'Write the answer to 2 decimal places as 48.73.' },
      ],
      result: '48.726 ≈ 48.73',
    };
  }

  if (loweredTitle.includes('decimal places')) {
    return {
      id: 'guided-example',
      type: 'worked-example',
      title: 'Worked Example',
      prompt: 'Round 6.4837 to 3 decimal places.',
      steps: [
        { title: 'Step 1', body: 'Keep the first three decimal digits: 6.483.' },
        { title: 'Step 2', body: 'Look at the next digit, which is 7.' },
        { title: 'Step 3', body: 'Because 7 is greater than 5, increase the third decimal digit by 1.' },
      ],
      result: '6.4837 ≈ 6.484',
    };
  }

  if (loweredTitle.includes('significant figures')) {
    return {
      id: 'guided-example',
      type: 'worked-example',
      title: 'Worked Example',
      prompt: 'Round 0.004763 to 3 significant figures.',
      steps: [
        { title: 'Step 1', body: 'Start counting from the first non-zero digit, which is 4.' },
        { title: 'Step 2', body: 'The first three significant figures are 4, 7, and 6.' },
        { title: 'Step 3', body: 'The next digit is 3, so the 6 stays unchanged.' },
      ],
      result: '0.004763 ≈ 0.00476',
    };
  }

  if (loweredTitle.includes('estimation')) {
    return {
      id: 'guided-example',
      type: 'worked-example',
      title: 'Worked Example',
      prompt: 'Estimate 49.8 × 3.02.',
      steps: [
        { title: 'Step 1', body: 'Round 49.8 to 50 and 3.02 to 3.' },
        { title: 'Step 2', body: 'Multiply the rounded numbers: 50 × 3 = 150.' },
        { title: 'Step 3', body: 'Use 150 as the estimated result because it is close to the exact product.' },
      ],
      result: 'Estimated value ≈ 150',
    };
  }

  return {
    id: 'guided-example',
    type: mode === 'theory' ? 'case-study' : 'worked-example',
    title: mode === 'theory' ? 'Case Study' : 'Worked Example',
    prompt: `Apply ${resolvedTitle.toLowerCase()} to a simple question from ${resolvedTopic.toLowerCase()}.`,
    steps: [
      { title: 'Step 1', body: 'Identify the key information given in the question.' },
      { title: 'Step 2', body: `Use the main rule or method connected to ${resolvedTitle.toLowerCase()}.` },
      { title: 'Step 3', body: 'State the answer clearly and check that it matches the question.' },
    ],
    result: 'The final answer should follow directly from the method used.',
  };
}

export function createStudentFacingProcessBlock(title: string, topic: string, mode: LessonContentMode): StructuredLessonBlock {
  return buildStudentFacingProcessBlock(title, topic, mode);
}

export function createStudentFacingWorkedExampleBlock(title: string, topic: string, mode: LessonContentMode): StructuredLessonBlock {
  return buildStudentFacingWorkedExampleBlock(title, topic, mode);
}

export function getStudentFacingDefinitionTitle(title: string, mode: LessonContentMode) {
  return getDefinitionBlockTitle(title, mode);
}

function sanitizeStructuredBlocks(blocks: StructuredLessonBlock[], title: string, topic: string, mode: LessonContentMode): StructuredLessonBlock[] {
  const resolvedTitle = safeText(title, 'Lesson');
  const resolvedTopic = safeText(topic, 'this topic');
  return blocks.map((block, index) => {
    const baseId = sanitizeBlockId(block.id, `block-${index + 1}`);
    const blockTitle = safeText(block.title, `Section ${index + 1}`);

    if (block.type === 'definition') {
      const normalizedTitle = blockTitle;
      return {
        ...block,
        id: baseId,
        title: normalizedTitle === 'Foundation' || normalizedTitle === 'Start Here' ? getDefinitionBlockTitle(resolvedTitle, mode) : normalizedTitle,
      };
    }

    if (block.type === 'explanation') {
      const normalizedTitle = blockTitle;
      return {
        ...block,
        id: baseId,
        title: normalizedTitle === 'Core Idea' ? 'Explanation' : normalizedTitle,
      };
    }

    if (block.type === 'process') {
      const normalizedTitle = blockTitle;
      const hasInternalSteps = block.steps.some((step) => INTERNAL_STEP_TITLES.has(normalizeMojibake((step.title ?? '').trim())));
      if (INTERNAL_PROCESS_TITLES.has(normalizedTitle) || hasInternalSteps) {
        const replacement = buildStudentFacingProcessBlock(resolvedTitle, resolvedTopic, mode);
        return { ...replacement, id: baseId };
      }
      return { ...block, id: baseId, title: normalizedTitle };
    }

    if (block.type === 'worked-example' || block.type === 'case-study') {
      const normalizedPrompt = safeText(block.prompt);
      if (/^guide the learner/i.test(normalizedPrompt)) {
        const replacement = buildStudentFacingWorkedExampleBlock(resolvedTitle, resolvedTopic, mode);
        return { ...replacement, id: baseId };
      }
      return { ...block, id: baseId, title: blockTitle };
    }

    return {
      ...block,
      id: baseId,
      title: blockTitle,
    };
  });
}

function buildTemplateVisualBlock(mode: LessonContentMode, title: string): StructuredLessonBlock | null {
  const plan = getLessonVisualPlan(title, mode);
  if (!plan) {
    return null;
  }

  if (plan.type === 'diagram') {
    return {
      id: 'visual-model',
      type: 'diagram',
      title: plan.title,
      body: `Use this visual to understand the structure or arrangement inside ${title.toLowerCase()}.`,
      diagram_key: plan.diagram_key ?? '',
      labels: [title],
    };
  }

  return {
    id: 'visual-model',
    type: plan.type,
    title: plan.title,
    body: `Use this visual to understand how ${title.toLowerCase()} behaves or changes.`,
    visual_kind: plan.visual_kind ?? 'cartesian',
    equation: mode === 'numerical' && plan.type === 'graph' ? `${title} relation` : '',
    axes: plan.type === 'graph' || plan.type === 'chart' ? { x: 'input', y: 'response' } : null,
    interactions: plan.type === 'simulation' ? ['adjust one variable', 'compare outcomes'] : ['inspect the pattern'],
    highlights: ['Watch for the pattern', 'Link the visual back to the lesson idea'],
  };
}

function buildLegacyVisualBlock(input: LessonLike, parsed: ParsedLegacyLesson, mode: LessonContentMode): StructuredLessonBlock | null {
  const resolvedTitle = safeText(input.title, 'Lesson');
  const resolvedTopic = safeText(input.topic, 'this topic');
  const resolvedSummary = safeText(input.summary);
  const source = `${input.subject} ${resolvedTopic} ${resolvedTitle} ${resolvedSummary} ${safeText(input.content)}`;
  const labels = [input.title, input.topic, ...parsed.terms.map((entry) => entry.symbol)].filter(Boolean).slice(0, 4);
  const plan = getLessonVisualPlan(source, mode);
  if (!plan) {
    return null;
  }

  if (plan.type === 'diagram') {
    return {
      id: 'visual-model',
      type: 'diagram',
      title: plan.title,
      body:
        parsed.intro[0] ??
        resolvedSummary ??
        `Use the diagram to organize the ideas inside ${resolvedTitle.toLowerCase()}.`,
      diagram_key: plan.diagram_key ?? '',
      labels,
    };
  }

  return {
    id: 'visual-model',
    type: plan.type,
    title: plan.title,
    body: parsed.intro[0] ?? resolvedSummary,
    visual_kind: plan.visual_kind ?? 'cartesian',
    equation: plan.type === 'graph' ? parsed.terms.find((entry) => /[=]/.test(entry.symbol))?.symbol ?? '' : '',
    axes: plan.type === 'graph' || plan.type === 'chart' ? { x: 'input', y: 'response' } : null,
    interactions: plan.type === 'simulation' ? ['step through', 'compare cases'] : ['inspect the pattern'],
    highlights: [...parsed.bullets.slice(0, 1), ...parsed.tips.slice(0, 2)].filter(Boolean),
  };
}

function buildLegacyPracticeBlock(input: LessonLike, parsed: ParsedLegacyLesson, mode: LessonContentMode): StructuredLessonBlock | null {
  if (parsed.examples.length === 0 && parsed.steps.length === 0 && parsed.bullets.length === 0) {
    return null;
  }

  const answerLines =
    parsed.examples.slice(1, 3).length > 0
      ? parsed.examples.slice(1, 3)
      : parsed.steps.slice(0, 2).map((step) => splitStep(step, 0).body).filter(Boolean);

  return {
    id: 'practice-block',
    type: 'try-it-yourself',
    title: mode === 'language' ? 'Practice Prompt' : 'Try It Yourself',
    prompt:
      parsed.examples[0] ??
      `Work through a fresh ${safeText(input.title, 'lesson').toLowerCase()} task using the lesson method.`,
    follow_up:
      parsed.tips[0] ??
      `Explain each step clearly so the reasoning behind ${safeText(input.topic, 'this topic').toLowerCase()} stays visible.`,
    answer_lines: answerLines.length > 0 ? answerLines : ['Outline the method before checking the result.'],
  };
}

export function collectStructuredLessonNotes(content: StructuredLessonContent) {
  return content.blocks.flatMap((block) => {
    switch (block.type) {
      case 'definition':
      case 'explanation':
        return [block.body, block.callout ?? ''].filter(Boolean);
      case 'notation':
        return block.entries.map((entry) => `${entry.symbol} - ${entry.meaning}`);
      case 'diagram':
        return [block.body ?? '', ...(block.labels ?? [])].filter(Boolean);
      case 'graph':
      case 'chart':
      case 'simulation':
        return [block.body ?? '', ...(block.highlights ?? [])].filter(Boolean);
      case 'process':
        return block.steps.map((step) => `${step.title ? `${step.title}: ` : ''}${step.body}`);
      case 'worked-example':
      case 'case-study':
        return [block.prompt, ...block.steps.map((step) => `${step.title ? `${step.title}: ` : ''}${step.body}`), block.result ?? ''].filter(Boolean);
      case 'try-it-yourself':
        return [block.prompt, block.follow_up ?? '', ...(block.answer_lines ?? [])].filter(Boolean);
      case 'key-points':
        return block.points;
      default:
        return [];
    }
  });
}

export function serializeStructuredLessonToText(content: StructuredLessonContent) {
  return collectStructuredLessonNotes(content).join('\n');
}

export function createStructuredLessonTemplate(
  input: Pick<LessonDraft, 'subject' | 'title' | 'summary' | 'topic' | 'content_mode'>
): StructuredLessonContent {
  const mode = input.content_mode ?? getLessonContentMode(input.subject);
  const topic = safeText(input.topic);
  const title = safeText(input.title) || topic || 'Lesson';
  const summary = safeText(input.summary) || `${title} overview`;
  const resolvedTopic = topic || title;

  const blocks: StructuredLessonBlock[] = [
    {
      id: 'foundation',
      type: 'definition',
      title: getDefinitionBlockTitle(title, mode),
      body: summary,
      callout: `Focus on the central idea behind ${title.toLowerCase()} and why it matters in practice.`,
    },
  ];

  if (mode === 'language' || mode === 'theory') {
    blocks.push({
      id: 'core-idea',
      type: 'explanation',
      title: 'Explanation',
      body: `Expand ${title.toLowerCase()} with the principle, context, and interpretation the learner should retain.`,
      callout: 'Keep the explanation precise enough to support revision and application.',
    });
  }

  const templateVisual = buildTemplateVisualBlock(mode, title);
  if (templateVisual) {
    blocks.push(templateVisual);
  }

  blocks.push(
    buildStudentFacingProcessBlock(title, resolvedTopic, mode),
    {
      id: 'revision',
      type: 'key-points',
      title: 'Key Points',
      points: ['Core idea', 'Method or process', 'Final takeaway'],
    }
  );

  return {
    version: 1,
    mode,
    meta: {
      chapter_title: resolvedTopic,
      chapter_subtitle: summary,
    },
    blocks,
  };
}

export function ensureStructuredLessonContent(input: LessonLike): StructuredLessonContent {
  const mode = input.content_mode ?? getLessonContentMode(input.subject);
  const resolvedTitle = safeText(input.title, 'Lesson');
  const resolvedTopic = safeText(input.topic, resolvedTitle || 'this topic');
  const resolvedSummary = safeText(input.summary);

  if (input.structured_content && input.structured_content.blocks.length > 0) {
    return {
      ...input.structured_content,
      mode,
      meta: input.structured_content.meta ?? {
        chapter_title: resolvedTopic,
        chapter_subtitle: resolvedSummary,
      },
      blocks: sanitizeStructuredBlocks(
        input.structured_content.blocks,
        resolvedTitle,
        resolvedTopic,
        mode
      ),
    };
  }

  const parsed = parseLegacyLesson(safeText(input.content));
  const blocks: StructuredLessonBlock[] = [];

  if (parsed.intro[0]) {
    blocks.push({
      id: 'foundation',
      type: 'definition',
      title: getDefinitionBlockTitle(resolvedTitle, mode),
      body: parsed.intro[0],
      callout: parsed.intro[1] ?? resolvedSummary,
    });
  }

  if (parsed.intro.length > 1) {
    blocks.push({
      id: 'core-idea',
      type: 'explanation',
      title: 'Explanation',
      body: parsed.intro.slice(1).join(' '),
    });
  }

  if (parsed.terms.length > 0) {
    blocks.push({
      id: 'notation',
      type: 'notation',
      title: mode === 'language' ? 'Terms and Rules' : 'Important Terms',
      entries: parsed.terms,
    });
  }

  const visualBlock = buildLegacyVisualBlock(input, parsed, mode);
  if (visualBlock) {
    blocks.push(visualBlock);
  }

  if (parsed.steps.length > 0) {
    const processTitle = buildStudentFacingProcessBlock(resolvedTitle, resolvedTopic, mode).title;
    blocks.push({
      id: 'process',
      type: 'process',
      title: processTitle,
      steps: parsed.steps.map(splitStep),
    });
  }

  if (parsed.examples.length > 0) {
    blocks.push({
      id: 'guided-example',
      type: mode === 'theory' ? 'case-study' : 'worked-example',
      title: mode === 'theory' ? 'Case Study' : 'Worked Example',
      prompt: parsed.examples[0],
      steps: parsed.examples.slice(1).map(splitStep),
      result: parsed.tips[0] ?? null,
    });
  }

  const practiceBlock = buildLegacyPracticeBlock(input, parsed, mode);
  if (practiceBlock) {
    blocks.push(practiceBlock);
  }

  if (parsed.bullets.length > 0 || parsed.tips.length > 0) {
    blocks.push({
      id: 'key-points',
      type: 'key-points',
      title: 'Key Points',
      points: [...parsed.bullets, ...parsed.tips].slice(0, 6),
    });
  }

  if (blocks.length === 0) {
    return createStructuredLessonTemplate(input);
  }

  return {
    version: 1,
    mode,
    meta: {
      chapter_title: resolvedTopic,
      chapter_subtitle: resolvedSummary,
    },
    blocks,
  };
}

export function normalizeLessonDraft(input: LessonDraft): LessonDraft {
  const subject = input.subject;
  const title = safeText(input.title);
  const summary = safeText(input.summary);
  const topic = safeText(input.topic);
  const content_mode: LessonContentMode = input.content_mode ?? getLessonContentMode(subject);
  const structured_content = ensureStructuredLessonContent({
    ...input,
    subject,
    title,
    summary,
    topic,
    content_mode,
  });
  const content = safeText(input.content) || serializeStructuredLessonToText(structured_content);

  return {
    ...input,
    subject,
    title,
    summary,
    topic,
    content,
    content_mode,
    structured_content,
    estimated_minutes: Math.max(1, Number(input.estimated_minutes) || 10),
  };
}

export function normalizeLessonRecord(input: Lesson): Lesson {
  const normalizedDraft = normalizeLessonDraft({
    subject: input.subject,
    title: input.title,
    summary: input.summary,
    topic: input.topic,
    content: input.content,
    content_mode: input.content_mode,
    structured_content: input.structured_content ?? null,
    estimated_minutes: input.estimated_minutes,
    level: input.level,
    is_featured: input.is_featured,
  });

  return {
    ...input,
    ...normalizedDraft,
  };
}
