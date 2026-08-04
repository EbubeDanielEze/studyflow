import type { LessonBlockType, StructuredLessonBlock } from '@/types/database';

export const LESSON_BLOCK_TYPES: LessonBlockType[] = [
  'definition',
  'explanation',
  'notation',
  'diagram',
  'graph',
  'chart',
  'simulation',
  'process',
  'worked-example',
  'case-study',
  'try-it-yourself',
  'key-points',
];

function createBlockId(type: LessonBlockType) {
  return `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

const LESSON_BLOCK_EYEBROWS: Record<LessonBlockType, string> = {
  definition: 'Foundation',
  explanation: 'Explanation',
  notation: 'Formula system',
  diagram: 'Diagram',
  graph: 'Interactive visual',
  chart: 'Interactive visual',
  simulation: 'Interactive visual',
  process: 'Learning path',
  'worked-example': 'Worked example',
  'case-study': 'Case study',
  'try-it-yourself': 'Practice',
  'key-points': 'Revision',
};

const LESSON_BLOCK_LABELS: Record<LessonBlockType, string> = {
  definition: 'definition',
  explanation: 'explanation',
  notation: 'notation',
  diagram: 'diagram',
  graph: 'graph',
  chart: 'chart',
  simulation: 'simulation',
  process: 'process',
  'worked-example': 'worked example',
  'case-study': 'case study',
  'try-it-yourself': 'try it yourself',
  'key-points': 'key points',
};

export function getLessonBlockEyebrow(type: LessonBlockType) {
  return LESSON_BLOCK_EYEBROWS[type];
}

export function getLessonBlockLabel(type: LessonBlockType) {
  return LESSON_BLOCK_LABELS[type];
}

export function isVisualLessonBlock(block: StructuredLessonBlock) {
  return block.type === 'diagram' || block.type === 'graph' || block.type === 'chart' || block.type === 'simulation';
}

export function isExampleLessonBlock(block: StructuredLessonBlock) {
  return block.type === 'worked-example' || block.type === 'case-study' || block.type === 'try-it-yourself';
}

export function createLessonBlock(type: LessonBlockType): StructuredLessonBlock {
  switch (type) {
    case 'definition':
    case 'explanation':
      return {
        id: createBlockId(type),
        type,
        title: type === 'definition' ? 'Foundation' : 'Explanation',
        body: '',
        callout: '',
      };
    case 'notation':
      return {
        id: createBlockId(type),
        type,
        title: 'Notation',
        entries: [{ symbol: '', meaning: '' }],
      };
    case 'diagram':
      return {
        id: createBlockId(type),
        type,
        title: 'Diagram',
        body: '',
        diagram_key: '',
        labels: [],
      };
    case 'graph':
      return {
        id: createBlockId(type),
        type,
        title: 'Graph',
        body: '',
        visual_kind: 'cartesian',
        equation: '',
        axes: { x: 'x', y: 'y' },
        interactions: [],
        highlights: [],
      };
    case 'chart':
    case 'simulation':
      return {
        id: createBlockId(type),
        type,
        title: type === 'chart' ? 'Chart' : 'Simulation',
        body: '',
        visual_kind: 'cartesian',
        equation: '',
        axes: { x: 'x', y: 'y' },
        interactions: [],
        highlights: [],
      };
    case 'process':
      return {
        id: createBlockId(type),
        type,
        title: 'Process',
        steps: [{ title: 'Step 1', body: '' }],
      };
    case 'worked-example':
    case 'case-study':
      return {
        id: createBlockId(type),
        type,
        title: type === 'worked-example' ? 'Worked Example' : 'Case Study',
        prompt: '',
        steps: [{ title: 'Step 1', body: '' }],
        result: '',
      };
    case 'try-it-yourself':
      return {
        id: createBlockId(type),
        type,
        title: 'Try It Yourself',
        prompt: '',
        follow_up: '',
        answer_lines: [''],
      };
    case 'key-points':
    default:
      return {
        id: createBlockId('key-points'),
        type: 'key-points',
        title: 'Key Points',
        points: [''],
      };
  }
}
