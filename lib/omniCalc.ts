/**
 * OmniCalc — StudyFlow's calculation engine.
 *
 * Two tools in one module:
 *
 *  1. `evaluateExpression` — a safe arithmetic evaluator (tokenizer +
 *     shunting-yard). No eval()/Function() is ever used, so learner input
 *     cannot execute code.
 *
 *  2. Formula solvers — a registry of the core WAEC/JAMB quantitative
 *     relations. Each solver declares its variables with symbols, units and
 *     labels, and computes any single unknown from the rest, with
 *     substitution steps suitable for showing worked solutions inline.
 */

/* ------------------------------------------------------------------------ */
/*  1. Safe expression evaluator                                             */
/* ------------------------------------------------------------------------ */

type Token =
  | { kind: 'num'; value: number }
  | { kind: 'op'; op: string }
  | { kind: 'fn'; name: string }
  | { kind: 'lparen' }
  | { kind: 'rparen' };

const FUNCTIONS: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt,
  sin: (x) => Math.sin((x * Math.PI) / 180), // degrees, matching school usage
  cos: (x) => Math.cos((x * Math.PI) / 180),
  tan: (x) => Math.tan((x * Math.PI) / 180),
  ln: Math.log,
  log: Math.log10,
};

function tokenize(input: string): Token[] {
  const text = input
    .replace(/π|\bpi\b/gi, ' pi ')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .trim();
  const tokens: Token[] = [];
  let i = 0;

  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let raw = ch;
      i += 1;
      while (i < text.length && /[0-9.]/.test(text[i])) {
        raw += text[i];
        i += 1;
      }
      const value = Number(raw);
      if (!Number.isFinite(value)) throw new Error(`Cannot read number "${raw}"`);
      tokens.push({ kind: 'num', value });
      continue;
    }
    if (ch === 'p' && text.slice(i, i + 2) === 'pi' && !/[a-z]/i.test(text[i + 2] ?? '')) {
      tokens.push({ kind: 'num', value: Math.PI });
      i += 2;
      continue;
    }
    if (/[a-z]/.test(ch)) {
      let name = ch;
      i += 1;
      while (i < text.length && /[a-z]/.test(text[i])) {
        name += text[i];
        i += 1;
      }
      const fn = FUNCTIONS[name.toLowerCase()];
      if (!fn) throw new Error(`Unknown function "${name}"`);
      tokens.push({ kind: 'fn', name: name.toLowerCase() });
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^' || ch === '%') {
      tokens.push({ kind: 'op', op: ch });
      i += 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ kind: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ kind: 'rparen' });
      i += 1;
      continue;
    }
    throw new Error(`Unexpected character "${ch}"`);
  }
  return tokens;
}

const PRECEDENCE: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2, '%': 2, 'u-': 3, '^': 4 };

function toRpn(tokens: Token[]): Token[] {
  const output: Token[] = [];
  const stack: Token[] = [];

  const isValueTerminator = (t: Token | undefined) =>
    t && (t.kind === 'num' || t.kind === 'rparen');

  tokens.forEach((token, index) => {
    if (token.kind === 'num') {
      output.push(token);
      return;
    }
    if (token.kind === 'fn') {
      stack.push(token);
      return;
    }
    if (token.kind === 'op') {
      let op = token.op;
      // unary minus / plus
      if ((op === '-' || op === '+') && !isValueTerminator(tokens[index - 1])) {
        if (op === '-') {
          stack.push({ kind: 'op', op: 'u-' });
        }
        return; // unary plus is a no-op
      }
      // implicit multiplication: 2(3+1), (2)(3), 2pi handled by tokenizer
      while (stack.length > 0) {
        const top = stack[stack.length - 1];
        if (top.kind === 'fn') {
          output.push(stack.pop() as Token);
          continue;
        }
        if (top.kind === 'op') {
          const topOp = top.op;
          const rightAssoc = op === '^';
          if ((rightAssoc && PRECEDENCE[op] < PRECEDENCE[topOp]) || (!rightAssoc && PRECEDENCE[op] <= PRECEDENCE[topOp])) {
            output.push(stack.pop() as Token);
            continue;
          }
        }
        break;
      }
      stack.push({ kind: 'op', op });
      return;
    }
    if (token.kind === 'lparen') {
      // implicit multiplication before '('
      if (isValueTerminator(tokens[index - 1])) {
        stack.push({ kind: 'op', op: '*' });
      }
      stack.push(token);
      return;
    }
    // rparen
    while (stack.length > 0 && stack[stack.length - 1].kind !== 'lparen') {
      output.push(stack.pop() as Token);
    }
    if (stack.length === 0) throw new Error('Mismatched brackets');
    stack.pop();
    if (stack.length > 0 && stack[stack.length - 1].kind === 'fn') {
      output.push(stack.pop() as Token);
    }
  });

  while (stack.length > 0) {
    const top = stack.pop() as Token;
    if (top.kind === 'lparen') throw new Error('Mismatched brackets');
    output.push(top);
  }
  return output;
}

