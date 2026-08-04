import type { LessonContentMode, VisualLessonKind } from '@/types/database';

export type LessonVisualBlockType = 'diagram' | 'graph' | 'chart' | 'simulation';

export interface LessonVisualPlan {
  type: LessonVisualBlockType;
  title: string;
  visual_kind?: VisualLessonKind;
  diagram_key?: string;
}

function compact(text: string) {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function getLessonVisualPlan(text: string, mode: LessonContentMode): LessonVisualPlan | null {
  const source = compact(text);

  if (/(photosynthesis)/.test(source)) {
    return { type: 'diagram', title: 'Process Diagram', diagram_key: 'photosynthesis-flow' };
  }

  if (/(triangle|pythagoras|trigonometry|hypotenuse)/.test(source)) {
    return { type: 'diagram', title: 'Reference Diagram', diagram_key: 'right-triangle' };
  }

  if (/(electric circuit|circuits|current|voltage|resistance|ohm)/.test(source)) {
    return { type: 'diagram', title: 'Circuit Diagram' };
  }

  if (/(covalent|ionic|metallic bond|atomic structure|molecular structure|soil profile|cell organelle|map reading|bearing)/.test(source)) {
    return { type: 'diagram', title: 'Concept Diagram' };
  }

  if (/(histogram|frequency distribution|data presentation)/.test(source)) {
    return { type: 'chart', title: 'Histogram', visual_kind: 'histogram' };
  }

  if (/(scatter|correlation)/.test(source)) {
    return { type: 'chart', title: 'Scatter Plot', visual_kind: 'scatter' };
  }

  if (/(pie chart|sector graph)/.test(source)) {
    return { type: 'chart', title: 'Pie Chart', visual_kind: 'pie' };
  }

  if (/(motion|velocity|acceleration|speed-time|distance-time|time graph)/.test(source)) {
    return { type: 'graph', title: 'Motion Graph', visual_kind: 'motion' };
  }

  if (/(wave|frequency|amplitude|wavelength|oscillation)/.test(source)) {
    return { type: 'graph', title: 'Wave Visual', visual_kind: 'wave' };
  }

  if (/(projectile|trajectory)/.test(source)) {
    return { type: 'simulation', title: 'Trajectory Model', visual_kind: 'projectile' };
  }

  if (/(quadratic|parabola|function|coordinate geometry|coordinate|gradient|variation|straight line|line graph|curve|trigonometric function)/.test(source)) {
    return { type: 'graph', title: 'Function Graph', visual_kind: 'cartesian' };
  }

  if (/(population growth|compound interest|growth model|exponential)/.test(source)) {
    return { type: 'graph', title: 'Growth Model', visual_kind: 'growth' };
  }

  if (/(reaction rate|demand and supply|supply and demand|equilibrium graph)/.test(source)) {
    return { type: 'graph', title: 'Relationship Graph', visual_kind: 'cartesian' };
  }

  if (/(algorithm|bubble sort|selection sort|insertion sort|flowchart|decision tree|network graph|data structure|stack|queue|linked list|tree traversal)/.test(source)) {
    return { type: 'simulation', title: 'Logic Flow', visual_kind: /(flowchart|decision)/.test(source) ? 'flowchart' : 'algorithm' };
  }

  if (mode === 'science' && /(process|cycle|stages|circulation|transport|pathway)/.test(source)) {
    return { type: 'diagram', title: 'Process Diagram' };
  }

  return null;
}
