import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { BookOpenCheck, ChevronDown, ChevronUp, Lightbulb, Sparkles } from 'lucide-react-native';
import { getLessonBlockEyebrow } from '@/lib/lessonBlocks';
import { formatScientificText } from '@/lib/mathText';
import { PHYSICS_SIM_META, PhysicsLabCard, resolvePhysicsSimulation, type PhysicsSimKey } from './simulations';
import type {
  DefinitionLessonBlock,
  DiagramLessonBlock,
  KeyPointsLessonBlock,
  NotationLessonBlock,
  ProcessLessonBlock,
  StructuredLessonBlock,
  TryItYourselfLessonBlock,
  VisualLessonBlock,
  VisualLessonKind,
  WorkedExampleLessonBlock,
} from '@/types/database';
import type { LessonTheme } from './design';

interface SectionProps {
  block: StructuredLessonBlock;
  index: number;
  theme: LessonTheme;
}

type BlockRendererRegistry = {
  [K in StructuredLessonBlock['type']]: {
    eyebrow: string;
    render: (block: StructuredLessonBlock, theme: LessonTheme) => ReactNode;
  };
};

function sectionAccent(theme: LessonTheme, index: number) {
  const accents = [theme.accent, theme.info, theme.warning, theme.success];
  return accents[index % accents.length];
}

function BlockShell({
  title,
  eyebrow,
  index,
  theme,
  accent,
  children,
}: {
  title: string;
  eyebrow: string;
  index: number;
  theme: LessonTheme;
  accent: string;
  children: ReactNode;
}) {
  return (
    <View style={[styles.blockShell, { backgroundColor: theme.card, borderColor: theme.border, shadowColor: theme.shadow }]}>
      <View style={[styles.blockAccentBar, { backgroundColor: accent }]} />
      <View style={styles.blockHeader}>
        <View style={[styles.blockIndex, { backgroundColor: `${accent}22`, borderColor: `${accent}55` }]}>
          <Text style={[styles.blockIndexText, { color: accent }]}>{index + 1}</Text>
        </View>
        <View style={styles.blockTitleWrap}>
          <Text style={[styles.blockEyebrow, { color: accent }]}>{eyebrow}</Text>
          <Text style={[styles.blockTitle, { color: theme.text }]}>{formatScientificText(title)}</Text>
        </View>
      </View>
      {children}
    </View>
  );
}

