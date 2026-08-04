import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { PanResponder, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Line, Path, Polygon, Rect, Text as SvgText, G } from 'react-native-svg';
import { Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react-native';
import {
  PHYSICS_SIM_META,
  resolvePhysicsSimulation,
  type PhysicsSimKey,
  type PhysicsSimMeta,
} from '@/lib/physicsSims';
import type { LessonTheme } from './design';

/**
 * Interactive physics simulations.
 *
 * Each simulation is a self-contained, touch-friendly lab built on
 * react-native-svg so it renders identically on mobile and web. Every sim
 * follows the same teaching pattern from the StudyFlow philosophy:
 *
 *   play with the variables -> watch the model respond -> read the numbers
 *
 * so the model reinforces the formula instead of replacing it.
 */

export { PHYSICS_SIM_META, resolvePhysicsSimulation };
export type { PhysicsSimKey, PhysicsSimMeta };

function fmt(value: number, dp = 1) {
  return value.toFixed(dp);
}

/* ------------------------------------------------------------------------ */
/*  Simulation framework                                                     */
/* ------------------------------------------------------------------------ */

function useSimClock(playing: boolean): [number, () => void] {
  const [time, setTime] = useState(0);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = Date.now();
    const loop = () => {
      const now = Date.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setTime((prev) => prev + dt);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const reset = useCallback(() => setTime(0), []);
  return [time, reset];
}

interface SimSliderProps {
  theme: LessonTheme;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  dp?: number;
  accent?: string;
  onChange: (value: number) => void;
}

export function SimSlider({ theme, label, value, min, max, step, unit, dp = 1, accent, onChange }: SimSliderProps) {
  const [width, setWidth] = useState(0);
  const color = accent ?? theme.accent;

  const clampValue = useCallback(
    (next: number) => {
      const snapped = Math.round(Math.min(max, Math.max(min, next)) / step) * step;
      return Number(snapped.toFixed(4));
    },
    [max, min, step],
  );

  const setFromLocation = useCallback(
    (locationX: number) => {
      if (width <= 0) return;
      const ratio = Math.max(0, Math.min(1, locationX / width));
      onChange(clampValue(min + ratio * (max - min)));
    },
    [clampValue, max, min, onChange, width],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => setFromLocation(event.nativeEvent.locationX),
        onPanResponderMove: (event) => setFromLocation(event.nativeEvent.locationX),
      }),
    [setFromLocation],
  );

  const ratio = max > min ? (value - min) / (max - min) : 0;

  return (
    <View style={styles.sliderBlock}>
      <View style={styles.sliderHeader}>
        <Text style={[styles.sliderLabel, { color: theme.muted }]}>{label}</Text>
        <View style={styles.sliderValueWrap}>
          <TouchableOpacity
            style={[styles.stepperBtn, { backgroundColor: theme.shellRaised, borderColor: theme.border }]}
            onPress={() => onChange(clampValue(value - step))}
            activeOpacity={0.85}
            accessibilityLabel={`Decrease ${label}`}
          >
            <Minus size={13} color={theme.text} strokeWidth={2.4} />
          </TouchableOpacity>
          <Text style={[styles.sliderValue, { color }]}>
            {fmt(value, dp)}
            {unit ? ` ${unit}` : ''}
          </Text>
          <TouchableOpacity
            style={[styles.stepperBtn, { backgroundColor: theme.shellRaised, borderColor: theme.border }]}
            onPress={() => onChange(clampValue(value + step))}
            activeOpacity={0.85}
            accessibilityLabel={`Increase ${label}`}
          >
            <Plus size={13} color={theme.text} strokeWidth={2.4} />
          </TouchableOpacity>
        </View>
      </View>
      <View
        style={styles.sliderTrackWrap}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        {...panResponder.panHandlers}
      >
        <View style={[styles.sliderTrack, { backgroundColor: theme.border }]} />
        <View style={[styles.sliderFill, { backgroundColor: color, width: `${ratio * 100}%` }]} />
        <View
          style={[
            styles.sliderKnob,
            {
              backgroundColor: color,
              borderColor: theme.card,
              left: `${ratio * 100}%`,
            },
          ]}
        />
      </View>
    </View>
  );
}

export interface SimReadout {
  label: string;
  value: string;
}

interface SimFrameProps {
  theme: LessonTheme;
  meta: PhysicsSimMeta;
  playing: boolean;
  onTogglePlay: () => void;
  onReset: () => void;
  readouts: SimReadout[];
  visual: ReactNode;
  controls: ReactNode;
}

