import { getChapterSubtopics } from '@/lib/catalogLessons';
import { SUBJECTS, SUBJECT_TOPIC_CATALOG } from '@/types/database';
import type { LessonBlockType, LessonContentMode, Subject } from '@/types/database';

export type CurriculumNodeType = 'subject' | 'module' | 'topic' | 'lesson';

export type LessonType =
  | 'concept'
  | 'worked-example'
  | 'visual'
  | 'graph'
  | 'timeline'
  | 'coding';

export type InteractionType =
  | 'reading-flow'
  | 'step-reveal'
  | 'worked-solution'
  | 'diagram-inspect'
  | 'graph-explore'
  | 'simulation-control'
  | 'table-analysis'
  | 'timeline-scrub'
  | 'code-trace'
  | 'checkpoint';

export type AssessmentType =
  | 'practice'
  | 'quiz'
  | 'exam'
  | 'reflection'
  | 'coding-challenge'
  | 'simulation-check';

export interface InteractionDefinition {
  key: InteractionType;
  label: string;
  description: string;
}

export interface AssessmentDefinition {
  key: AssessmentType;
  label: string;
  description: string;
}

export interface LessonTypeDefinition {
  key: LessonType;
  label: string;
  description: string;
  requiredBlocks: LessonBlockType[];
  optionalBlocks: LessonBlockType[];
  interactions: InteractionType[];
  assessments: AssessmentType[];
}

export interface SubjectLearningDefinition {
  subject: Subject;
  label: string;
  mode: LessonContentMode;
  family: 'stem' | 'science' | 'language' | 'humanities' | 'commercial' | 'faith';
  defaultLessonType: LessonType;
  supportedLessonTypes: LessonType[];
}

export interface LessonSchemaPlan {
  mode: LessonContentMode;
  lessonType: LessonType;
  requiredBlocks: LessonBlockType[];
  optionalBlocks: LessonBlockType[];
  supportedInteractions: InteractionType[];
  supportedAssessments: AssessmentType[];
}

export interface CurriculumNode {
  id: string;
  type: CurriculumNodeType;
  title: string;
  subject: Subject;
  path: string[];
  mode: LessonContentMode;
  lessonType?: LessonType;
  children?: CurriculumNode[];
  schema?: LessonSchemaPlan;
}

export interface EducationEngineSnapshot {
  subjects: SubjectLearningDefinition[];
  lessonTypes: LessonTypeDefinition[];
  interactions: InteractionDefinition[];
  assessments: AssessmentDefinition[];
  curriculum: CurriculumNode[];
}

const GRAPH_VISUAL_KEYWORDS = [
  'graph',
  'graphs',
  'equation',
  'function',
  'functions',
  'statistics',
  'histogram',
  'probability',
  'motion',
  'velocity',
  'acceleration',
  'waves',
  'trajectory',
  'projectile',
  'coordinate',
  'coordinates',
  'geometry',
  'measurement',
  'measurements',
  'data',
  'rate',
  'rates',
  'reaction rate',
  'population',
  'algorithm',
  'algorithms',
  'flowchart',
  'network',
  'circuit',
  'circuits',
  'bearing',
  'bearings',
  'distance',
  'distances',
  'calculus',
  'trigonometry',
  'variation',
  'sequence',
  'series',
  'map',
  'maps',
  'climate',
];

const TIMELINE_KEYWORDS = [
  'history',
  'period',
  'development',
  'evolution',
  'era',
  'leadership',
  'early church',
  'transition',
  'timeline',
  'chronology',
];

const CODING_KEYWORDS = [
  'algorithm',
  'algorithms',
  'programming',
  'program',
  'code',
  'coding',
  'flowchart',
  'html',
  'database',
  'network',
  'computer',
];

const VISUAL_KEYWORDS = [
  'diagram',
  'cell',
  'photosynthesis',
  'map',
  'soil profile',
  'bonding',
  'structure',
  'circuit',
  'machine',
  'atom',
  'wave',
  'drawing',
  'organ',
  'organism',
];