function evalRpn(tokens: Token[]): number {
  const stack: number[] = [];
  for (const token of tokens) {
    if (token.kind === 'num') {
      stack.push(token.value);
      continue;
    }
    if (token.kind === 'fn') {
      const arg = stack.pop();
      if (arg === undefined) throw new Error('Missing function argument');
      stack.push(FUNCTIONS[token.name](arg));
      continue;
    }
    if (token.kind === 'op') {
      if (token.op === 'u-') {
        const x = stack.pop();
        if (x === undefined) throw new Error('Bad expression');
        stack.push(-x);
        continue;
      }
      const b = stack.pop();
      const a = stack.pop();
      if (a === undefined || b === undefined) throw new Error('Bad expression');
      switch (token.op) {
        case '+': stack.push(a + b); break;
        case '-': stack.push(a - b); break;
        case '*': stack.push(a * b); break;
        case '/':
          if (b === 0) throw new Error('Division by zero');
          stack.push(a / b);
          break;
        case '%': stack.push(a % b); break;
        case '^': stack.push(Math.pow(a, b)); break;
        default: throw new Error('Unknown operator');
      }
    }
  }
  if (stack.length !== 1) throw new Error('Bad expression');
  return stack[0];
}

/** Evaluate an arithmetic expression safely. Trig uses degrees. */
export function evaluateExpression(expression: string): number {
  const rpn = toRpn(tokenize(expression));
  const result = evalRpn(rpn);
  if (!Number.isFinite(result)) throw new Error('Result is not a finite number');
  return result;
}

export function formatCalcNumber(value: number, precision = 6): string {
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e9 || abs < 1e-6) {
    return value.toExponential(4).replace(/(\.\d*?)0+e/, '$1e');
  }
  const rounded = Number(value.toPrecision(precision));
  return String(rounded);
}

/* ------------------------------------------------------------------------ */
/*  2. Formula solver registry                                               */
/* ------------------------------------------------------------------------ */

export interface FormulaVariable {
  key: string;
  symbol: string;
  label: string;
  unit?: string;
  defaultValue?: number;
}

export interface FormulaSolveResult {
  variable: FormulaVariable;
  value: number;
  display: string;
  steps: string[];
}

export interface FormulaDefinition {
  id: string;
  name: string;
  equation: string;
  topics: RegExp;
  g?: number;
  variables: FormulaVariable[];
  /**
   * Compute `target` from the other variable values. `values` contains every
   * variable except the target. Throws when the solve is impossible.
   */
  solve: (target: string, values: Record<string, number>, g: number) => number;
  /** Human-readable substitution line for the worked-steps display. */
  substitution: (target: string, values: Record<string, number>, g?: number) => string;
}

function want(values: Record<string, number>, key: string): number {
  const value = values[key];
  if (!Number.isFinite(value)) throw new Error(`Missing value for "${key}"`);
  return value;
}