function SimFrame({ theme, meta, playing, onTogglePlay, onReset, readouts, visual, controls }: SimFrameProps) {
  return (
    <View style={[styles.simFrame, { backgroundColor: theme.cardAlt, borderColor: theme.border }]}>
      <View style={styles.simHeader}>
        <View style={styles.simHeaderText}>
          <Text style={[styles.simSubtitle, { color: theme.muted }]}>{meta.subtitle}</Text>
        </View>
        <View style={styles.simHeaderActions}>
          <TouchableOpacity
            style={[styles.simActionBtn, { backgroundColor: theme.shellRaised, borderColor: theme.border }]}
            onPress={onReset}
            activeOpacity={0.85}
            accessibilityLabel="Reset simulation"
          >
            <RotateCcw size={15} color={theme.text} strokeWidth={2.2} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.simActionBtn, styles.simPlayBtn, { backgroundColor: theme.accentStrong }]}
            onPress={onTogglePlay}
            activeOpacity={0.88}
            accessibilityLabel={playing ? 'Pause simulation' : 'Play simulation'}
          >
            {playing ? (
              <Pause size={15} color="#FFFFFF" strokeWidth={2.4} />
            ) : (
              <Play size={15} color="#FFFFFF" strokeWidth={2.4} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.simStage, { backgroundColor: theme.isDark ? '#08111F' : '#F4F8FD', borderColor: theme.border }]}>
        {visual}
      </View>

      <View style={styles.simControls}>{controls}</View>

      <View style={styles.readoutGrid}>
        {readouts.map((readout) => (
          <View
            key={readout.label}
            style={[styles.readoutTile, { backgroundColor: theme.card, borderColor: theme.border }]}
          >
            <Text style={[styles.readoutValue, { color: theme.accent }]}>{readout.value}</Text>
            <Text style={[styles.readoutLabel, { color: theme.muted }]}>{readout.label}</Text>
          </View>
        ))}
        <View style={[styles.readoutTile, styles.readoutFormula, { backgroundColor: theme.accentSoft, borderColor: `${theme.accent}44` }]}>
          <Text style={[styles.readoutValue, { color: theme.accent }]}>{meta.formula}</Text>
          <Text style={[styles.readoutLabel, { color: theme.muted }]}>Key relation</Text>
        </View>
      </View>
    </View>
  );
}

function useSimTheme(theme: LessonTheme) {
  return {
    axis: theme.isDark ? '#64748B' : '#94A3B8',
    label: theme.isDark ? '#CBD5E1' : '#475569',
    grid: theme.isDark ? '#1C2B43' : '#D9E3F0',
    accent: theme.accent,
    warn: theme.warning,
    info: theme.info,
    success: theme.success,
    card: theme.card,
  };
}

/* ------------------------------------------------------------------------ */
/*  1. Projectile motion                                                     */
/* ------------------------------------------------------------------------ */