const WORKED_EXAMPLE_SUBJECTS: Subject[] = [
  'mathematics',
  'physics',
  'chemistry',
  'accounting',
  'economics',
  'commerce',
];

const SUBJECT_DEFINITIONS: Record<Subject, SubjectLearningDefinition> = {
  mathematics: {
    subject: 'mathematics',
    label: 'Mathematics',
    mode: 'numerical',
    family: 'stem',
    defaultLessonType: 'worked-example',
    supportedLessonTypes: ['concept', 'worked-example', 'graph'],
  },
  english: {
    subject: 'english',
    label: 'English',
    mode: 'language',
    family: 'language',
    defaultLessonType: 'concept',
    supportedLessonTypes: ['concept', 'worked-example', 'timeline'],
  },
  igbo: {
    subject: 'igbo',
    label: 'Igbo',
    mode: 'language',
    family: 'language',
    defaultLessonType: 'concept',
    supportedLessonTypes: ['concept', 'worked-example', 'timeline'],
  },
  computer_science: {
    subject: 'computer_science',
    label: 'Computer Science',
    mode: 'numerical',
    family: 'stem',
    defaultLessonType: 'coding',
    supportedLessonTypes: ['concept', 'worked-example', 'graph', 'coding', 'visual'],
  },
  physics: {
    subject: 'physics',
    label: 'Physics',
    mode: 'numerical',
    family: 'science',
    defaultLessonType: 'worked-example',
    supportedLessonTypes: ['concept', 'worked-example', 'graph', 'visual'],
  },
  chemistry: {
    subject: 'chemistry',
    label: 'Chemistry',
    mode: 'numerical',
    family: 'science',
    defaultLessonType: 'concept',
    supportedLessonTypes: ['concept', 'worked-example', 'graph', 'visual'],
  },
  biology: {
    subject: 'biology',
    label: 'Biology',
    mode: 'science',
    family: 'science',
    defaultLessonType: 'concept',
    supportedLessonTypes: ['concept', 'visual', 'timeline'],
  },
  agricultural_science: {
    subject: 'agricultural_science',
    label: 'Agricultural Science',
    mode: 'science',
    family: 'science',
    defaultLessonType: 'concept',
    supportedLessonTypes: ['concept', 'visual', 'timeline'],
  },
  economics: {
    subject: 'economics',
    label: 'Economics',
    mode: 'theory',
    family: 'commercial',
    defaultLessonType: 'concept',
    supportedLessonTypes: ['concept', 'worked-example', 'graph', 'timeline'],
  },
  geography: {
    subject: 'geography',
    label: 'Geography',
    mode: 'science',
    family: 'humanities',
    defaultLessonType: 'concept',
    supportedLessonTypes: ['concept', 'visual', 'graph', 'timeline'],
  },
  government: {
    subject: 'government',
    label: 'Government',
    mode: 'theory',
    family: 'humanities',
    defaultLessonType: 'concept',
    supportedLessonTypes: ['concept', 'timeline'],
  },
  civic_education: {
    subject: 'civic_education',
    label: 'Civic Education',
    mode: 'theory',
    family: 'humanities',
    defaultLessonType: 'concept',
    supportedLessonTypes: ['concept', 'timeline'],
  },
  literature: {
    subject: 'literature',
    label: 'Literature',
    mode: 'language',
    family: 'humanities',
    defaultLessonType: 'concept',
    supportedLessonTypes: ['concept', 'timeline'],
  },
  commerce: {
    subject: 'commerce',
    label: 'Commerce',
    mode: 'theory',
    family: 'commercial',
    defaultLessonType: 'concept',
    supportedLessonTypes: ['concept', 'worked-example', 'timeline'],
  },
  accounting: {
    subject: 'accounting',
    label: 'Accounting',
    mode: 'numerical',
    family: 'commercial',
    defaultLessonType: 'worked-example',
    supportedLessonTypes: ['concept', 'worked-example', 'visual'],
  },
  christian_religious_studies: {
    subject: 'christian_religious_studies',
    label: 'CRS',
    mode: 'theory',
    family: 'faith',
    defaultLessonType: 'concept',
    supportedLessonTypes: ['concept', 'timeline'],
  },
};

