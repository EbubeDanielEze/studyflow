import { getLessonSchemaPlan, getSubjectDefinition, getSubjectTopicTitles, getTopicLessonTitles } from '@/lib/educationEngine';
import { serializeStructuredLessonToText } from '@/lib/lessonContent';
import type { LessonBlockType, LessonDraft, StructuredLessonBlock, StructuredLessonContent, Subject } from '@/types/database';

interface AuthoringInput {
  subject: Subject;
  topic?: string;
  title?: string;
  summary?: string;
}

function resolveTopic(subject: Subject, topic?: string) {
  const topics = getSubjectTopicTitles(subject);
  return topic?.trim() || topics[0] || '';
}

function resolveTitle(subject: Subject, topic: string, title?: string) {
  const lessonTitles = getTopicLessonTitles(subject, topic);
  return title?.trim() || lessonTitles[0] || topic || 'Lesson';
}

function buildDefinitionBlock(title: string, summary: string): StructuredLessonBlock {
  return {
    id: 'foundation',
    type: 'definition',
    title,
    body: summary || `${title} introduces the core idea for this lesson.`,
    callout: null,
  };
}

function buildTemplateBlock(type: LessonBlockType, title: string, topic: string, summary: string): StructuredLessonBlock {
  switch (type) {
    case 'definition':
      return buildDefinitionBlock(title, summary);
    case 'explanation':
      return {
        id: 'explanation',
        type: 'explanation',
        title: 'Explanation',
        body: summary || `${title} is explained here in a direct teaching flow.`,
      };
    case 'notation':
      return {
        id: 'notation',
        type: 'notation',
        title: 'Key Terms',
        entries: [{ symbol: title, meaning: `Main idea in ${topic}.` }],
      };
    case 'diagram':
      return {
        id: 'diagram',
        type: 'diagram',
        title: `${title} Diagram`,
        body: `Use a labelled visual to explain ${title.toLowerCase()}.`,
        labels: [title, topic],
      };
    case 'graph':
      return {
        id: 'graph',
        type: 'graph',
        title: `${title} Graph`,
        body: `Show the educational relationship involved in ${title.toLowerCase()}.`,
        visual_kind: 'cartesian',
        axes: { x: 'Input', y: 'Output' },
        interactions: ['Inspect the relationship'],
        highlights: [`Connect the graph to ${title}.`],
      };
    case 'chart':
      return {
        id: 'chart',
        type: 'chart',
        title: `${title} Chart`,
        body: `Use a chart only if it helps explain ${title.toLowerCase()}.`,
        visual_kind: 'histogram',
        axes: { x: 'Category', y: 'Value' },
        interactions: ['Compare the values'],
        highlights: [`Use the chart to interpret ${title}.`],
      };
    case 'simulation':
      return {
        id: 'simulation',
        type: 'simulation',
        title: `Explore ${title}`,
        body: `Use a meaningful simulation for ${title.toLowerCase()} only when variable interaction matters.`,
        visual_kind: 'motion',
        interactions: ['Change one variable', 'Observe the result'],
        highlights: [`Explain what changes in ${title}.`],
      };
    case 'process':
      return {
        id: 'process',
        type: 'process',
        title: 'How It Works',
        steps: [{ title: 'Step 1', body: `Teach the first clear stage of ${title.toLowerCase()}.` }],
      };
    case 'worked-example':
      return {
        id: 'worked-example',
        type: 'worked-example',
        title: 'Worked Example',
        prompt: `Show a fully solved example for ${title.toLowerCase()}.`,
        steps: [{ title: 'Step 1', body: 'Work through the example clearly.' }],
        result: null,
      };
    case 'case-study':
      return {
        id: 'case-study',
        type: 'case-study',
        title: 'Case Study',
        prompt: `Use a real applied case that explains ${title.toLowerCase()}.`,
        steps: [{ title: 'Context', body: `Set up the case within ${topic}.` }],
        result: null,
      };
    case 'try-it-yourself':
      return {
        id: 'practice',
        type: 'try-it-yourself',
        title: 'Practice',
        prompt: `Give the learner a short task on ${title.toLowerCase()}.`,
        follow_up: null,
        answer_lines: ['Add the expected answer or marking guide here.'],
      };
    case 'key-points':
    default:
      return {
        id: 'key-points',
        type: 'key-points',
        title: 'Key Points',
        points: ['Add the main takeaways for revision.'],
      };
  }
}

export function buildCurriculumStructuredLessonTemplate(input: AuthoringInput): StructuredLessonContent {
  const topic = resolveTopic(input.subject, input.topic);
  const title = resolveTitle(input.subject, topic, input.title);
  const summary = input.summary?.trim() || `${title} in ${topic}.`;
  const schema = getLessonSchemaPlan(input.subject, topic, title);
  const orderedTypes = [...schema.requiredBlocks, ...schema.optionalBlocks.filter((type) => !schema.requiredBlocks.includes(type))];
  const blocks = orderedTypes.map((type) => buildTemplateBlock(type, title, topic, summary));

  return {
    version: 1,
    mode: schema.mode,
    meta: {
      chapter_title: topic,
      chapter_subtitle: summary,
      lesson_label: getSubjectDefinition(input.subject).label,
      lesson_type: schema.lessonType,
      curriculum_path: [input.subject, topic, title],
      supported_interactions: schema.supportedInteractions,
      supported_assessments: schema.supportedAssessments,
    },
    blocks,
  };
}

export function createCurriculumLessonDraft(subject: Subject, topic?: string, title?: string): LessonDraft {
  const resolvedTopic = resolveTopic(subject, topic);
  const resolvedTitle = resolveTitle(subject, resolvedTopic, title);
  const summary = `${resolvedTitle} in ${resolvedTopic}.`;
  const structured_content = buildCurriculumStructuredLessonTemplate({
    subject,
    topic: resolvedTopic,
    title: resolvedTitle,
    summary,
  });

  return {
    subject,
    title: resolvedTitle,
    summary,
    topic: resolvedTopic,
    content: serializeStructuredLessonToText(structured_content),
    content_mode: structured_content.mode,
    structured_content,
    estimated_minutes: 12,
    level: 'foundation',
    is_featured: false,
  };
}

