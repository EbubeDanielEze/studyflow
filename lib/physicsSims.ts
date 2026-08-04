/**
 * Registry of the interactive physics lab simulations.
 *
 * Pure data + matching logic (no UI imports) so the mapping between the
 * physics curriculum and the lab components can be validated on its own.
 */

export type PhysicsSimKey =
  | 'projectile'
  | 'motion-graph'
  | 'force'
  | 'wave'
  | 'circuit'
  | 'light-ray'
  | 'energy-ramp'
  | 'gas-law';

export interface PhysicsSimMeta {
  key: PhysicsSimKey;
  title: string;
  subtitle: string;
  formula: string;
}

export const PHYSICS_SIM_META: Record<PhysicsSimKey, PhysicsSimMeta> = {
  projectile: {
    key: 'projectile',
    title: 'Projectile Motion Lab',
    subtitle: 'Launch a ball and measure range, height and time of flight',
    formula: 'R = u²·sin(2θ)/g',
  },
  'motion-graph': {
    key: 'motion-graph',
    title: 'Velocity–Time Graph Lab',
    subtitle: 'See acceleration draw the graph and distance appear as area',
    formula: 'v = u + at',
  },
  force: {
    key: 'force',
    title: "Newton's Second Law Lab",
    subtitle: 'Push the cart: force and mass decide the acceleration',
    formula: 'F = ma',
  },
  wave: {
    key: 'wave',
    title: 'Wave Motion Lab',
    subtitle: 'Shape a wave and connect amplitude, frequency and wavelength',
    formula: 'v = fλ',
  },
  circuit: {
    key: 'circuit',
    title: "Ohm's Law Circuit Lab",
    subtitle: 'Drive charge round a loop with voltage and resistance',
    formula: 'V = IR',
  },
  'light-ray': {
    key: 'light-ray',
    title: 'Reflection Ray Lab',
    subtitle: 'Aim light at a mirror and verify the law of reflection',
    formula: 'θi = θr',
  },
  'energy-ramp': {
    key: 'energy-ramp',
    title: 'Energy Conversion Lab',
    subtitle: 'Roll a ball down a ramp: potential energy becomes kinetic',
    formula: 'PE = mgh, KE = ½mv²',
  },
  'gas-law': {
    key: 'gas-law',
    title: "Boyle's Law Piston Lab",
    subtitle: 'Squeeze gas in a piston and watch pressure respond',
    formula: 'P₁V₁ = P₂V₂',
  },
};

/**
 * Resolve the best simulation for a physics lesson from its title + topic.
 * Returns null when no lab matches (e.g. Magnetism, Nuclear Physics),
 * in which case the lesson keeps its regular visual blocks.
 */
export function resolvePhysicsSimulation(title: string, topic: string): PhysicsSimKey | null {
  const source = `${title} ${topic}`.toLowerCase();

  if (/(projectile|trajectory|ballistics)/.test(source)) return 'projectile';
  if (/(wave|sound|oscillation|frequency|vibration)/.test(source)) return 'wave';
  if (/(light|optic|reflection|refraction|ray|mirror|lens)/.test(source)) return 'light-ray';
  if (/(electric|circuit|current|voltage|resistance|ohm)/.test(source)) return 'circuit';
  if (/(heat|temperature|gas|pressure|thermal)/.test(source)) return 'gas-law';
  if (/(energy|power)/.test(source)) return 'energy-ramp';
  if (/(force|newton|friction|weight|thrust)/.test(source)) return 'force';
  if (/(field|gravity|gravitation)/.test(source)) return 'projectile';
  if (/(motion|velocity|acceleration|speed|kinematic|distance-time)/.test(source)) return 'motion-graph';

  return null;
}