const LESSON_TYPE_DEFINITIONS: Record<LessonType, LessonTypeDefinition> = {
  concept: {
    key: 'concept',
    label: 'Concept Lesson',
    description: 'Teaches a definition, idea, theory, or explanatory concept from zero.',
    requiredBlocks: ['definition', 'explanation', 'key-points'],
    optionalBlocks: ['notation', 'diagram', 'process', 'case-study', 'try-it-yourself'],
    interactions: ['reading-flow', 'step-reveal', 'checkpoint'],
    assessments: ['practice', 'quiz', 'exam', 'reflection'],
  },
  'worked-example': {
    key: 'worked-example',
    label: 'Worked Example Lesson',
    description: 'Teaches through method, ordered solving, and guided practice.',
    requiredBlocks: ['definition', 'process', 'worked-example', 'try-it-yourself', 'key-points'],
    optionalBlocks: ['notation', 'diagram', 'graph', 'chart'],
    interactions: ['reading-flow', 'step-reveal', 'worked-solution', 'checkpoint'],
    assessments: ['practice', 'quiz', 'exam'],
  },
  visual: {
    key: 'visual',
    label: 'Visual Lesson',
    description: 'Uses diagrams, labelled views, maps, and structured observation.',
    requiredBlocks: ['definition', 'diagram', 'key-points'],
    optionalBlocks: ['explanation', 'process', 'try-it-yourself', 'case-study'],
    interactions: ['reading-flow', 'diagram-inspect', 'step-reveal', 'checkpoint'],
    assessments: ['practice', 'quiz', 'reflection'],
  },
  graph: {
    key: 'graph',
    label: 'Graph Lesson',
    description: 'Explains variable relationships through meaningful graphs, charts, or simulations.',
    requiredBlocks: ['definition', 'graph', 'key-points'],
    optionalBlocks: ['chart', 'simulation', 'notation', 'worked-example', 'try-it-yourself'],
    interactions: ['reading-flow', 'graph-explore', 'simulation-control', 'table-analysis', 'checkpoint'],
    assessments: ['practice', 'quiz', 'exam', 'simulation-check'],
  },
  timeline: {
    key: 'timeline',
    label: 'Timeline Lesson',
    description: 'Organises change over time, phases, periods, or historical movement.',
    requiredBlocks: ['definition', 'process', 'key-points'],
    optionalBlocks: ['case-study', 'diagram', 'try-it-yourself'],
    interactions: ['reading-flow', 'timeline-scrub', 'step-reveal', 'checkpoint'],
    assessments: ['practice', 'quiz', 'reflection'],
  },
  coding: {
    key: 'coding',
    label: 'Coding Lesson',
    description: 'Teaches logic, algorithms, traces, and programmable workflows.',
    requiredBlocks: ['definition', 'process', 'worked-example', 'try-it-yourself', 'key-points'],
    optionalBlocks: ['diagram', 'simulation', 'graph', 'notation'],
    interactions: ['reading-flow', 'code-trace', 'step-reveal', 'checkpoint'],
    assessments: ['practice', 'quiz', 'coding-challenge'],
  },
};