export function FormulaRenderer({
  block,
  theme,
}: {
  block: NotationLessonBlock | Pick<VisualLessonBlock, 'equation'>;
  theme: LessonTheme;
}) {
  if ('entries' in block) {
    return (
      <View style={styles.formulaGrid}>
        {block.entries.map((entry) => (
          <View key={`${entry.symbol}-${entry.meaning}`} style={[styles.formulaCard, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
            <Text style={[styles.formulaSymbol, { color: theme.accent }]}>{formatScientificText(entry.symbol)}</Text>
            <Text style={[styles.formulaMeaning, { color: theme.muted }]}>{formatScientificText(entry.meaning)}</Text>
          </View>
        ))}
      </View>
    );
  }

  if (!block.equation) {
    return null;
  }

  return (
    <View style={[styles.equationPill, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}44` }]}>
      <Text style={[styles.equationText, { color: theme.accent }]}>{formatScientificText(block.equation)}</Text>
    </View>
  );
}

function PhotosynthesisDiagram({ theme }: { theme: LessonTheme }) {
  return (
    <Svg width="100%" height={240} viewBox="0 0 320 240">
      <Path d="M86 144 C86 90 122 56 188 56 C234 56 270 90 270 130 C270 176 236 206 186 206 C130 206 98 186 86 144 Z" fill="#14532D" stroke="#4ADE80" strokeWidth="3" />
      <Path d="M102 150 C134 108 192 94 248 108" stroke="#65A30D" strokeWidth="3" fill="none" />
      <Path d="M116 164 C144 126 198 112 242 124" stroke="#22C55E" strokeWidth="2.5" fill="none" />
      <Line x1="74" y1="110" x2="30" y2="88" stroke="#FACC15" strokeWidth="3" />
      <Line x1="82" y1="92" x2="46" y2="56" stroke="#FACC15" strokeWidth="3" />
      <Line x1="98" y1="80" x2="84" y2="32" stroke="#FACC15" strokeWidth="3" />
      <Path d="M235 84 C254 70 274 62 300 60" stroke="#38BDF8" strokeWidth="3" fill="none" />
      <Path d="M226 160 C248 176 270 186 296 194" stroke="#A78BFA" strokeWidth="3" fill="none" />
      <SvgText x="10" y="84" fill="#FFFFFF" fontSize="14" fontWeight="700">Carbon dioxide</SvgText>
      <SvgText x="12" y="102" fill="#FFFFFF" fontSize="14">from the air</SvgText>
      <SvgText x="248" y="54" fill="#93C5FD" fontSize="14" fontWeight="700">Sunlight</SvgText>
      <SvgText x="270" y="74" fill="#38BDF8" fontSize="14" fontWeight="700">Oxygen</SvgText>
      <SvgText x="264" y="92" fill="#38BDF8" fontSize="14">released</SvgText>
      <SvgText x="232" y="208" fill="#C4B5FD" fontSize="14" fontWeight="700">Chloroplast</SvgText>
      <SvgText x="226" y="226" fill="#C4B5FD" fontSize="14">(contains chlorophyll)</SvgText>
      <SvgText x="24" y="214" fill="#FFFFFF" fontSize="14" fontWeight="700">Water from</SvgText>
      <SvgText x="24" y="232" fill="#FFFFFF" fontSize="14">the soil</SvgText>
    </Svg>
  );
}

function RightTriangleDiagram() {
  return (
    <Svg width="100%" height={220} viewBox="0 0 320 220">
      <Line x1="72" y1="172" x2="72" y2="42" stroke="#A855F7" strokeWidth="3" />
      <Line x1="72" y1="172" x2="250" y2="172" stroke="#A855F7" strokeWidth="3" />
      <Line x1="72" y1="42" x2="250" y2="172" stroke="#A855F7" strokeWidth="3" />
      <Path d="M72 172 L72 156 L88 156" stroke="#FFFFFF" strokeWidth="2" fill="none" />
      <Path d="M96 172 A24 24 0 0 0 76 152" stroke="#A855F7" strokeWidth="2.5" fill="none" />
      <SvgText x="60" y="36" fill="#FFFFFF" fontSize="16" fontWeight="700">A</SvgText>
      <SvgText x="60" y="188" fill="#FFFFFF" fontSize="16" fontWeight="700">B</SvgText>
      <SvgText x="252" y="188" fill="#FFFFFF" fontSize="16" fontWeight="700">C</SvgText>
      <SvgText x="46" y="108" fill="#FFFFFF" fontSize="16">a</SvgText>
      <SvgText x="154" y="192" fill="#FFFFFF" fontSize="16">b</SvgText>
      <SvgText x="158" y="104" fill="#FFFFFF" fontSize="16">c</SvgText>
    </Svg>
  );
}

function GenericDiagram({ block, theme }: { block: DiagramLessonBlock; theme: LessonTheme }) {
  const labels = block.labels ?? [];
  return (
    <View style={[styles.genericDiagram, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
      <View style={[styles.genericDiagramCenter, { borderColor: `${theme.accent}55`, backgroundColor: theme.accentSoft }]}>
        <Sparkles size={18} color={theme.accent} strokeWidth={2.1} />
        <Text style={[styles.genericDiagramTitle, { color: theme.text }]}>{formatScientificText(block.title)}</Text>
      </View>
      {labels.length > 0 ? (
        <View style={styles.genericLabelList}>
          {labels.map((label) => (
            <View key={label} style={styles.genericLabelRow}>
              <View style={[styles.genericLabelDot, { backgroundColor: theme.accent }]} />
              <Text style={[styles.genericLabelText, { color: theme.muted }]}>{formatScientificText(label)}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function DiagramRenderer({ block, theme }: { block: DiagramLessonBlock; theme: LessonTheme }) {
  return (
    <View style={[styles.visualCard, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
      {block.diagram_key === 'right-triangle' ? <RightTriangleDiagram /> : null}
      {block.diagram_key === 'photosynthesis-flow' ? <PhotosynthesisDiagram theme={theme} /> : null}
      {!block.diagram_key || !['right-triangle', 'photosynthesis-flow'].includes(block.diagram_key) ? (
        <GenericDiagram block={block} theme={theme} />
      ) : null}
      {block.body ? <Text style={[styles.body, { color: theme.muted }]}>{formatScientificText(block.body)}</Text> : null}
    </View>
  );
}

function getVisualKindLabel(kind: VisualLessonKind) {
  switch (kind) {
    case 'cartesian':
      return 'Cartesian graph';
    case 'wave':
      return 'Wave system';
    case 'motion':
      return 'Motion graph';
    case 'scatter':
      return 'Scatter plot';
    case 'histogram':
      return 'Histogram';
    case 'pie':
      return 'Pie chart';
    case 'coordinate':
      return 'Coordinate plane';
    case 'projectile':
      return 'Projectile path';
    case 'growth':
      return 'Growth model';
    case 'algorithm':
      return 'Algorithm stage';
    case 'flowchart':
      return 'Flowchart';
    case 'vector':
      return 'Vector view';
    case 'matrix':
      return 'Matrix system';
    default:
      return 'Interactive visual';
  }
}

function VisualPreview({
  kind,
  theme,
  axisLabelX,
  axisLabelY,
  equation,
}: {
  kind: VisualLessonKind;
  theme: LessonTheme;
  axisLabelX?: string | null;
  axisLabelY?: string | null;
  equation?: string | null;
}) {
  const accent = theme.accent;
  const labelColor = theme.isDark ? '#CBD5E1' : '#5B6B83';
  const axisStroke = theme.isDark ? '#64748B' : '#94A3B8';
  const frameStroke = `${accent}55`;

  if (kind === 'motion') {
    return (
      <Svg width="100%" height={220} viewBox="0 0 320 220">
        <Line x1="52" y1="182" x2="290" y2="182" stroke={axisStroke} strokeWidth="2.5" />
        <Line x1="52" y1="182" x2="52" y2="28" stroke={axisStroke} strokeWidth="2.5" />
        <Path d="M52 154 L112 120 L174 120 L244 182 L286 212" stroke={accent} strokeWidth="4" fill="none" />
        <Line x1="112" y1="120" x2="112" y2="182" stroke={frameStroke} strokeDasharray="4 5" />
        <Line x1="174" y1="120" x2="174" y2="182" stroke={frameStroke} strokeDasharray="4 5" />
        <SvgText x="18" y="34" fill={labelColor} fontSize="13">{axisLabelY ?? 'Value'}</SvgText>
        <SvgText x="250" y="206" fill={labelColor} fontSize="13">{axisLabelX ?? 'Time'}</SvgText>
      </Svg>
    );
  }

  if (kind === 'wave') {
    return (
      <Svg width="100%" height={220} viewBox="0 0 320 220">
        <Line x1="24" y1="110" x2="296" y2="110" stroke={axisStroke} strokeWidth="2" />
        <Path d="M24 110 C44 60 64 60 84 110 S124 160 144 110 S184 60 204 110 S244 160 264 110 S284 60 296 110" stroke={accent} strokeWidth="4" fill="none" />
        <Line x1="84" y1="110" x2="84" y2="56" stroke={frameStroke} strokeDasharray="4 4" />
        <Line x1="84" y1="56" x2="144" y2="56" stroke={frameStroke} strokeDasharray="4 4" />
      </Svg>
    );
  }

  if (kind === 'cartesian' || kind === 'growth' || kind === 'coordinate') {
    return (
      <Svg width="100%" height={220} viewBox="0 0 320 220">
        <Line x1="42" y1="182" x2="294" y2="182" stroke={axisStroke} strokeWidth="2.5" />
        <Line x1="96" y1="22" x2="96" y2="198" stroke={axisStroke} strokeWidth="2.5" />
        {kind === 'growth' ? (
          <Path d="M104 170 C132 170 150 166 172 150 C196 134 220 102 282 50" stroke={accent} strokeWidth="4" fill="none" />
        ) : kind === 'coordinate' ? (
          <>
            <Line x1="126" y1="150" x2="238" y2="90" stroke={accent} strokeWidth="4" />
            <Circle cx="126" cy="150" r="6" fill={accent} />
            <Circle cx="238" cy="90" r="6" fill={accent} />
          </>
        ) : (
          <Path d="M54 162 C94 86 118 66 146 66 C174 66 194 90 214 126 C232 154 252 170 292 176" stroke={accent} strokeWidth="4" fill="none" />
        )}
        <SvgText x="24" y="34" fill={labelColor} fontSize="13">{axisLabelY ?? 'y'}</SvgText>
        <SvgText x="282" y="204" fill={labelColor} fontSize="13">{axisLabelX ?? 'x'}</SvgText>
        {equation ? <SvgText x="146" y="36" fill={accent} fontSize="14" fontWeight="700">{formatScientificText(equation)}</SvgText> : null}
      </Svg>
    );
  }

  if (kind === 'scatter' || kind === 'histogram') {
    return (
      <Svg width="100%" height={220} viewBox="0 0 320 220">
        <Line x1="44" y1="182" x2="292" y2="182" stroke={axisStroke} strokeWidth="2.5" />
        <Line x1="44" y1="182" x2="44" y2="26" stroke={axisStroke} strokeWidth="2.5" />
        {kind === 'scatter' ? (
          <>
            {[[84, 148], [114, 132], [150, 116], [182, 102], [212, 84], [244, 70]].map(([x, y]) => (
              <Circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill={accent} />
            ))}
            <Path d="M74 154 L252 66" stroke={frameStroke} strokeWidth="2.5" fill="none" />
          </>
        ) : (
          <>
            <Rect x="66" y="138" width="28" height="44" rx="4" fill={accent} />
            <Rect x="100" y="108" width="28" height="74" rx="4" fill={accent} opacity="0.85" />
            <Rect x="134" y="74" width="28" height="108" rx="4" fill={accent} opacity="0.78" />
            <Rect x="168" y="94" width="28" height="88" rx="4" fill={accent} opacity="0.85" />
            <Rect x="202" y="126" width="28" height="56" rx="4" fill={accent} />
          </>
        )}
      </Svg>
    );
  }

  if (kind === 'pie') {
    return (
      <Svg width="100%" height={220} viewBox="0 0 320 220">
        <Circle cx="110" cy="112" r="68" fill={theme.isDark ? '#091323' : '#EEF4FB'} stroke={frameStroke} strokeWidth="2.5" />
        <Path d="M110 112 L110 44 A68 68 0 0 1 176 132 Z" fill={accent} />
        <Path d="M110 112 L176 132 A68 68 0 0 1 74 172 Z" fill={theme.info} />
        <Path d="M110 112 L74 172 A68 68 0 0 1 110 44 Z" fill={theme.success} />
      </Svg>
    );
  }

  if (kind === 'projectile') {
    return (
      <Svg width="100%" height={220} viewBox="0 0 320 220">
        <Line x1="34" y1="182" x2="296" y2="182" stroke={axisStroke} strokeWidth="2.5" />
        <Path d="M48 182 C92 112 132 68 176 52 C210 40 244 54 286 98" stroke={accent} strokeWidth="4" fill="none" />
        <Circle cx="48" cy="182" r="5" fill={accent} />
        <Circle cx="176" cy="52" r="5" fill={theme.warning} />
      </Svg>
    );
  }

  if (kind === 'algorithm' || kind === 'flowchart') {
    return (
      <Svg width="100%" height={220} viewBox="0 0 320 220">
        <Rect x="42" y="28" width="92" height="34" rx="10" fill="none" stroke={accent} strokeWidth="2.5" />
        <Rect x="42" y="90" width="92" height="34" rx="10" fill="none" stroke={accent} strokeWidth="2.5" />
        <Rect x="42" y="152" width="92" height="34" rx="10" fill="none" stroke={accent} strokeWidth="2.5" />
        <Line x1="88" y1="62" x2="88" y2="90" stroke={accent} strokeWidth="2.5" />
        <Line x1="88" y1="124" x2="88" y2="152" stroke={accent} strokeWidth="2.5" />
        <Rect x="184" y="60" width="96" height="42" rx="14" fill="none" stroke={theme.info} strokeWidth="2.5" />
        <Rect x="184" y="126" width="96" height="42" rx="14" fill="none" stroke={theme.success} strokeWidth="2.5" />
      </Svg>
    );
  }

  if (kind === 'vector' || kind === 'matrix') {
    return (
      <Svg width="100%" height={220} viewBox="0 0 320 220">
        {kind === 'vector' ? (
          <>
            <Line x1="54" y1="170" x2="240" y2="64" stroke={accent} strokeWidth="4" />
            <Path d="M228 62 L240 64 L234 74" stroke={accent} strokeWidth="4" fill="none" />
          </>
        ) : (
          <>
            <Rect x="76" y="54" width="64" height="96" rx="12" fill="none" stroke={accent} strokeWidth="2.5" />
            <Rect x="180" y="54" width="64" height="96" rx="12" fill="none" stroke={theme.info} strokeWidth="2.5" />
          </>
        )}
      </Svg>
    );
  }

  return null;
}

export function GraphRenderer({ block, theme }: { block: VisualLessonBlock; theme: LessonTheme }) {
  return (
    <View style={[styles.visualCard, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
      <View style={styles.visualMetaRow}>
        <View style={[styles.visualBadge, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}44` }]}>
          <Text style={[styles.visualBadgeText, { color: theme.accent }]}>{getVisualKindLabel(block.visual_kind)}</Text>
        </View>
        {block.axes ? (
          <Text style={[styles.visualAxes, { color: theme.muted }]}>{`${block.axes.x} • ${block.axes.y}`}</Text>
        ) : null}
      </View>
      <VisualPreview
        kind={block.visual_kind}
        theme={theme}
        axisLabelX={block.axes?.x}
        axisLabelY={block.axes?.y}
        equation={block.equation}
      />
      <FormulaRenderer block={block} theme={theme} />
      {block.body ? <Text style={[styles.body, { color: theme.text }]}>{formatScientificText(block.body)}</Text> : null}
      {block.interactions?.length ? (
        <View style={styles.pillRow}>
          {block.interactions.map((item) => (
            <View key={item} style={[styles.pill, { backgroundColor: theme.shellRaised, borderColor: theme.border }]}>
              <Text style={[styles.pillText, { color: theme.text }]}>{formatScientificText(item)}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {block.highlights?.length ? (
        <View style={styles.highlightList}>
          {block.highlights.map((item) => (
            <View key={item} style={styles.highlightRow}>
              <View style={[styles.highlightDot, { backgroundColor: theme.info }]} />
              <Text style={[styles.highlightText, { color: theme.muted }]}>{formatScientificText(item)}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function ExerciseRenderer({
  block,
  theme,
}: {
  block: WorkedExampleLessonBlock | TryItYourselfLessonBlock;
  theme: LessonTheme;
}) {
  const [expanded, setExpanded] = useState(block.type !== 'try-it-yourself');

  if (block.type === 'try-it-yourself') {
    return (
      <View style={[styles.exerciseCard, { backgroundColor: theme.cardAlt, borderColor: `${theme.warning}50` }]}>
        <Text style={[styles.exercisePrompt, { color: theme.text }]}>{formatScientificText(block.prompt)}</Text>
        {block.follow_up ? <Text style={[styles.exerciseHint, { color: theme.muted }]}>{formatScientificText(block.follow_up)}</Text> : null}
        {block.answer_lines?.length ? (
          <>
            <TouchableOpacity
              style={[styles.revealButton, { backgroundColor: theme.shellRaised, borderColor: theme.border }]}
              onPress={() => setExpanded((value) => !value)}
              activeOpacity={0.88}
            >
              <Text style={[styles.revealButtonText, { color: theme.warning }]}>{expanded ? 'Hide guided answer' : 'Show guided answer'}</Text>
              {expanded ? <ChevronUp size={16} color={theme.warning} strokeWidth={2.2} /> : <ChevronDown size={16} color={theme.warning} strokeWidth={2.2} />}
            </TouchableOpacity>
            {expanded ? (
              <View style={styles.answerList}>
                {block.answer_lines.map((line) => (
                  <Text key={line} style={[styles.answerText, { color: theme.text }]}>{formatScientificText(line)}</Text>
                ))}
              </View>
            ) : null}
          </>
        ) : null}
      </View>
    );
  }

  return (
    <View style={[styles.exerciseCard, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
      <Text style={[styles.exercisePrompt, { color: theme.text }]}>{formatScientificText(block.prompt)}</Text>
      <View style={styles.stepList}>
        {block.steps.map((step, stepIndex) => (
          <View key={`${block.id}-${stepIndex}`} style={styles.stepRow}>
            <View style={[styles.stepIndex, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}44` }]}>
              <Text style={[styles.stepIndexText, { color: theme.accent }]}>{stepIndex + 1}</Text>
            </View>
            <View style={styles.stepTextWrap}>
              {step.title ? <Text style={[styles.stepTitle, { color: theme.text }]}>{formatScientificText(step.title)}</Text> : null}
              <Text style={[styles.stepBody, { color: theme.muted }]}>{formatScientificText(step.body)}</Text>
            </View>
          </View>
        ))}
      </View>
      {block.result ? (
        <View style={[styles.resultCard, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}55` }]}>
          <Text style={[styles.resultText, { color: theme.accent }]}>{formatScientificText(block.result)}</Text>
        </View>
      ) : null}
    </View>
  );
}

function ProcessRenderer({ block, theme }: { block: ProcessLessonBlock; theme: LessonTheme }) {
  return (
    <View style={styles.stepList}>
      {block.steps.map((step, stepIndex) => (
        <View key={`${block.id}-${stepIndex}`} style={styles.stepRow}>
          <View style={[styles.stepIndex, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}44` }]}>
            <Text style={[styles.stepIndexText, { color: theme.accent }]}>{stepIndex + 1}</Text>
          </View>
          <View style={styles.stepTextWrap}>
            {step.title ? <Text style={[styles.stepTitle, { color: theme.text }]}>{formatScientificText(step.title)}</Text> : null}
            <Text style={[styles.stepBody, { color: theme.muted }]}>{formatScientificText(step.body)}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function KeyPointsRenderer({ block, theme }: { block: KeyPointsLessonBlock; theme: LessonTheme }) {
  return (
    <View style={styles.highlightList}>
      {block.points.map((point) => (
        <View key={point} style={styles.highlightRow}>
          <View style={[styles.highlightDot, { backgroundColor: theme.success }]} />
          <Text style={[styles.highlightText, { color: theme.text }]}>{formatScientificText(point)}</Text>
        </View>
      ))}
    </View>
  );
}

const LESSON_BLOCK_REGISTRY: BlockRendererRegistry = {
  definition: {
    eyebrow: getLessonBlockEyebrow('definition'),
    render: (block, theme) => {
      const resolvedBlock = block as DefinitionLessonBlock;
      return (
        <>
          <Text style={[styles.body, { color: theme.text }]}>{formatScientificText(resolvedBlock.body)}</Text>
          {resolvedBlock.callout ? (
            <View style={[styles.callout, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}44` }]}>
              <Lightbulb size={16} color={theme.accent} strokeWidth={2.2} />
              <Text style={[styles.calloutText, { color: theme.text }]}>{formatScientificText(resolvedBlock.callout)}</Text>
            </View>
          ) : null}
        </>
      );
    },
  },
  explanation: {
    eyebrow: getLessonBlockEyebrow('explanation'),
    render: (block, theme) => {
      const resolvedBlock = block as DefinitionLessonBlock;
      return (
        <>
          <Text style={[styles.body, { color: theme.text }]}>{formatScientificText(resolvedBlock.body)}</Text>
          {resolvedBlock.callout ? (
            <View style={[styles.callout, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}44` }]}>
              <Lightbulb size={16} color={theme.accent} strokeWidth={2.2} />
              <Text style={[styles.calloutText, { color: theme.text }]}>{formatScientificText(resolvedBlock.callout)}</Text>
            </View>
          ) : null}
        </>
      );
    },
  },
  notation: {
    eyebrow: getLessonBlockEyebrow('notation'),
    render: (block, theme) => <FormulaRenderer block={block as NotationLessonBlock} theme={theme} />,
  },
  diagram: {
    eyebrow: getLessonBlockEyebrow('diagram'),
    render: (block, theme) => <DiagramRenderer block={block as DiagramLessonBlock} theme={theme} />,
  },
  graph: {
    eyebrow: getLessonBlockEyebrow('graph'),
    render: (block, theme) => <GraphRenderer block={block as VisualLessonBlock} theme={theme} />,
  },
  chart: {
    eyebrow: getLessonBlockEyebrow('chart'),
    render: (block, theme) => <GraphRenderer block={block as VisualLessonBlock} theme={theme} />,
  },
  simulation: {
    eyebrow: getLessonBlockEyebrow('simulation'),
    render: (block, theme) => {
      const resolvedBlock = block as VisualLessonBlock;
      const kindSim: Partial<Record<VisualLessonKind, PhysicsSimKey>> = {
        projectile: 'projectile',
        wave: 'wave',
        motion: 'motion-graph',
      };
      const simKey =
        kindSim[resolvedBlock.visual_kind] ??
        resolvePhysicsSimulation(resolvedBlock.title, resolvedBlock.body ?? '');

      if (simKey) {
        return (
          <View style={{ gap: 10 }}>
            {resolvedBlock.body ? (
              <Text style={[styles.body, { color: theme.text }]}>{formatScientificText(resolvedBlock.body)}</Text>
            ) : null}
            <PhysicsLabCard simKey={simKey} theme={theme} />
          </View>
        );
      }
      return <GraphRenderer block={resolvedBlock} theme={theme} />;
    },
  },
  process: {
    eyebrow: getLessonBlockEyebrow('process'),
    render: (block, theme) => <ProcessRenderer block={block as ProcessLessonBlock} theme={theme} />,
  },
  'worked-example': {
    eyebrow: getLessonBlockEyebrow('worked-example'),
    render: (block, theme) => <ExerciseRenderer block={block as WorkedExampleLessonBlock} theme={theme} />,
  },
  'case-study': {
    eyebrow: getLessonBlockEyebrow('case-study'),
    render: (block, theme) => <ExerciseRenderer block={block as WorkedExampleLessonBlock} theme={theme} />,
  },
  'try-it-yourself': {
    eyebrow: getLessonBlockEyebrow('try-it-yourself'),
    render: (block, theme) => <ExerciseRenderer block={block as TryItYourselfLessonBlock} theme={theme} />,
  },
  'key-points': {
    eyebrow: getLessonBlockEyebrow('key-points'),
    render: (block, theme) => <KeyPointsRenderer block={block as KeyPointsLessonBlock} theme={theme} />,
  },
};

export function LessonSectionRenderer({ block, index, theme }: SectionProps) {
  const accent = useMemo(() => sectionAccent(theme, index), [theme, index]);
  const descriptor = LESSON_BLOCK_REGISTRY[block.type] as {
    eyebrow: string;
    render: (resolvedBlock: StructuredLessonBlock, resolvedTheme: LessonTheme) => ReactNode;
  };

  return (
    <BlockShell title={block.title} eyebrow={descriptor.eyebrow} index={index} theme={theme} accent={accent}>
      {descriptor.render(block, theme)}
    </BlockShell>
  );
}

export function LessonLabSection({ simKey, index, theme }: { simKey: PhysicsSimKey; index: number; theme: LessonTheme }) {
  const meta = PHYSICS_SIM_META[simKey];
  return (
    <BlockShell title={meta.title} eyebrow="Interactive lab" index={index} theme={theme} accent={theme.accent}>
      <PhysicsLabCard simKey={simKey} theme={theme} />
    </BlockShell>
  );
}

export function LessonHero({
  subject,
  topic,
  title,
  summary,
  theme,
  meta,
}: {
  subject: string;
  topic: string;
  title: string;
  summary: string;
  theme: LessonTheme;
  meta?: {
    label?: string | null;
    chapter?: string | null;
    progress?: number | null;
    countLabel?: string | null;
    minutes?: number | null;
    sectionCount?: number | null;
  };
}) {
  return (
    <LinearGradient
      colors={[theme.shellRaised, theme.card]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.heroCard, { borderColor: theme.border }]}
    >
      <View style={[styles.heroGlow, { backgroundColor: theme.heroGlow }]} />
      <View style={styles.heroTopRow}>
        <View style={[styles.heroSubjectPill, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}44` }]}>
          <Text style={[styles.heroSubjectText, { color: theme.accent }]}>{subject}</Text>
        </View>
        {meta?.label ? <Text style={[styles.heroMetaText, { color: theme.muted }]}>{meta.label}</Text> : null}
      </View>
      {meta?.chapter ? <Text style={[styles.heroChapter, { color: theme.muted }]}>{formatScientificText(meta.chapter)}</Text> : null}
      <Text style={[styles.heroSubjectTitle, { color: theme.accent }]}>{formatScientificText(title)}</Text>
      <Text style={[styles.heroTopic, { color: theme.text }]}>{formatScientificText(topic)}</Text>
      <Text style={[styles.heroSummary, { color: theme.muted }]}>{formatScientificText(summary)}</Text>
      <View style={styles.heroMetaRow}>
        {typeof meta?.minutes === 'number' ? (
          <View style={[styles.heroMiniPill, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
            <Text style={[styles.heroMiniPillText, { color: theme.text }]}>{`${meta.minutes} min`}</Text>
          </View>
        ) : null}
        {typeof meta?.sectionCount === 'number' ? (
          <View style={[styles.heroMiniPill, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
            <Text style={[styles.heroMiniPillText, { color: theme.text }]}>{`${meta.sectionCount} blocks`}</Text>
          </View>
        ) : null}
      </View>
      {typeof meta?.progress === 'number' ? (
        <View style={styles.heroProgressWrap}>
          <View style={[styles.heroTrack, { backgroundColor: theme.border }]}>
            <View style={[styles.heroFill, { width: `${Math.max(4, Math.min(meta.progress, 100))}%`, backgroundColor: theme.accent }]} />
          </View>
          <View style={styles.heroProgressMeta}>
            <Text style={[styles.heroProgressText, { color: theme.text }]}>{`${Math.round(meta.progress)}% complete`}</Text>
            {meta.countLabel ? <Text style={[styles.heroMetaText, { color: theme.muted }]}>{meta.countLabel}</Text> : null}
          </View>
        </View>
      ) : null}
    </LinearGradient>
  );
}

export function LessonNoteCard({ notes, theme }: { notes: string[]; theme: LessonTheme }) {
  return (
    <View style={[styles.noteCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
      {notes.map((line, index) => (
        <Text key={`${line}-${index}`} style={[styles.noteText, { color: index === 0 ? theme.text : theme.muted }]}>
          {formatScientificText(line)}
        </Text>
      ))}
    </View>
  );
}

export function LessonEmptyState({ theme, message }: { theme: LessonTheme; message: string }) {
  return (
    <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <BookOpenCheck size={20} color={theme.accent} strokeWidth={2.2} />
      <Text style={[styles.emptyTitle, { color: theme.text }]}>Content is being prepared</Text>
      <Text style={[styles.emptyText, { color: theme.muted }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  blockShell: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
    gap: 12,
    shadowOpacity: 0.1,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 2,
    overflow: 'hidden',
  },
  blockAccentBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 2,
  },
  blockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  blockIndex: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blockIndexText: {
    fontSize: 13,
    fontWeight: '800',
  },
  blockTitleWrap: {
    flex: 1,
    gap: 3,
  },
  blockEyebrow: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  blockTitle: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '800',
  },
  body: {
    fontSize: 14,
    lineHeight: 23,
  },
  callout: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  calloutText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
  },
  formulaGrid: {
    gap: 10,
  },
  formulaCard: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6,
  },
  formulaSymbol: {
    fontSize: 20,
    fontWeight: '800',
  },
  formulaMeaning: {
    fontSize: 14,
    lineHeight: 21,
  },
  equationPill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  equationText: {
    fontSize: 14,
    fontWeight: '800',
  },
  visualCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 10,
    gap: 10,
  },
  visualMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  visualBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  visualBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  visualAxes: {
    fontSize: 12,
    fontWeight: '600',
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  highlightList: {
    gap: 10,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  highlightDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 8,
  },
  highlightText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 23,
  },
  genericDiagram: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 14,
  },
  genericDiagramCenter: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  genericDiagramTitle: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  genericLabelList: {
    gap: 10,
  },
  genericLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  genericLabelDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  genericLabelText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  exerciseCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 12,
    gap: 10,
  },
  exercisePrompt: {
    fontSize: 15,
    lineHeight: 24,
    fontWeight: '700',
  },
  exerciseHint: {
    fontSize: 14,
    lineHeight: 22,
  },
  revealButton: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  revealButtonText: {
    fontSize: 14,
    fontWeight: '800',
  },
  answerList: {
    gap: 8,
  },
  answerText: {
    fontSize: 14,
    lineHeight: 22,
  },
  stepList: {
    gap: 10,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  stepIndex: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  stepIndexText: {
    fontSize: 12,
    fontWeight: '800',
  },
  stepTextWrap: {
    flex: 1,
    gap: 4,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  stepBody: {
    fontSize: 14,
    lineHeight: 22,
  },
  resultCard: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  resultText: {
    fontSize: 14,
    fontWeight: '800',
  },
  heroCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
    overflow: 'hidden',
    gap: 8,
  },
  heroGlow: {
    position: 'absolute',
    top: -32,
    right: -28,
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroSubjectPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  heroSubjectText: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  heroMetaText: {
    fontSize: 11,
    fontWeight: '600',
  },
  heroChapter: {
    fontSize: 11,
    lineHeight: 18,
  },
  heroSubjectTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
  },
  heroTopic: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  heroSummary: {
    fontSize: 13,
    lineHeight: 20,
  },
  heroMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  heroMiniPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  heroMiniPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  heroProgressWrap: {
    gap: 8,
  },
  heroTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  heroFill: {
    height: '100%',
    borderRadius: 999,
  },
  heroProgressMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroProgressText: {
    fontSize: 13,
    fontWeight: '700',
  },
  noteCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 8,
  },
  noteText: {
    fontSize: 14,
    lineHeight: 23,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 18,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
  },
});