export function ProjectileSimulation({ theme }: { theme: LessonTheme }) {
  const [speed, setSpeed] = useState(20);
  const [angle, setAngle] = useState(45);
  const [playing, setPlaying] = useState(true);
  const [time, resetClock] = useSimClock(playing);
  const colors = useSimTheme(theme);

  const g = 10;
  const rad = (angle * Math.PI) / 180;
  const ux = speed * Math.cos(rad);
  const uy = speed * Math.sin(rad);
  const flightTime = (2 * uy) / g;
  const range = ux * flightTime;
  const maxHeight = (uy * uy) / (2 * g);

  const groundY = 180;
  const left = 26;
  const right = 306;
  const top = 18;
  const scaleX = range > 0.5 ? (right - left) / range : (right - left) / 50;
  const scaleY = maxHeight > 0.5 ? (groundY - top) / maxHeight : (groundY - top) / 50;
  const scale = Math.min(scaleX, scaleY);

  const toX = (x: number) => left + x * scale;
  const toY = (y: number) => groundY - y * scale;

  const pathPoints = useMemo(() => {
    const points: string[] = [];
    const samples = 48;
    for (let i = 0; i <= samples; i += 1) {
      const t = (flightTime * i) / samples;
      const x = ux * t;
      const y = Math.max(0, uy * t - 0.5 * g * t * t);
      points.push(`${i === 0 ? 'M' : 'L'}${toX(x).toFixed(1)} ${toY(y).toFixed(1)}`);
    }
    return points.join(' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flightTime, ux, uy, scale]);

  const cycle = flightTime + 0.8;
  const t = flightTime > 0 ? time % cycle : 0;
  const airborne = t <= flightTime;
  const ballX = ux * Math.min(t, flightTime);
  const ballY = Math.max(0, uy * Math.min(t, flightTime) - 0.5 * g * Math.min(t, flightTime) ** 2);

  const arrowLen = 14 + speed * 0.9;

  return (
    <SimFrame
      theme={theme}
      meta={PHYSICS_SIM_META.projectile}
      playing={playing}
      onTogglePlay={() => setPlaying((prev) => !prev)}
      onReset={resetClock}
      readouts={[
        { label: 'Range', value: `${fmt(range)} m` },
        { label: 'Max height', value: `${fmt(maxHeight)} m` },
        { label: 'Flight time', value: `${fmt(flightTime)} s` },
      ]}
      visual={
        <Svg width="100%" height={200} viewBox="0 0 320 200">
          <Line x1="12" y1={groundY} x2="312" y2={groundY} stroke={colors.axis} strokeWidth="2.5" />
          <Path d={pathPoints} stroke={colors.accent} strokeWidth="2.5" strokeDasharray="5 5" fill="none" opacity="0.75" />
          <Line
            x1={toX(0)}
            y1={toY(0)}
            x2={toX(0) + arrowLen * Math.cos(rad)}
            y2={toY(0) - arrowLen * Math.sin(rad)}
            stroke={colors.warn}
            strokeWidth="3"
          />
          <Circle cx={toX(ballX)} cy={toY(ballY)} r="7" fill={airborne ? colors.accent : colors.warn} />
          <Circle cx={toX(ballX)} cy={toY(ballY)} r="11" fill={colors.accent} opacity="0.2" />
          <SvgText x={left} y={groundY + 18} fill={colors.label} fontSize="11">
            launch
          </SvgText>
          <SvgText x={Math.min(toX(range) - 26, 268)} y={groundY + 18} fill={colors.label} fontSize="11">
            {`${fmt(range)} m`}
          </SvgText>
          {maxHeight > 1 ? (
            <SvgText x={toX(range / 2) + 8} y={Math.max(top + 4, toY(maxHeight) - 8)} fill={colors.label} fontSize="11">
              {`peak ${fmt(maxHeight)} m`}
            </SvgText>
          ) : null}
        </Svg>
      }
      controls={
        <>
          <SimSlider theme={theme} label="Launch speed u" value={speed} min={5} max={40} step={5} unit="m/s" dp={0} onChange={setSpeed} />
          <SimSlider theme={theme} label="Launch angle θ" value={angle} min={15} max={75} step={5} unit="°" dp={0} accent={theme.warning} onChange={setAngle} />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------ */
/*  2. Velocity–time graph                                                   */
/* ------------------------------------------------------------------------ */

export function MotionGraphSimulation({ theme }: { theme: LessonTheme }) {
  const [initialV, setInitialV] = useState(2);
  const [accel, setAccel] = useState(2);
  const [playing, setPlaying] = useState(true);
  const [time, resetClock] = useSimClock(playing);
  const colors = useSimTheme(theme);

  const duration = 10;
  const finalV = initialV + accel * duration;
  const distance = initialV * duration + 0.5 * accel * duration * duration;

  const gx = (t: number) => 40 + (t / duration) * 256;
  const vCeil = Math.max(10, Math.ceil(finalV / 5) * 5);
  const gy = (v: number) => 176 - (v / vCeil) * 146;

  const sweep = Math.min(1, time / 3.5);
  const sweepT = sweep * duration;

  const linePath = useMemo(() => {
    if (sweepT <= 0) return '';
    const segments: string[] = [`M${gx(0).toFixed(1)} ${gy(initialV).toFixed(1)}`];
    const steps = 40;
    for (let i = 1; i <= steps; i += 1) {
      const t = (sweepT * i) / steps;
      segments.push(`L${gx(t).toFixed(1)} ${gy(initialV + accel * t).toFixed(1)}`);
    }
    return segments.join(' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sweepT, initialV, accel, vCeil]);

  const areaPolygon =
    sweepT > 0
      ? `${gx(0)},${gy(0)} ${linePath
          .slice(1)
          .split('L')
          .map((pair, index) => {
            const coords = pair.replace('M', '').trim();
            return index === 0 ? `${gx(0)},${gy(initialV)}` : coords;
          })
          .join(' ')} ${gx(sweepT)},${gy(0)}`
      : '';

  return (
    <SimFrame
      theme={theme}
      meta={PHYSICS_SIM_META['motion-graph']}
      playing={playing}
      onTogglePlay={() => setPlaying((prev) => !prev)}
      onReset={resetClock}
      readouts={[
        { label: 'Final velocity', value: `${fmt(finalV)} m/s` },
        { label: 'Distance (area)', value: `${fmt(distance, 0)} m` },
        { label: 'Gradient a', value: `${fmt(accel)} m/s²` },
      ]}
      visual={
        <Svg width="100%" height={200} viewBox="0 0 320 200">
          {[0, 0.25, 0.5, 0.75, 1].map((fraction) => (
            <Line key={fraction} x1="40" x2="296" y1={gy(fraction * vCeil)} y2={gy(fraction * vCeil)} stroke={colors.grid} strokeWidth="1" />
          ))}
          <Line x1="40" y1={gy(0)} x2="300" y2={gy(0)} stroke={colors.axis} strokeWidth="2.5" />
          <Line x1="40" y1={gy(0)} x2="40" y2={gy(vCeil) - 6} stroke={colors.axis} strokeWidth="2.5" />
          {areaPolygon ? <Polygon points={areaPolygon} fill={colors.accent} opacity="0.16" /> : null}
          {linePath ? <Path d={linePath} stroke={colors.accent} strokeWidth="4" fill="none" /> : null}
          <Circle cx={gx(sweepT)} cy={gy(initialV + accel * sweepT)} r="6" fill={colors.warn} />
          <SvgText x="14" y={gy(vCeil) + 4} fill={colors.label} fontSize="11">
            {`v (m/s)`}
          </SvgText>
          <SvgText x={gx(duration) - 52} y={gy(0) + 16} fill={colors.label} fontSize="11">
            {`${duration} s`}
          </SvgText>
          <SvgText x="14" y={gy(0) + 4} fill={colors.label} fontSize="10">
            0
          </SvgText>
        </Svg>
      }
      controls={
        <>
          <SimSlider theme={theme} label="Initial velocity u" value={initialV} min={0} max={10} step={1} unit="m/s" dp={0} onChange={setInitialV} />
          <SimSlider theme={theme} label="Acceleration a" value={accel} min={0} max={4} step={0.5} unit="m/s²" accent={theme.warning} onChange={setAccel} />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------ */
/*  3. Newton's second law                                                   */
/* ------------------------------------------------------------------------ */

export function ForceSimulation({ theme }: { theme: LessonTheme }) {
  const [force, setForce] = useState(10);
  const [mass, setMass] = useState(2);
  const [playing, setPlaying] = useState(true);
  const [time, resetClock] = useSimClock(playing);
  const colors = useSimTheme(theme);

  const acceleration = force / mass;
  const trackMetres = 40;
  const timeAcross = acceleration > 0 ? Math.sqrt((2 * trackMetres) / acceleration) : 0;
  const t = timeAcross > 0 ? time % (timeAcross + 0.7) : 0;
  const runT = Math.min(t, timeAcross);
  const position = Math.min(trackMetres, 0.5 * acceleration * runT * runT);
  const velocity = acceleration * runT;

  const cartW = Math.min(52, 26 + mass * 2.4);
  const px = 34 + (position / trackMetres) * (240 - cartW);
  const arrow = Math.min(64, 16 + force * 2.2);

  return (
    <SimFrame
      theme={theme}
      meta={PHYSICS_SIM_META.force}
      playing={playing}
      onTogglePlay={() => setPlaying((prev) => !prev)}
      onReset={resetClock}
      readouts={[
        { label: 'Acceleration', value: `${fmt(acceleration, 2)} m/s²` },
        { label: 'Speed v = at', value: `${fmt(velocity)} m/s` },
        { label: 'Track', value: `${trackMetres} m` },
      ]}
      visual={
        <Svg width="100%" height={200} viewBox="0 0 320 200">
          {[0, 10, 20, 30, 40].map((m) => (
            <G key={m}>
              <Line x1={34 + (m / trackMetres) * 240} y1="132" x2={34 + (m / trackMetres) * 240} y2="140" stroke={colors.axis} strokeWidth="2" />
              <SvgText x={34 + (m / trackMetres) * 240 - 8} y="154" fill={colors.label} fontSize="10">
                {`${m} m`}
              </SvgText>
            </G>
          ))}
          <Line x1="24" y1="128" x2="306" y2="128" stroke={colors.axis} strokeWidth="2.5" />
          <Line x1={px + cartW + 6} y1="88" x2={px + cartW + 6 + arrow} y2="88" stroke={colors.warn} strokeWidth="4" />
          <Path d={`M${px + cartW + 6 + arrow} 88 l-9 -5 v10 Z`} fill={colors.warn} />
          <SvgText x={px + cartW + 8} y="76" fill={colors.warn} fontSize="11" fontWeight="700">
            {`F = ${force} N`}
          </SvgText>
          <Rect x={px} y="96" width={cartW} height="28" rx="7" fill={colors.accent} />
          <Circle cx={px + 10} cy="128" r="6" fill={colors.label} />
          <Circle cx={px + cartW - 10} cy="128" r="6" fill={colors.label} />
          <SvgText x={px + 6} y="114" fill="#FFFFFF" fontSize="11" fontWeight="700">
            {`${mass} kg`}
          </SvgText>
        </Svg>
      }
      controls={
        <>
          <SimSlider theme={theme} label="Applied force F" value={force} min={2} max={20} step={2} unit="N" dp={0} onChange={setForce} />
          <SimSlider theme={theme} label="Mass m" value={mass} min={1} max={10} step={1} unit="kg" dp={0} accent={theme.warning} onChange={setMass} />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------ */
/*  4. Wave motion                                                           */
/* ------------------------------------------------------------------------ */

export function WaveSimulation({ theme }: { theme: LessonTheme }) {
  const [amplitude, setAmplitude] = useState(0.6);
  const [frequency, setFrequency] = useState(1);
  const [playing, setPlaying] = useState(true);
  const [time, resetClock] = useSimClock(playing);
  const colors = useSimTheme(theme);

  const speed = 8;
  const wavelength = speed / frequency;
  const period = 1 / frequency;
  const ampPx = amplitude * 42;
  const wavesAcross = 1 + frequency;
  const lambdaPx = 296 / wavesAcross;

  const wavePath = useMemo(() => {
    const segments: string[] = [];
    const steps = 96;
    for (let i = 0; i <= steps; i += 1) {
      const x = 12 + (296 * i) / steps;
      const phase = (2 * Math.PI * (x - 12)) / lambdaPx - 2 * Math.PI * frequency * time;
      const y = 100 - ampPx * Math.sin(phase);
      segments.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return segments.join(' ');
  }, [ampPx, frequency, lambdaPx, time]);

  const crestA = 12 + lambdaPx * 0.25;
  const crestB = crestA + lambdaPx;

  return (
    <SimFrame
      theme={theme}
      meta={PHYSICS_SIM_META.wave}
      playing={playing}
      onTogglePlay={() => setPlaying((prev) => !prev)}
      onReset={resetClock}
      readouts={[
        { label: 'Period T', value: `${fmt(period, 2)} s` },
        { label: 'Wavelength λ', value: `${fmt(wavelength)} m` },
        { label: 'Speed v', value: `${speed} m/s` },
      ]}
      visual={
        <Svg width="100%" height={200} viewBox="0 0 320 200">
          <Line x1="12" y1="100" x2="308" y2="100" stroke={colors.grid} strokeWidth="1.5" />
          <Path d={wavePath} stroke={colors.accent} strokeWidth="3.5" fill="none" />
          <Line x1={crestA} y1={100 - ampPx} x2={crestA} y2={100} stroke={colors.warn} strokeWidth="1.5" strokeDasharray="4 4" />
          <Line x1={crestB} y1={100 - ampPx} x2={crestB} y2={100} stroke={colors.warn} strokeWidth="1.5" strokeDasharray="4 4" />
          <Path d={`M${crestA} 26 h${lambdaPx}`} stroke={colors.warn} strokeWidth="2" fill="none" />
          <SvgText x={crestA + lambdaPx / 2 - 6} y="18" fill={colors.warn} fontSize="11" fontWeight="700">
            λ
          </SvgText>
          <SvgText x="16" y={100 - ampPx - 6} fill={colors.label} fontSize="10">
            {`A × ${fmt(amplitude)}`}
          </SvgText>
        </Svg>
      }
      controls={
        <>
          <SimSlider theme={theme} label="Amplitude A" value={amplitude} min={0.2} max={1} step={0.1} unit="" dp={1} onChange={setAmplitude} />
          <SimSlider theme={theme} label="Frequency f" value={frequency} min={0.5} max={2.5} step={0.25} unit="Hz" dp={2} accent={theme.warning} onChange={setFrequency} />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------ */
/*  5. Ohm's law circuit                                                     */
/* ------------------------------------------------------------------------ */

export function CircuitSimulation({ theme }: { theme: LessonTheme }) {
  const [voltage, setVoltage] = useState(6);
  const [resistance, setResistance] = useState(12);
  const [playing, setPlaying] = useState(true);
  const [time, resetClock] = useSimClock(playing);
  const colors = useSimTheme(theme);

  const current = voltage / resistance;
  const power = voltage * current;

  const left = 44;
  const right = 276;
  const top = 36;
  const bottom = 164;
  const perimeter = 2 * (right - left) + 2 * (bottom - top);

  const pointAt = useCallback(
    (distance: number) => {
      let d = ((distance % perimeter) + perimeter) % perimeter;
      const w = right - left;
      const h = bottom - top;
      if (d < w) return { x: left + d, y: top };
      d -= w;
      if (d < h) return { x: right, y: top + d };
      d -= h;
      if (d < w) return { x: right - d, y: bottom };
      d -= w;
      return { x: left, y: bottom - d };
    },
    [bottom, left, perimeter, right, top],
  );

  const chargeCount = 10;
  const drift = playing ? current * 26 : 0;

  return (
    <SimFrame
      theme={theme}
      meta={PHYSICS_SIM_META.circuit}
      playing={playing}
      onTogglePlay={() => setPlaying((prev) => !prev)}
      onReset={resetClock}
      readouts={[
        { label: 'Current I', value: `${fmt(current, 2)} A` },
        { label: 'Power P', value: `${fmt(power, 2)} W` },
        { label: 'Ratio V/I', value: `${resistance} Ω` },
      ]}
      visual={
        <Svg width="100%" height={200} viewBox="0 0 320 200">
          <Rect x={left} y={top} width={right - left} height={bottom - top} rx="10" fill="none" stroke={colors.axis} strokeWidth="2.5" />
          {/* battery */}
          <Line x1={left - 0.5} y1="84" x2={left - 0.5} y2="116" stroke={colors.axis} strokeWidth="10" opacity="0" />
          <Line x1={left - 4} y1="86" x2={left - 4} y2="114" stroke={colors.warn} strokeWidth="3" />
          <Line x1={left + 4} y1="92" x2={left + 4} y2="108" stroke={colors.warn} strokeWidth="6" />
          <SvgText x={left - 26} y="82" fill={colors.warn} fontSize="11" fontWeight="700">
            {`${fmt(voltage)} V`}
          </SvgText>
          {/* resistor */}
          <Path
            d={`M${(left + right) / 2 - 42} ${top} l8 -8 l10 16 l10 -16 l10 16 l10 -16 l10 16 l8 -8`}
            stroke={colors.info}
            strokeWidth="3"
            fill="none"
          />
          <SvgText x={(left + right) / 2 - 30} y={top - 16} fill={colors.info} fontSize="11" fontWeight="700">
            {`R = ${resistance} Ω`}
          </SvgText>
          {/* ammeter */}
          <Circle cx={(left + right) / 2} cy={bottom} r="14" fill={colors.card} stroke={colors.success} strokeWidth="2.5" />
          <SvgText x={(left + right) / 2 - 4} y={bottom + 4} fill={colors.success} fontSize="12" fontWeight="700">
            A
          </SvgText>
          {/* charges */}
          {Array.from({ length: chargeCount }).map((_, index) => {
            const distance = (perimeter / chargeCount) * index + time * drift;
            const point = pointAt(distance);
            return <Circle key={index} cx={point.x} cy={point.y} r="4.5" fill={colors.accent} />;
          })}
          <SvgText x={right - 46} y={bottom + 32} fill={colors.label} fontSize="10">
            charge flow ∝ I
          </SvgText>
        </Svg>
      }
      controls={
        <>
          <SimSlider theme={theme} label="Voltage V" value={voltage} min={1.5} max={12} step={1.5} unit="V" dp={1} onChange={setVoltage} />
          <SimSlider theme={theme} label="Resistance R" value={resistance} min={2} max={24} step={2} unit="Ω" dp={0} accent={theme.warning} onChange={setResistance} />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------ */
/*  6. Reflection of light                                                   */
/* ------------------------------------------------------------------------ */

export function LightRaySimulation({ theme }: { theme: LessonTheme }) {
  const [incidence, setIncidence] = useState(40);
  const [playing, setPlaying] = useState(true);
  const [time, resetClock] = useSimClock(playing);
  const colors = useSimTheme(theme);

  const ox = 160;
  const oy = 152;
  const rayLen = 108;
  const rad = (incidence * Math.PI) / 180;

  const start = { x: ox - rayLen * Math.sin(rad), y: oy - rayLen * Math.cos(rad) };
  const end = { x: ox + rayLen * Math.sin(rad), y: oy - rayLen * Math.cos(rad) };

  const cycleT = (time % 2.6) / 2.6;
  const incoming = cycleT < 0.5 ? cycleT * 2 : 1;
  const outgoing = cycleT < 0.5 ? 0 : (cycleT - 0.5) * 2;
  const pulse = {
    x: cycleT < 0.5 ? start.x + (ox - start.x) * incoming : ox + (end.x - ox) * outgoing,
    y: cycleT < 0.5 ? start.y + (oy - start.y) * incoming : oy + (end.y - oy) * outgoing,
  };

  return (
    <SimFrame
      theme={theme}
      meta={PHYSICS_SIM_META['light-ray']}
      playing={playing}
      onTogglePlay={() => setPlaying((prev) => !prev)}
      onReset={resetClock}
      readouts={[
        { label: 'Angle i', value: `${incidence}°` },
        { label: 'Angle r', value: `${incidence}°` },
        { label: 'Verdict', value: 'i = r ✓' },
      ]}
      visual={
        <Svg width="100%" height={200} viewBox="0 0 320 200">
          <Rect x="24" y={oy} width="272" height="8" rx="4" fill={colors.grid} />
          <Rect x="24" y={oy} width="272" height="3" rx="1.5" fill={colors.info} opacity="0.6" />
          <Line x1={ox} y1={oy - 118} x2={ox} y2={oy} stroke={colors.label} strokeWidth="1.5" strokeDasharray="5 5" />
          <SvgText x={ox + 6} y={oy - 110} fill={colors.label} fontSize="10">
            normal
          </SvgText>
          <Line x1={start.x} y1={start.y} x2={ox} y2={oy} stroke={colors.warn} strokeWidth="3" opacity="0.85" />
          <Line x1={ox} y1={oy} x2={end.x} y2={end.y} stroke={colors.accent} strokeWidth="3" opacity="0.9" />
          <Path
            d={`M${ox - 34 * Math.sin(rad)} ${oy - 34 * Math.cos(rad)} A34 34 0 0 1 ${ox} ${oy - 34}`}
            stroke={colors.warn}
            strokeWidth="2"
            fill="none"
          />
          <Path
            d={`M${ox} ${oy - 34} A34 34 0 0 1 ${ox + 34 * Math.sin(rad)} ${oy - 34 * Math.cos(rad)}`}
            stroke={colors.accent}
            strokeWidth="2"
            fill="none"
          />
          <SvgText x={ox - 34} y={oy - 44} fill={colors.warn} fontSize="12" fontWeight="700">
            i
          </SvgText>
          <SvgText x={ox + 18} y={oy - 44} fill={colors.accent} fontSize="12" fontWeight="700">
            r
          </SvgText>
          {playing ? <Circle cx={pulse.x} cy={pulse.y} r="5" fill="#FDE047" /> : <Circle cx={start.x} cy={start.y} r="5" fill="#FDE047" />}
          <SvgText x="26" y={oy + 26} fill={colors.label} fontSize="10">
            mirror
          </SvgText>
        </Svg>
      }
      controls={
        <SimSlider theme={theme} label="Angle of incidence i" value={incidence} min={15} max={75} step={5} unit="°" dp={0} onChange={setIncidence} />
      }
    />
  );
}

/* ------------------------------------------------------------------------ */
/*  7. Energy conversion on a ramp                                           */
/* ------------------------------------------------------------------------ */

export function EnergyRampSimulation({ theme }: { theme: LessonTheme }) {
  const [height, setHeight] = useState(4);
  const [mass, setMass] = useState(2);
  const [playing, setPlaying] = useState(true);
  const [time, resetClock] = useSimClock(playing);
  const colors = useSimTheme(theme);

  const g = 10;
  // 6 m base ramp whose height the learner controls; a = g·sinθ = g·h/L
  const rampLength = Math.sqrt(36 + height * height);
  const inclineAccel = g * (height / rampLength);
  const timeDown = Math.sqrt((2 * rampLength) / inclineAccel);
  const t = time % (timeDown + 0.8);
  const rollT = Math.min(t, timeDown);
  const travelled = Math.min(rampLength, 0.5 * inclineAccel * rollT * rollT);
  const fraction = travelled / rampLength;

  const topX = 56;
  const topY = 168 - height * 13;
  const baseX = 286;
  const baseY = 168;

  const ballX = topX + (baseX - topX) * fraction;
  const ballY = topY + (baseY - topY) * fraction - 8;

  const velocity = Math.sqrt(2 * g * Math.max(0, (1 - fraction) * height));
  const ke = 0.5 * mass * velocity * velocity;
  const pe = mass * g * Math.max(0, (1 - fraction) * height);
  const total = mass * g * height;

  const barMax = 84;
  const peBar = total > 0 ? (pe / total) * barMax : 0;
  const keBar = total > 0 ? (ke / total) * barMax : 0;

  return (
    <SimFrame
      theme={theme}
      meta={PHYSICS_SIM_META['energy-ramp']}
      playing={playing}
      onTogglePlay={() => setPlaying((prev) => !prev)}
      onReset={resetClock}
      readouts={[
        { label: 'PE at top', value: `${fmt(total, 0)} J` },
        { label: 'KE at bottom', value: `${fmt(total, 0)} J` },
        { label: 'v at bottom', value: `${fmt(Math.sqrt(2 * g * height), 2)} m/s` },
      ]}
      visual={
        <Svg width="100%" height={200} viewBox="0 0 320 200">
          <Line x1="16" y1={baseY} x2="306" y2={baseY} stroke={colors.axis} strokeWidth="2.5" />
          <Polygon points={`${topX},${baseY} ${topX},${topY} ${baseX},${baseY}`} fill={colors.grid} opacity="0.5" />
          <Line x1={topX} y1={topY} x2={baseX} y2={baseY} stroke={colors.axis} strokeWidth="3" />
          <Line x1={topX - 8} y1={topY} x2={topX} y2={topY} stroke={colors.grid} strokeWidth="1.5" strokeDasharray="3 4" />
          <Line x1={topX - 8} y1={baseY} x2={topX - 8} y2={topY} stroke={colors.grid} strokeWidth="1.5" strokeDasharray="3 4" />
          <SvgText x={Math.max(4, topX - 34)} y={topY + 4} fill={colors.label} fontSize="10">
            {`h = ${height} m`}
          </SvgText>
          <Circle cx={ballX} cy={ballY} r="9" fill={colors.accent} />
          {/* energy bars */}
          <Rect x={216} y={40} width="26" height={barMax} rx="5" fill={colors.grid} opacity="0.55" />
          <Rect x={248} y={40} width="26" height={barMax} rx="5" fill={colors.grid} opacity="0.55" />
          <Rect x={216} y={40 + (barMax - peBar)} width="26" height={peBar} rx="5" fill={colors.info} />
          <Rect x={248} y={40 + (barMax - keBar)} width="26" height={keBar} rx="5" fill={colors.warn} />
          <SvgText x="216" y="34" fill={colors.info} fontSize="10" fontWeight="700">
            PE
          </SvgText>
          <SvgText x="250" y="34" fill={colors.warn} fontSize="10" fontWeight="700">
            KE
          </SvgText>
          <SvgText x="216" y="142" fill={colors.label} fontSize="10">
            {`${fmt(pe, 0)} J / ${fmt(ke, 0)} J`}
          </SvgText>
        </Svg>
      }
      controls={
        <>
          <SimSlider theme={theme} label="Ramp height h" value={height} min={1} max={10} step={1} unit="m" dp={0} onChange={setHeight} />
          <SimSlider theme={theme} label="Ball mass m" value={mass} min={1} max={5} step={1} unit="kg" dp={0} accent={theme.warning} onChange={setMass} />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------ */
/*  8. Boyle's law piston                                                    */
/* ------------------------------------------------------------------------ */

export function GasLawSimulation({ theme }: { theme: LessonTheme }) {
  const [volume, setVolume] = useState(1);
  const [playing, setPlaying] = useState(true);
  const [time] = useSimClock(playing);
  const colors = useSimTheme(theme);

  const k = 100; // kPa·L at constant temperature
  const pressure = k / volume;

  const cylLeft = 108;
  const cylRight = 212;
  const baseY = 176;
  const pistonY = baseY - volume * 108;
  const agitation = 0.5 + pressure / 60;

  const particles = useMemo(
    () =>
      Array.from({ length: 14 }).map((_, i) => ({
        seedX: (i * 37) % 90,
        seedY: (i * 53) % 90,
        phaseX: i * 0.7,
        phaseY: i * 1.1,
      })),
    [],
  );

  return (
    <SimFrame
      theme={theme}
      meta={PHYSICS_SIM_META['gas-law']}
      playing={playing}
      onTogglePlay={() => setPlaying((prev) => !prev)}
      onReset={() => setVolume(1)}
      readouts={[
        { label: 'Volume V', value: `${fmt(volume, 1)} L` },
        { label: 'Pressure P', value: `${fmt(pressure, 0)} kPa` },
        { label: 'P × V', value: `${fmt(pressure * volume, 0)} const` },
      ]}
      visual={
        <Svg width="100%" height={200} viewBox="0 0 320 200">
          <Line x1={cylLeft} y1="24" x2={cylLeft} y2={baseY} stroke={colors.axis} strokeWidth="3" />
          <Line x1={cylRight} y1="24" x2={cylRight} y2={baseY} stroke={colors.axis} strokeWidth="3" />
          <Line x1={cylLeft - 10} y1={baseY} x2={cylRight + 10} y2={baseY} stroke={colors.axis} strokeWidth="3" />
          {/* particles */}
          {particles.map((particle, i) => {
            const spanX = cylRight - cylLeft - 18;
            const spanY = baseY - 12 - (pistonY + 14);
            const jx = playing ? Math.sin(time * agitation * (1.4 + (i % 3) * 0.3) + particle.phaseX) * 9 : 0;
            const jy = playing ? Math.cos(time * agitation * (1.1 + (i % 4) * 0.25) + particle.phaseY) * 9 : 0;
            const px = cylLeft + 9 + ((particle.seedX + 90) % 90) / 90 * spanX * 0.92 + jx * 0.6;
            const py = pistonY + 14 + ((particle.seedY + 90) % 90) / 90 * spanY * 0.86 + jy * 0.5;
            return <Circle key={i} cx={px} cy={py} r="4" fill={colors.accent} opacity="0.9" />;
          })}
          {/* piston */}
          <Rect x={cylLeft - 2} y={pistonY} width={cylRight - cylLeft + 4} height="14" rx="4" fill={colors.warn} />
          <Line x1={160} y1={pistonY - 22} x2={160} y2={pistonY} stroke={colors.warn} strokeWidth="8" />
          <SvgText x={cylRight + 14} y={pistonY + 12} fill={colors.label} fontSize="10">
            {`V = ${fmt(volume, 1)} L`}
          </SvgText>
          <SvgText x="20" y="40" fill={colors.label} fontSize="10">
            {pressure > 150 ? 'particles slam the walls hard → high P' : 'fewer wall collisions → lower P'}
          </SvgText>
        </Svg>
      }
      controls={
        <SimSlider theme={theme} label="Gas volume V" value={volume} min={0.4} max={1.2} step={0.1} unit="L" dp={1} onChange={setVolume} />
      }
    />
  );
}

/* ------------------------------------------------------------------------ */
/*  Registry + public card                                                   */
/* ------------------------------------------------------------------------ */

const SIM_RENDERERS: Record<PhysicsSimKey, (props: { theme: LessonTheme }) => ReactNode> = {
  projectile: (props) => <ProjectileSimulation {...props} />,
  'motion-graph': (props) => <MotionGraphSimulation {...props} />,
  force: (props) => <ForceSimulation {...props} />,
  wave: (props) => <WaveSimulation {...props} />,
  circuit: (props) => <CircuitSimulation {...props} />,
  'light-ray': (props) => <LightRaySimulation {...props} />,
  'energy-ramp': (props) => <EnergyRampSimulation {...props} />,
  'gas-law': (props) => <GasLawSimulation {...props} />,
};

export function PhysicsLabCard({ simKey, theme }: { simKey: PhysicsSimKey; theme: LessonTheme }) {
  const render = SIM_RENDERERS[simKey];
  if (!render) return null;
  return render({ theme });
}

const styles = StyleSheet.create({
  simFrame: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 12,
    gap: 12,
  },
  simHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  simHeaderText: {
    flex: 1,
  },
  simSubtitle: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
  },
  simHeaderActions: {
    flexDirection: 'row',
    gap: 8,
  },
  simActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  simPlayBtn: {
    borderWidth: 0,
  },
  simStage: {
    borderWidth: 1,
    borderRadius: 14,
    overflow: 'hidden',
  },
  simControls: {
    gap: 10,
  },
  readoutGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  readoutTile: {
    flexGrow: 1,
    flexBasis: '28%',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 2,
  },
  readoutFormula: {
    flexBasis: '100%',
  },
  readoutValue: {
    fontSize: 14,
    fontWeight: '800',
  },
  readoutLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  sliderBlock: {
    gap: 6,
  },
  sliderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sliderLabel: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  sliderValueWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sliderValue: {
    fontSize: 13,
    fontWeight: '800',
    minWidth: 64,
    textAlign: 'center',
  },
  stepperBtn: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderTrackWrap: {
    height: 28,
    justifyContent: 'center',
  },
  sliderTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 6,
    borderRadius: 999,
  },
  sliderFill: {
    position: 'absolute',
    left: 0,
    height: 6,
    borderRadius: 999,
  },
  sliderKnob: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
    marginLeft: -10,
  },
});