const INTERACTION_DEFINITIONS: Record<InteractionType, InteractionDefinition> = {
  'reading-flow': {
    key: 'reading-flow',
    label: 'Reading Flow',
    description: 'A textbook-style reading progression through structured teaching blocks.',
  },
  'step-reveal': {
    key: 'step-reveal',
    label: 'Step Reveal',
    description: 'Reveals steps one by one to support guided explanation and pacing.',
  },
  'worked-solution': {
    key: 'worked-solution',
    label: 'Worked Solution',
    description: 'Shows the solving sequence for quantitative or procedural tasks.',
  },
  'diagram-inspect': {
    key: 'diagram-inspect',
    label: 'Diagram Inspect',
    description: 'Lets the learner inspect labelled educational diagrams or visual structures.',
  },
  'graph-explore': {
    key: 'graph-explore',
    label: 'Graph Explore',
    description: 'Supports meaningful graph reading, variable comparison, and interpretation.',
  },
  'simulation-control': {
    key: 'simulation-control',
    label: 'Simulation Control',
    description: 'Allows learners to adjust meaningful variables and observe outcomes.',
  },
  'table-analysis': {
    key: 'table-analysis',
    label: 'Table Analysis',
    description: 'Uses tables for values, records, comparisons, or accounting-style reasoning.',
  },
  'timeline-scrub': {
    key: 'timeline-scrub',
    label: 'Timeline',
    description: 'Organises events, changes, or phases across time in a navigable sequence.',
  },
  'code-trace': {
    key: 'code-trace',
    label: 'Code Trace',
    description: 'Walks the learner through algorithm logic, state changes, or execution flow.',
  },
  checkpoint: {
    key: 'checkpoint',
    label: 'Checkpoint',
    description: 'Adds a quick understanding check inside the lesson flow.',
  },
};