export const FORMULA_REGISTRY: FormulaDefinition[] = [
  {
    id: 'suvat-v',
    name: 'Final velocity',
    equation: 'v = u + at',
    topics: /(motion|velocity|acceleration|speed|kinematic)/i,
    variables: [
      { key: 'v', symbol: 'v', label: 'Final velocity', unit: 'm/s' },
      { key: 'u', symbol: 'u', label: 'Initial velocity', unit: 'm/s', defaultValue: 0 },
      { key: 'a', symbol: 'a', label: 'Acceleration', unit: 'm/s²' },
      { key: 't', symbol: 't', label: 'Time', unit: 's' },
    ],
    solve: (target, values) => {
      const { u, a, t, v } = values as never as Record<string, number>;
      switch (target) {
        case 'v': return u + a * t;
        case 'u': return v - a * t;
        case 'a': return (v - u) / t;
        case 't': return (v - u) / a;
        default: throw new Error('Unknown variable');
      }
    },
    substitution: (target, v) =>
      target === 'v'
        ? `v = ${want(v, 'u')} + (${want(v, 'a')} × ${want(v, 't')})`
        : target === 'u'
          ? `u = ${want(v, 'v')} − (${want(v, 'a')} × ${want(v, 't')})`
          : target === 'a'
            ? `a = (${want(v, 'v')} − ${want(v, 'u')}) / ${want(v, 't')}`
            : `t = (${want(v, 'v')} − ${want(v, 'u')}) / ${want(v, 'a')}`,
  },
  {
    id: 'suvat-s',
    name: 'Distance travelled',
    equation: 's = ut + ½at²',
    topics: /(motion|velocity|acceleration|speed|kinematic|distance)/i,
    variables: [
      { key: 's', symbol: 's', label: 'Distance', unit: 'm' },
      { key: 'u', symbol: 'u', label: 'Initial velocity', unit: 'm/s', defaultValue: 0 },
      { key: 'a', symbol: 'a', label: 'Acceleration', unit: 'm/s²' },
      { key: 't', symbol: 't', label: 'Time', unit: 's' },
    ],
    solve: (target, v) => {
      switch (target) {
        case 's': return want(v, 'u') * want(v, 't') + 0.5 * want(v, 'a') * want(v, 't') ** 2;
        case 'u': return (want(v, 's') - 0.5 * want(v, 'a') * want(v, 't') ** 2) / want(v, 't');
        case 'a': return (2 * (want(v, 's') - want(v, 'u') * want(v, 't'))) / want(v, 't') ** 2;
        case 't': {
          const u = want(v, 'u');
          const a = want(v, 'a');
          const s = want(v, 's');
          const disc = u * u + 2 * a * s;
          if (disc < 0) throw new Error('No real time solves that distance');
          return (-u + Math.sqrt(disc)) / a;
        }
        default: throw new Error('Unknown variable');
      }
    },
    substitution: (target, v) =>
      target === 's'
        ? `s = (${want(v, 'u')} × ${want(v, 't')}) + ½ × ${want(v, 'a')} × ${want(v, 't')}²`
        : `rearranged s = ut + ½at² for ${target}`,
  },
  {
    id: 'newton-fma',
    name: "Newton's second law",
    equation: 'F = ma',
    topics: /(force|newton|friction|weight|thrust)/i,
    variables: [
      { key: 'F', symbol: 'F', label: 'Force', unit: 'N' },
      { key: 'm', symbol: 'm', label: 'Mass', unit: 'kg' },
      { key: 'a', symbol: 'a', label: 'Acceleration', unit: 'm/s²' },
    ],
    solve: (target, v) => {
      switch (target) {
        case 'F': return want(v, 'm') * want(v, 'a');
        case 'm': return want(v, 'F') / want(v, 'a');
        case 'a': return want(v, 'F') / want(v, 'm');
        default: throw new Error('Unknown variable');
      }
    },
    substitution: (target, v) =>
      target === 'F'
        ? `F = ${want(v, 'm')} × ${want(v, 'a')}`
        : target === 'm'
          ? `m = ${want(v, 'F')} / ${want(v, 'a')}`
          : `a = ${want(v, 'F')} / ${want(v, 'm')}`,
  },
  {
    id: 'gravitational-pe',
    name: 'Potential energy',
    equation: 'PE = mgh',
    topics: /(energy|power|work)/i,
    variables: [
      { key: 'PE', symbol: 'PE', label: 'Potential energy', unit: 'J' },
      { key: 'm', symbol: 'm', label: 'Mass', unit: 'kg' },
      { key: 'h', symbol: 'h', label: 'Height', unit: 'm' },
      { key: 'g', symbol: 'g', label: 'Gravity', unit: 'm/s²', defaultValue: 10 },
    ],
    solve: (target, v) => {
      switch (target) {
        case 'PE': return want(v, 'm') * want(v, 'g') * want(v, 'h');
        case 'm': return want(v, 'PE') / (want(v, 'g') * want(v, 'h'));
        case 'h': return want(v, 'PE') / (want(v, 'm') * want(v, 'g'));
        case 'g': return want(v, 'PE') / (want(v, 'm') * want(v, 'h'));
        default: throw new Error('Unknown variable');
      }
    },
    substitution: (target, v) =>
      target === 'PE'
        ? `PE = ${want(v, 'm')} × ${want(v, 'g')} × ${want(v, 'h')}`
        : `${target} = ${want(v, 'PE')} / (${[...new Set(['m', 'h', 'g'].filter((k) => k !== target))].map((k) => want(v, k)).join(' × ')})`,
  },
  {
    id: 'kinetic-energy',
    name: 'Kinetic energy',
    equation: 'KE = ½mv²',
    topics: /(energy|power|work)/i,
    variables: [
      { key: 'KE', symbol: 'KE', label: 'Kinetic energy', unit: 'J' },
      { key: 'm', symbol: 'm', label: 'Mass', unit: 'kg' },
      { key: 'v', symbol: 'v', label: 'Velocity', unit: 'm/s' },
    ],
    solve: (target, v) => {
      switch (target) {
        case 'KE': return 0.5 * want(v, 'm') * want(v, 'v') ** 2;
        case 'm': return (2 * want(v, 'KE')) / want(v, 'v') ** 2;
        case 'v': return Math.sqrt((2 * want(v, 'KE')) / want(v, 'm'));
        default: throw new Error('Unknown variable');
      }
    },
    substitution: (target, v) =>
      target === 'KE'
        ? `KE = ½ × ${want(v, 'm')} × ${want(v, 'v')}²`
        : target === 'm'
          ? `m = (2 × ${want(v, 'KE')}) / ${want(v, 'v')}²`
          : `v = √((2 × ${want(v, 'KE')}) / ${want(v, 'm')})`,
  },
  {
    id: 'ohms-law',
    name: "Ohm's law",
    equation: 'V = IR',
    topics: /(electric|circuit|current|voltage|resistance|ohm)/i,
    variables: [
      { key: 'V', symbol: 'V', label: 'Voltage', unit: 'V' },
      { key: 'I', symbol: 'I', label: 'Current', unit: 'A' },
      { key: 'R', symbol: 'R', label: 'Resistance', unit: 'Ω' },
    ],
    solve: (target, v) => {
      switch (target) {
        case 'V': return want(v, 'I') * want(v, 'R');
        case 'I': return want(v, 'V') / want(v, 'R');
        case 'R': return want(v, 'V') / want(v, 'I');
        default: throw new Error('Unknown variable');
      }
    },
    substitution: (target, v) =>
      target === 'V'
        ? `V = ${want(v, 'I')} × ${want(v, 'R')}`
        : target === 'I'
          ? `I = ${want(v, 'V')} / ${want(v, 'R')}`
          : `R = ${want(v, 'V')} / ${want(v, 'I')}`,
  },
  {
    id: 'electric-power',
    name: 'Electrical power',
    equation: 'P = VI',
    topics: /(electric|circuit|current|voltage|power|ohm)/i,
    variables: [
      { key: 'P', symbol: 'P', label: 'Power', unit: 'W' },
      { key: 'V', symbol: 'V', label: 'Voltage', unit: 'V' },
      { key: 'I', symbol: 'I', label: 'Current', unit: 'A' },
    ],
    solve: (target, v) => {
      switch (target) {
        case 'P': return want(v, 'V') * want(v, 'I');
        case 'V': return want(v, 'P') / want(v, 'I');
        case 'I': return want(v, 'P') / want(v, 'V');
        default: throw new Error('Unknown variable');
      }
    },
    substitution: (target, v) =>
      target === 'P'
        ? `P = ${want(v, 'V')} × ${want(v, 'I')}`
        : target === 'V'
          ? `V = ${want(v, 'P')} / ${want(v, 'I')}`
          : `I = ${want(v, 'P')} / ${want(v, 'V')}`,
  },
  {
    id: 'wave-speed',
    name: 'Wave speed',
    equation: 'v = fλ',
    topics: /(wave|sound|frequency|oscillation|vibration)/i,
    variables: [
      { key: 'v', symbol: 'v', label: 'Wave speed', unit: 'm/s' },
      { key: 'f', symbol: 'f', label: 'Frequency', unit: 'Hz' },
      { key: 'lambda', symbol: 'λ', label: 'Wavelength', unit: 'm' },
    ],
    solve: (target, v) => {
      switch (target) {
        case 'v': return want(v, 'f') * want(v, 'lambda');
        case 'f': return want(v, 'v') / want(v, 'lambda');
        case 'lambda': return want(v, 'v') / want(v, 'f');
        default: throw new Error('Unknown variable');
      }
    },
    substitution: (target, v) =>
      target === 'v'
        ? `v = ${want(v, 'f')} × ${want(v, 'lambda')}`
        : target === 'f'
          ? `f = ${want(v, 'v')} / ${want(v, 'lambda')}`
          : `λ = ${want(v, 'v')} / ${want(v, 'f')}`,
  },
  {
    id: 'projectile-range',
    name: 'Projectile range',
    equation: 'R = u²·sin(2θ)/g',
    topics: /(projectile|trajectory|field|gravity)/i,
    variables: [
      { key: 'R', symbol: 'R', label: 'Range', unit: 'm' },
      { key: 'u', symbol: 'u', label: 'Launch speed', unit: 'm/s' },
      { key: 'theta', symbol: 'θ', label: 'Launch angle', unit: '°' },
      { key: 'g', symbol: 'g', label: 'Gravity', unit: 'm/s²', defaultValue: 10 },
    ],
    solve: (target, v, g) => {
      switch (target) {
        case 'R': {
          const rad = (want(v, 'theta') * Math.PI) / 180;
          return (want(v, 'u') ** 2 * Math.sin(2 * rad)) / want(v, 'g');
        }
        case 'u': {
          const rad = (want(v, 'theta') * Math.PI) / 180;
          return Math.sqrt((want(v, 'R') * want(v, 'g')) / Math.sin(2 * rad));
        }
        default: throw new Error('Solve for R or u with this tool');
      }
    },
    substitution: (target, v) =>
      target === 'R'
        ? `R = (${want(v, 'u')}² × sin(2 × ${want(v, 'theta')}°)) / ${want(v, 'g')}`
        : `u = √((${want(v, 'R')} × ${want(v, 'g')}) / sin(2 × ${want(v, 'theta')}))`,
  },
  {
    id: 'boyles-law',
    name: "Boyle's law",
    equation: 'P₁V₁ = P₂V₂',
    topics: /(heat|gas|pressure|temperature|thermal)/i,
    variables: [
      { key: 'P1', symbol: 'P₁', label: 'Initial pressure', unit: 'kPa' },
      { key: 'V1', symbol: 'V₁', label: 'Initial volume', unit: 'L' },
      { key: 'P2', symbol: 'P₂', label: 'Final pressure', unit: 'kPa' },
      { key: 'V2', symbol: 'V₂', label: 'Final volume', unit: 'L' },
    ],
    solve: (target, v) => {
      switch (target) {
        case 'P2': return (want(v, 'P1') * want(v, 'V1')) / want(v, 'V2');
        case 'V2': return (want(v, 'P1') * want(v, 'V1')) / want(v, 'P2');
        case 'P1': return (want(v, 'P2') * want(v, 'V2')) / want(v, 'V1');
        case 'V1': return (want(v, 'P2') * want(v, 'V2')) / want(v, 'P1');
        default: throw new Error('Unknown variable');
      }
    },
    substitution: (target, v) => {
      const knowns = ['P1', 'V1', 'P2', 'V2'].filter((k) => k !== target);
      return `${target} = (${want(v, knowns[0])} × ${want(v, knowns[1])}) / ${want(v, knowns[2])}`;
    },
  },
];