const ASSESSMENT_DEFINITIONS: Record<AssessmentType, AssessmentDefinition> = {
  practice: {
    key: 'practice',
    label: 'Practice Set',
    description: 'Short formative tasks directly tied to the lesson objective.',
  },
  quiz: {
    key: 'quiz',
    label: 'Quiz',
    description: 'A structured understanding check after the lesson section or unit.',
  },
  exam: {
    key: 'exam',
    label: 'Exam Questions',
    description: 'Assessment items aligned to exam-style retrieval and application.',
  },
  reflection: {
    key: 'reflection',
    label: 'Reflection',
    description: 'Prompts learners to restate, compare, or apply what they learned.',
  },
  'coding-challenge': {
    key: 'coding-challenge',
    label: 'Coding Challenge',
    description: 'A practical programming or logic task that proves procedural understanding.',
  },
  'simulation-check': {
    key: 'simulation-check',
    label: 'Simulation Check',
    description: 'Verifies interpretation of model behaviour after a simulation or graph interaction.',
  },
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function matchesAnyKeyword(text: string, keywords: string[]) {
  const value = text.toLowerCase();
  return keywords.some((keyword) => value.includes(keyword));
}

function getLessonTypeFromTopicText(subject: Subject, topic: string, lessonTitle: string): LessonType {
  const value = `${topic} ${lessonTitle}`.trim().toLowerCase();
  const subjectDefinition = SUBJECT_DEFINITIONS[subject];

  if (matchesAnyKeyword(value, CODING_KEYWORDS) && subjectDefinition.supportedLessonTypes.includes('coding')) {
    return 'coding';
  }

  if (matchesAnyKeyword(value, TIMELINE_KEYWORDS) && subjectDefinition.supportedLessonTypes.includes('timeline')) {
    return 'timeline';
  }

  if (matchesAnyKeyword(value, GRAPH_VISUAL_KEYWORDS) && subjectDefinition.supportedLessonTypes.includes('graph')) {
    return 'graph';
  }

  if (matchesAnyKeyword(value, VISUAL_KEYWORDS) && subjectDefinition.supportedLessonTypes.includes('visual')) {
    return 'visual';
  }

  if (WORKED_EXAMPLE_SUBJECTS.includes(subject) && subjectDefinition.supportedLessonTypes.includes('worked-example')) {
    return 'worked-example';
  }

  return subjectDefinition.defaultLessonType;
}

function buildLessonSchemaPlan(subject: Subject, topic: string, lessonTitle: string): LessonSchemaPlan {
  const mode = SUBJECT_DEFINITIONS[subject].mode;
  const lessonType = getLessonTypeFromTopicText(subject, topic, lessonTitle);
  const definition = LESSON_TYPE_DEFINITIONS[lessonType];

  return {
    mode,
    lessonType,
    requiredBlocks: definition.requiredBlocks,
    optionalBlocks: definition.optionalBlocks,
    supportedInteractions: definition.interactions,
    supportedAssessments: definition.assessments,
  };
}

function buildLessonNode(subject: Subject, topic: string, lessonTitle: string): CurriculumNode {
  return {
    id: `lesson:${subject}:${slugify(topic)}:${slugify(lessonTitle)}`,
    type: 'lesson',
    title: lessonTitle,
    subject,
    path: [subject, topic, lessonTitle],
    mode: SUBJECT_DEFINITIONS[subject].mode,
    lessonType: getLessonTypeFromTopicText(subject, topic, lessonTitle),
    schema: buildLessonSchemaPlan(subject, topic, lessonTitle),
    children: [],
  };
}

function buildTopicNode(subject: Subject, topic: string): CurriculumNode {
  const lessonTitles = getChapterSubtopics(subject, topic);
  const children = lessonTitles.map((lessonTitle) => buildLessonNode(subject, topic, lessonTitle));
  const representativeLesson = children[0]?.lessonType ?? SUBJECT_DEFINITIONS[subject].defaultLessonType;

  return {
    id: `topic:${subject}:${slugify(topic)}`,
    type: 'topic',
    title: topic,
    subject,
    path: [subject, topic],
    mode: SUBJECT_DEFINITIONS[subject].mode,
    lessonType: representativeLesson,
    children,
  };
}

function buildSubjectNode(subject: Subject): CurriculumNode {
  const chapters = SUBJECT_TOPIC_CATALOG[subject] ?? [];
  return {
    id: `subject:${subject}`,
    type: 'subject',
    title: SUBJECT_DEFINITIONS[subject].label,
    subject,
    path: [subject],
    mode: SUBJECT_DEFINITIONS[subject].mode,
    children: chapters.map((topic) => buildTopicNode(subject, topic)),
  };
}

export function getSubjectDefinition(subject: Subject): SubjectLearningDefinition {
  return SUBJECT_DEFINITIONS[subject];
}

export function getSubjectMode(subject: Subject): LessonContentMode {
  return SUBJECT_DEFINITIONS[subject].mode;
}

export function getLessonTypeDefinition(type: LessonType): LessonTypeDefinition {
  return LESSON_TYPE_DEFINITIONS[type];
}

export function getLessonTypeForTopic(subject: Subject, topic: string, lessonTitle: string): LessonType {
  return getLessonTypeFromTopicText(subject, topic, lessonTitle);
}

export function getLessonSchemaPlan(subject: Subject, topic: string, lessonTitle: string): LessonSchemaPlan {
  return buildLessonSchemaPlan(subject, topic, lessonTitle);
}

export function buildSubjectCurriculumTree(subject: Subject): CurriculumNode {
  return buildSubjectNode(subject);
}

export function buildEducationEngineSnapshot(): EducationEngineSnapshot {
  return {
    subjects: SUBJECTS.map((subject) => SUBJECT_DEFINITIONS[subject.key]),
    lessonTypes: Object.values(LESSON_TYPE_DEFINITIONS),
    interactions: Object.values(INTERACTION_DEFINITIONS),
    assessments: Object.values(ASSESSMENT_DEFINITIONS),
    curriculum: SUBJECTS.map((subject) => buildSubjectNode(subject.key)),
  };
}

export function getSubjectTopicTitles(subject: Subject): string[] {
  return SUBJECT_TOPIC_CATALOG[subject] ?? [];
}

export function getTopicLessonTitles(subject: Subject, topic: string): string[] {
  return getChapterSubtopics(subject, topic);
}

export function getInteractionDefinition(type: InteractionType): InteractionDefinition {
  return INTERACTION_DEFINITIONS[type];
}

export function getAssessmentDefinition(type: AssessmentType): AssessmentDefinition {
  return ASSESSMENT_DEFINITIONS[type];
}

export function listCurriculumPaths(subject?: Subject): string[][] {
  const snapshot = subject ? [buildSubjectNode(subject)] : buildEducationEngineSnapshot().curriculum;

  return snapshot.flatMap((subjectNode) =>
    (subjectNode.children ?? []).flatMap((topicNode) =>
      (topicNode.children ?? []).map((lessonNode) => lessonNode.path)
    )
  );
}