/** Formulas relevant to a lesson (matched on title + topic). */
export function getFormulasForLesson(title: string, topic: string): FormulaDefinition[] {
  const source = `${title} ${topic}`;
  return FORMULA_REGISTRY.filter((formula) => formula.topics.test(source));
}

/** Solve one unknown. `knowns` must carry every other variable. */
export function solveFormula(
  formula: FormulaDefinition,
  targetKey: string,
  inputs: Record<string, string>,
): FormulaSolveResult {
  const variable = formula.variables.find((item) => item.key === targetKey);
  if (!variable) throw new Error('Pick the unknown to solve for');

  const values: Record<string, number> = {};
  for (const candidate of formula.variables) {
    if (candidate.key === targetKey) continue;
    const raw = (inputs[candidate.key] ?? '').trim() || (candidate.defaultValue !== undefined ? String(candidate.defaultValue) : '');
    if (!raw) throw new Error(`Enter a value for ${candidate.symbol} (${candidate.label.toLowerCase()})`);
    const value = Number(raw);
    if (!Number.isFinite(value)) throw new Error(`"${raw}" is not a number (${candidate.symbol})`);
    values[candidate.key] = value;
  }

  const g = values.g ?? 10;
  const value = formula.solve(targetKey, values, g);
  if (!Number.isFinite(value)) throw new Error('That combination has no real solution');

  const steps = [
    `Formula: ${formula.equation}`,
    `Substitute: ${formula.substitution(targetKey, values)}`,
    `Result: ${variable.symbol} = ${formatCalcNumber(value)}${variable.unit ? ` ${variable.unit}` : ''}`,
  ];

  return {
    variable,
    value,
    display: `${formatCalcNumber(value)}${variable.unit ? ` ${variable.unit}` : ''}`,
    steps,
  };
}
