import { useCallback, useEffect, useState } from 'react';
import { Loader2, Pause, Play, RefreshCw, RotateCcw, Sparkles } from 'lucide-react';
import {
  detectLessonDiagramMode,
  type BuiltInDiagramMode,
  type DiagramMode,
} from '../lib/lessonTopicSync';
import { MathFormula } from './MathFormula';
import { SentencePhonetics } from './SentencePhonetics';
import { SpeakButton } from './SpeakButton';
import { VoiceRecorderCard } from './VoiceRecorderCard';
import type { LessonPlan, MistakeCategory, SpeechEvaluationResult } from '../types/phyEnglish';

interface GeneratedSimParam {
  symbol: string;
  labelVi: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultVal: number;
}

interface GeneratedSimulationSpec {
  titleVi: string;
  titleEn: string;
  formulaLatex: string;
  relationType: 'linear' | 'quadratic' | 'inverse' | 'sine' | 'sqrt';
  xSymbol: string;
  xLabel: string;
  xUnit: string;
  xMin: number;
  xMax: number;
  ySymbol: string;
  yLabel: string;
  yUnit: string;
  param1: GeneratedSimParam;
  param2: GeneratedSimParam & { enabled: boolean };
  shortTemplateEn: string;
  fullTemplateEn: string;
  explanationVi: string;
}

function evalGeneratedRelation(
  type: GeneratedSimulationSpec['relationType'],
  x: number,
  p1: number,
  p2: number
): number {
  switch (type) {
    case 'quadratic':
      return 0.5 * p1 * x * x + p2 * x;
    case 'inverse':
      return p1 / Math.max(0.15, x) + p2;
    case 'sine':
      return p1 * Math.sin(2 * Math.PI * Math.max(0.1, p2) * x);
    case 'sqrt':
      return p1 * Math.sqrt(Math.max(0, x)) + p2;
    case 'linear':
    default:
      return p1 * x + p2;
  }
}

function formatSimNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (Math.abs(n) >= 100) return n.toFixed(0);
  if (Math.abs(n) >= 10) return n.toFixed(1);
  return Number(n.toFixed(2)).toString();
}

function fillSimTemplate(
  template: string,
  vals: { p1: number; p2: number; xMid: number; yMid: number }
): string {
  return template
    .replace(/\{p1\}/g, formatSimNumber(vals.p1))
    .replace(/\{p2\}/g, formatSimNumber(vals.p2))
    .replace(/\{xMid\}/g, formatSimNumber(vals.xMid))
    .replace(/\{yMid\}/g, formatSimNumber(vals.yMid));
}

interface InteractivePhysicsDiagramProps {
  activeLesson: LessonPlan;
  voiceId: string;
  speed: number;
  recordingConsent: boolean;
  onGrantConsent: () => void;
  onSaveMistake: (mistake: {
    category: MistakeCategory;
    spokenContent: string;
    suggestedCorrection: string;
    explanationVi: string;
  }) => Promise<void>;
  onPracticeLogged?: (topic: string, score?: number) => void;
}

export function InteractivePhysicsDiagram({
  activeLesson,
  voiceId,
  speed,
  recordingConsent,
  onGrantConsent,
  onSaveMistake,
  onPracticeLogged,
}: InteractivePhysicsDiagramProps) {
  const recommendedMode = detectLessonDiagramMode(activeLesson);
  const [diagramMode, setDiagramMode] = useState<DiagramMode>(recommendedMode);
  const [practiceLength, setPracticeLength] = useState<'short' | 'full'>('short');

  // Auto-generated per-lesson simulation cache & live slider values
  const [generatedSims, setGeneratedSims] = useState<Record<string, GeneratedSimulationSpec>>({});
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [customP1, setCustomP1] = useState(2);
  const [customP2, setCustomP2] = useState(0);

  const currentGeneratedSim = generatedSims[activeLesson.id] || null;

  const requestLessonSimulation = useCallback(
    async (lesson: LessonPlan, forceRegenerate = false) => {
      if (!forceRegenerate && generatedSims[lesson.id]) {
        const cached = generatedSims[lesson.id];
        setCustomP1(cached.param1.defaultVal);
        setCustomP2(cached.param2?.enabled ? cached.param2.defaultVal : 0);
        setSimError(null);
        return;
      }
      setSimLoading(true);
      setSimError(null);
      try {
        const res = await fetch('/api/ai/generate-simulation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lessonTitle: lesson.title,
            grade: lesson.grade,
            formulas: lesson.formulas.slice(0, 6).map((f) => ({
              titleVi: f.titleVi,
              latex: f.latex,
              physicsMeaning: f.physicsMeaning,
            })),
            laws: lesson.laws.slice(0, 4).map((l) => ({
              nameVi: l.nameVi,
              levelStandard: l.levelClassroom || l.statementVi,
            })),
            terms: lesson.terms.slice(0, 12).map((t) => ({
              termEn: t.termEn,
              meaningVi: t.meaningVi,
            })),
          }),
        });
        const data = (await res.json()) as GeneratedSimulationSpec & { error?: string };
        if (!res.ok || data.error) {
          throw new Error(data.error || 'Không tự sinh được mô phỏng cho bài học này.');
        }
        // Defensive clamping so SVG ranges are always well-formed
        const safeMinX = Number.isFinite(data.xMin) ? data.xMin : 0;
        const safeMaxX =
          Number.isFinite(data.xMax) && data.xMax > safeMinX ? data.xMax : safeMinX + 10;
        const safeSpec: GeneratedSimulationSpec = {
          ...data,
          xMin: data.relationType === 'inverse' ? Math.max(0.5, safeMinX) : Math.max(0, safeMinX),
          xMax: Math.max(safeMinX + 1, safeMaxX),
          param1: {
            ...data.param1,
            min: Number.isFinite(data.param1?.min) ? data.param1.min : 1,
            max:
              Number.isFinite(data.param1?.max) && data.param1.max > (data.param1?.min ?? 1)
                ? data.param1.max
                : (data.param1?.min ?? 1) + 10,
            step:
              Number.isFinite(data.param1?.step) && data.param1.step > 0 ? data.param1.step : 0.5,
            defaultVal: Number.isFinite(data.param1?.defaultVal) ? data.param1.defaultVal : 2,
          },
          param2: {
            enabled: Boolean(data.param2?.enabled),
            symbol: data.param2?.symbol || 'b',
            labelVi: data.param2?.labelVi || 'Thông số phụ',
            unit: data.param2?.unit || '',
            min: Number.isFinite(data.param2?.min) ? data.param2.min : 0,
            max:
              Number.isFinite(data.param2?.max) && data.param2.max > (data.param2?.min ?? 0)
                ? data.param2.max
                : (data.param2?.min ?? 0) + 5,
            step:
              Number.isFinite(data.param2?.step) && data.param2.step > 0 ? data.param2.step : 0.5,
            defaultVal: Number.isFinite(data.param2?.defaultVal) ? data.param2.defaultVal : 0,
          },
        };
        setGeneratedSims((prev) => ({ ...prev, [lesson.id]: safeSpec }));
        setCustomP1(safeSpec.param1.defaultVal);
        setCustomP2(safeSpec.param2.enabled ? safeSpec.param2.defaultVal : 0);
      } catch (err) {
        setSimError(err instanceof Error ? err.message : 'Lỗi kết nối khi tự sinh mô phỏng.');
      } finally {
        setSimLoading(false);
      }
    },
    [generatedSims]
  );

  // Auto-sync simulation/graph immediately whenever the active lesson changes
  useEffect(() => {
    const nextMode = detectLessonDiagramMode(activeLesson);
    setDiagramMode(nextMode);
    setSimError(null);
    const cached = generatedSims[activeLesson.id];
    if (cached) {
      setCustomP1(cached.param1.defaultVal);
      setCustomP2(cached.param2.enabled ? cached.param2.defaultVal : 0);
    }
  }, [activeLesson.id, activeLesson.title]);

  // Automatically generate a tailored interactive graph when opening 'custom' mode
  useEffect(() => {
    if (diagramMode === 'custom' && !generatedSims[activeLesson.id] && !simLoading && !simError) {
      void requestLessonSimulation(activeLesson);
    }
  }, [diagramMode, activeLesson, generatedSims, simLoading, simError, requestLessonSimulation]);

  // 0. Free Fall (Grade 10 – Sự rơi tự do)
  const [dropHeight, setDropHeight] = useState(45); // m
  const [gravityG, setGravityG] = useState(9.8); // m/s^2
  const [freeFallGraphType, setFreeFallGraphType] = useState<'vt' | 'ht'>('vt');
  const [ffPlaying, setFfPlaying] = useState(true);
  const [ffTime, setFfTime] = useState(0);

  // 1. Vectors (Grade 10 – Tổng hợp lực)
  const [f1, setF1] = useState(4);
  const [f2, setF2] = useState(3);
  const [alphaDeg, setAlphaDeg] = useState(60);

  // 2. d-t Graph (Grade 10 – Độ dịch chuyển - thời gian)
  const [velocity, setVelocity] = useState(2.5);

  // 3. Simple Harmonic Motion (Grade 11 – Dao động điều hòa)
  const [amplitude, setAmplitude] = useState(6); // cm
  const [frequency, setFrequency] = useState(0.5); // Hz
  const [shmPlaying, setShmPlaying] = useState(true);
  const [shmTime, setShmTime] = useState(0);

  // 4. Magnetic Flux (Grade 12 – Từ thông & Cảm ứng)
  const [bField, setBField] = useState(0.6); // T
  const [area, setArea] = useState(0.4); // m^2
  const [fluxAngleDeg, setFluxAngleDeg] = useState(30); // degrees

  const totalFallTime = Math.sqrt((2 * dropHeight) / Math.max(0.5, gravityG));
  const impactVelocity = gravityG * totalFallTime;

  // Smooth animation loop for Free Fall simulation
  useEffect(() => {
    if (diagramMode !== 'freefall' || !ffPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();
    const pauseAtBottomSec = 0.85;
    const cycleSec = totalFallTime + pauseAtBottomSec;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      setFfTime((t) => (t + dt) % cycleSec);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [diagramMode, ffPlaying, totalFallTime]);

  // Smooth animation loop for SHM simulation
  useEffect(() => {
    if (diagramMode !== 'shm' || !shmPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      setShmTime((t) => (t + dt) % 100);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [diagramMode, shmPlaying]);

  // Calculations: Free Fall live kinematics
  const clampedFfTime = Math.min(ffTime, totalFallTime);
  const fallenDistance = Math.min(dropHeight, 0.5 * gravityG * clampedFfTime * clampedFfTime);
  const currentFallVelocity = gravityG * clampedFfTime;
  const ffTopY = 30;
  const ffGroundY = 212;
  const ballY = ffTopY + (fallenDistance / Math.max(1, dropHeight)) * (ffGroundY - ffTopY - 10);
  const velArrowLen = Math.min(46, (currentFallVelocity / Math.max(1, impactVelocity)) * 42);

  // Build Free Fall Graph Path (v-t linear or s-t parabolic)
  const ffGraphLeft = 148;
  const ffGraphRight = 338;
  const ffGraphTop = 34;
  const ffGraphBottom = 206;
  const ffGraphW = ffGraphRight - ffGraphLeft;
  const ffGraphH = ffGraphBottom - ffGraphTop;
  const ffPathPoints: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const frac = i / 40;
    const tVal = frac * totalFallTime;
    const px = ffGraphLeft + frac * ffGraphW;
    const yRatio =
      freeFallGraphType === 'vt'
        ? (gravityG * tVal) / Math.max(0.1, impactVelocity)
        : (0.5 * gravityG * tVal * tVal) / Math.max(0.1, dropHeight);
    const py = ffGraphBottom - yRatio * ffGraphH;
    ffPathPoints.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
  }
  const ffGraphPath = ffPathPoints.join(' ');
  const ffDotFrac = totalFallTime > 0 ? clampedFfTime / totalFallTime : 0;
  const ffDotX = ffGraphLeft + ffDotFrac * ffGraphW;
  const ffDotY =
    freeFallGraphType === 'vt'
      ? ffGraphBottom - (currentFallVelocity / Math.max(0.1, impactVelocity)) * ffGraphH
      : ffGraphBottom - (fallenDistance / Math.max(0.1, dropHeight)) * ffGraphH;

  // Calculations: Vectors
  const alphaRad = (alphaDeg * Math.PI) / 180;
  const fx = f1 + f2 * Math.cos(alphaRad);
  const fy = f2 * Math.sin(alphaRad);
  const resultant = Math.sqrt(fx * fx + fy * fy);

  const originX = 65;
  const originY = 215;
  const scale = 22;
  const f1EndX = originX + f1 * scale;
  const f1EndY = originY;
  const f2EndX = originX + f2 * Math.cos(alphaRad) * scale;
  const f2EndY = originY - f2 * Math.sin(alphaRad) * scale;
  const resEndX = originX + fx * scale;
  const resEndY = originY - fy * scale;

  // Calculations: SHM
  const omega = 2 * Math.PI * frequency;
  const period = 1 / frequency;
  const currentX = amplitude * Math.cos(omega * shmTime);
  const shmCenterY = 128;
  const shmPxPerCm = 8.5;
  const massY = shmCenterY - currentX * shmPxPerCm;

  // Build live sinusoidal wave path for SHM
  const wavePoints: string[] = [];
  for (let i = 0; i <= 72; i++) {
    const px = 118 + (i / 72) * 224;
    const tOffset = (i / 72) * 3.0;
    const val = amplitude * Math.cos(omega * (shmTime - tOffset));
    const py = shmCenterY - val * shmPxPerCm;
    wavePoints.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
  }
  const wavePath = wavePoints.join(' ');

  // Build spring coils SVG path
  const springTopY = 26;
  const springBottomY = massY - 14;
  const coils = 8;
  const springParts: string[] = [`M 56 ${springTopY}`, `L 56 ${springTopY + 8}`];
  const activeSpan = Math.max(24, springBottomY - (springTopY + 14));
  for (let i = 0; i < coils; i++) {
    const y1 = springTopY + 8 + ((i + 0.25) / coils) * activeSpan;
    const y2 = springTopY + 8 + ((i + 0.75) / coils) * activeSpan;
    springParts.push(`L 44 ${y1.toFixed(1)}`, `L 68 ${y2.toFixed(1)}`);
  }
  springParts.push(`L 56 ${springBottomY.toFixed(1)}`);
  const springPath = springParts.join(' ');

  // Calculations: Magnetic Flux
  const fluxAngleRad = (fluxAngleDeg * Math.PI) / 180;
  const magneticFlux = bField * area * Math.cos(fluxAngleRad);

  // Calculations: Auto-generated custom lesson simulation
  const customCalc = (() => {
    if (!currentGeneratedSim) return null;
    const { xMin, xMax, relationType } = currentGeneratedSim;
    const p2Active = currentGeneratedSim.param2.enabled ? customP2 : 0;
    const samples: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 60; i++) {
      const x = xMin + (i / 60) * (xMax - xMin);
      const y = evalGeneratedRelation(relationType, x, customP1, p2Active);
      samples.push({ x, y: Number.isFinite(y) ? y : 0 });
    }
    const rawMinY = Math.min(...samples.map((s) => s.y));
    const rawMaxY = Math.max(...samples.map((s) => s.y));
    const yMin = relationType === 'sine' ? -Math.max(1, Math.abs(customP1) * 1.15) : Math.min(0, rawMinY);
    const yMax =
      relationType === 'sine'
        ? Math.max(1, Math.abs(customP1) * 1.15)
        : Math.max(yMin + 1, rawMaxY * 1.12);

    const gLeft = 58;
    const gRight = 334;
    const gTop = 32;
    const gBottom = 206;
    const gW = gRight - gLeft;
    const gH = gBottom - gTop;

    const toSvgX = (x: number) => gLeft + ((x - xMin) / Math.max(1e-6, xMax - xMin)) * gW;
    const toSvgY = (y: number) => gBottom - ((y - yMin) / Math.max(1e-6, yMax - yMin)) * gH;

    const pathD = samples
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toSvgX(pt.x).toFixed(1)} ${toSvgY(pt.y).toFixed(1)}`)
      .join(' ');
    const xMid = (xMin + xMax) / 2;
    const yMid = evalGeneratedRelation(relationType, xMid, customP1, p2Active);
    const zeroY = yMin < 0 && yMax > 0 ? toSvgY(0) : gBottom;

    return {
      pathD,
      gLeft,
      gRight,
      gTop,
      gBottom,
      gW,
      gH,
      yMin,
      yMax,
      zeroY,
      xMid,
      yMid,
      midSvgX: toSvgX(xMid),
      midSvgY: toSvgY(yMid),
      shortEn: fillSimTemplate(currentGeneratedSim.shortTemplateEn, {
        p1: customP1,
        p2: p2Active,
        xMid,
        yMid,
      }),
      fullEn: fillSimTemplate(currentGeneratedSim.fullTemplateEn, {
        p1: customP1,
        p2: p2Active,
        xMid,
        yMid,
      }),
    };
  })();

  const scripts: Record<DiagramMode, { short: string; full: string; topic: string }> = {
    custom: customCalc && currentGeneratedSim
      ? {
          topic: `${currentGeneratedSim.titleVi} (Tự sinh theo giáo án)`,
          short: customCalc.shortEn,
          full: customCalc.fullEn,
        }
      : {
          topic: `Mô phỏng đồ thị theo bài: ${activeLesson.title}`,
          short: `Look at this graph for ${activeLesson.title}. Notice how the vertical quantity changes as we adjust the parameter.`,
          full: `Look at this interactive graph generated for ${activeLesson.title}. As we adjust the slider parameter, observe how the curve shape and output value respond directly according to the physical law.`,
        },
    freefall:
      freeFallGraphType === 'vt'
        ? {
            topic: 'Sự rơi tự do – Đồ thị vận tốc v–t (Lớp 10)',
            short: `In free fall, the velocity-time graph is a straight line with a constant slope of ${gravityG.toFixed(1)} meters per second squared.`,
            full: `Look at this velocity versus time graph for free fall from ${dropHeight} meters. The straight line through the origin shows that velocity increases uniformly at ${gravityG.toFixed(1)} meters per second squared, reaching ${impactVelocity.toFixed(1)} meters per second after ${totalFallTime.toFixed(1)} seconds.`,
          }
        : {
            topic: 'Sự rơi tự do – Đồ thị quãng đường s–t (Lớp 10)',
            short: `The distance fallen follows a parabola, reaching ${dropHeight} meters in ${totalFallTime.toFixed(1)} seconds.`,
            full: `Look at this distance versus time graph for free fall with g equal to ${gravityG.toFixed(1)} meters per second squared. Because distance equals one half g t squared, the curve bends upward as a parabola and reaches ${dropHeight} meters in ${totalFallTime.toFixed(1)} seconds.`,
          },
    vectors: {
      topic: 'Biểu diễn vectơ lực (Lớp 10)',
      short: `Using the parallelogram rule, the resultant force equals ${resultant.toFixed(1)} newtons.`,
      full: `Force F one is ${f1} newtons along the x-axis, and force F two is ${f2} newtons at ${alphaDeg} degrees. Using the parallelogram rule, the resultant force equals ${resultant.toFixed(1)} newtons.`,
    },
    graph: {
      topic: 'Đồ thị độ dịch chuyển – thời gian (Lớp 10)',
      short: `The straight upward line shows a constant velocity of ${velocity.toFixed(1)} meters per second.`,
      full: `Look at this displacement versus time graph. The horizontal axis shows time in seconds, and the vertical axis shows displacement in meters. The slope equals a constant velocity of ${velocity.toFixed(1)} meters per second.`,
    },
    shm: {
      topic: 'Dao động điều hòa con lắc lò xo (Lớp 11)',
      short: `This mass oscillates with an amplitude of ${amplitude} centimeters and a period of ${period.toFixed(1)} seconds.`,
      full: `Look at the mass on the spring performing simple harmonic motion. The amplitude is ${amplitude} centimeters, the frequency is ${frequency.toFixed(2)} hertz, and the period is ${period.toFixed(1)} seconds.`,
    },
    flux: {
      topic: 'Từ thông qua khung dây (Lớp 12)',
      short: `When angle alpha is ${fluxAngleDeg} degrees, the magnetic flux equals ${magneticFlux.toFixed(2)} webers.`,
      full: `A uniform magnetic field of ${bField.toFixed(1)} tesla passes through an area of ${area.toFixed(1)} square meters at an angle of ${fluxAngleDeg} degrees. Therefore, the magnetic flux equals ${magneticFlux.toFixed(2)} webers.`,
    },
  };

  const activeScript = scripts[diagramMode];
  const activeSentence = practiceLength === 'short' ? activeScript.short : activeScript.full;

  const builtInModeButtons: Array<{ id: BuiltInDiagramMode; grade: string; label: string }> = [
    { id: 'freefall', grade: 'Lớp 10', label: 'Sự rơi tự do (Đồ thị v–t & s–t)' },
    { id: 'vectors', grade: 'Lớp 10', label: 'Vectơ lực (Hình bình hành)' },
    { id: 'graph', grade: 'Lớp 10', label: 'Đồ thị d–t (Độ dốc)' },
    { id: 'shm', grade: 'Lớp 11', label: 'Dao động điều hòa (Động)' },
    { id: 'flux', grade: 'Lớp 12', label: 'Từ thông & Cảm ứng (Faraday)' },
  ];

  // Put the matching simulation for the currently active lesson first so it's immediately visible
  const sortedModeButtons = [
    ...builtInModeButtons.filter((b) => b.id === recommendedMode),
    ...builtInModeButtons.filter((b) => b.id !== recommendedMode),
  ];

  return (
    <div className="space-y-4">
      {/* Lesson synchronization header */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#164E78]/20 bg-[#164E78]/[0.04] px-4 py-2.5 text-xs dark:border-[#38BDF8]/25 dark:bg-[#38BDF8]/10">
        <p className="text-slate-700 dark:text-slate-200">
          Mô phỏng tự sinh &amp; đồng bộ theo giáo án:{' '}
          <strong className="text-[#164E78] dark:text-[#38BDF8]">{activeLesson.title}</strong>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {diagramMode !== recommendedMode && (
            <button
              type="button"
              onClick={() => setDiagramMode(recommendedMode)}
              className="rounded-md bg-[#164E78] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#123f61]"
            >
              Quay về mô phỏng đúng bài đang học
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setDiagramMode('custom');
            if (!generatedSims[activeLesson.id]) {
              void requestLessonSimulation(activeLesson);
            }
          }}
          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            diagramMode === 'custom'
              ? 'bg-[#164E78] text-white'
              : 'border border-[#164E78]/35 bg-[#164E78]/[0.05] text-[#164E78] hover:bg-[#164E78]/10 dark:border-[#38BDF8]/40 dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Tự sinh mô phỏng theo giáo án bài này</span>
          {recommendedMode === 'custom' && (
            <span
              className={`ml-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                diagramMode === 'custom'
                  ? 'bg-white/20 text-white'
                  : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
              }`}
            >
              Đúng bài
            </span>
          )}
        </button>

        {sortedModeButtons.map((btn) => {
          const isMatch = btn.id === recommendedMode;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => setDiagramMode(btn.id)}
              className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                diagramMode === btn.id
                  ? 'bg-[#164E78] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <span className="opacity-75">{btn.grade} · </span>
              {btn.label}
              {isMatch && (
                <span
                  className={`ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                    diagramMode === btn.id
                      ? 'bg-white/20 text-white'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  }`}
                >
                  Đúng bài
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Interactive Canvas */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-[#111827]">
          {diagramMode === 'custom' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {currentGeneratedSim
                    ? currentGeneratedSim.titleVi
                    : `Mô phỏng tự sinh từ giáo án: ${activeLesson.title}`}
                </p>
                <button
                  type="button"
                  disabled={simLoading}
                  onClick={() => void requestLessonSimulation(activeLesson, true)}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
                >
                  {simLoading ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3 w-3" />
                  )}
                  <span>{simLoading ? 'Đang tự sinh...' : 'Tạo lại mô phỏng'}</span>
                </button>
              </div>

              {simLoading && !currentGeneratedSim && (
                <div className="mt-3 flex h-[240px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center dark:border-slate-700 dark:bg-slate-950">
                  <Loader2 className="h-6 w-6 animate-spin text-[#164E78] dark:text-[#38BDF8]" />
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                    Đang phân tích công thức &amp; tự sinh đồ thị tương tác cho bài “{activeLesson.title}”...
                  </p>
                </div>
              )}

              {simError && !simLoading && (
                <div className="mt-3 flex h-[240px] flex-col items-center justify-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-6 text-center dark:border-amber-900/50 dark:bg-amber-950/30">
                  <p className="text-xs text-amber-900 dark:text-amber-200">{simError}</p>
                  <button
                    type="button"
                    onClick={() => void requestLessonSimulation(activeLesson, true)}
                    className="rounded-lg bg-[#164E78] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#123f61]"
                  >
                    Thử tạo lại mô phỏng
                  </button>
                </div>
              )}

              {currentGeneratedSim && customCalc && (
                <>
                  <svg
                    viewBox="0 0 360 250"
                    className="mt-3 w-full rounded-xl border border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
                    role="img"
                    aria-label={currentGeneratedSim.titleVi}
                  >
                    {/* Grid lines */}
                    {[0.25, 0.5, 0.75, 1].map((r) => {
                      const py = customCalc.gBottom - r * customCalc.gH;
                      const val = customCalc.yMin + r * (customCalc.yMax - customCalc.yMin);
                      return (
                        <g key={r}>
                          <line
                            x1={customCalc.gLeft}
                            y1={py}
                            x2={customCalc.gRight}
                            y2={py}
                            stroke="#CBD5E1"
                            strokeWidth="0.8"
                            strokeDasharray="2 3"
                          />
                          <text x={8} y={py + 3} fontSize="9" fill="#64748B">
                            {formatSimNumber(val)}
                          </text>
                        </g>
                      );
                    })}

                    {/* Axes */}
                    <line
                      x1={customCalc.gLeft}
                      y1={customCalc.zeroY}
                      x2={customCalc.gRight + 8}
                      y2={customCalc.zeroY}
                      stroke="#475569"
                      strokeWidth="1.6"
                    />
                    <line
                      x1={customCalc.gLeft}
                      y1={customCalc.gTop - 8}
                      x2={customCalc.gLeft}
                      y2={customCalc.gBottom + 4}
                      stroke="#475569"
                      strokeWidth="1.6"
                    />

                    {/* X ticks */}
                    {[0, 0.5, 1].map((r) => {
                      const xVal =
                        currentGeneratedSim.xMin +
                        r * (currentGeneratedSim.xMax - currentGeneratedSim.xMin);
                      const px = customCalc.gLeft + r * customCalc.gW;
                      return (
                        <text key={r} x={px - 10} y={customCalc.gBottom + 15} fontSize="9.5" fill="#64748B">
                          {formatSimNumber(xVal)}
                        </text>
                      );
                    })}

                    {/* Axis titles */}
                    <text x={customCalc.gLeft + 4} y={18} fontSize="10.5" fontWeight="700" fill="#164E78">
                      {currentGeneratedSim.yLabel}
                      {currentGeneratedSim.yUnit ? ` (${currentGeneratedSim.yUnit})` : ''}
                    </text>
                    <text
                      x={customCalc.gRight - 88}
                      y={241}
                      fontSize="10"
                      fontWeight="600"
                      fill="#475569"
                    >
                      {currentGeneratedSim.xLabel}
                      {currentGeneratedSim.xUnit ? ` (${currentGeneratedSim.xUnit})` : ''}
                    </text>

                    {/* Physics curve */}
                    <path d={customCalc.pathD} fill="none" stroke="#0284C7" strokeWidth="2.8" />

                    {/* Highlighted probe point at xMid */}
                    <line
                      x1={customCalc.midSvgX}
                      y1={customCalc.midSvgY}
                      x2={customCalc.midSvgX}
                      y2={customCalc.zeroY}
                      stroke="#D97706"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />
                    <line
                      x1={customCalc.gLeft}
                      y1={customCalc.midSvgY}
                      x2={customCalc.midSvgX}
                      y2={customCalc.midSvgY}
                      stroke="#D97706"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />
                    <circle cx={customCalc.midSvgX} cy={customCalc.midSvgY} r="4.8" fill="#D97706" />
                    <text
                      x={Math.min(customCalc.gRight - 100, customCalc.midSvgX + 8)}
                      y={Math.max(customCalc.gTop + 12, customCalc.midSvgY - 8)}
                      fontSize="9.5"
                      fontWeight="700"
                      fill="#B45309"
                    >
                      {currentGeneratedSim.ySymbol} = {formatSimNumber(customCalc.yMid)}{' '}
                      {currentGeneratedSim.yUnit}
                    </text>
                  </svg>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {currentGeneratedSim.explanationVi}
                  </p>
                </>
              )}
            </>
          )}

          {diagramMode === 'freefall' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Mô phỏng Sự rơi tự do &amp; Đồ thị {freeFallGraphType === 'vt' ? 'vận tốc v–t' : 'quãng đường s–t'}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFreeFallGraphType('vt')}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                      freeFallGraphType === 'vt'
                        ? 'bg-[#164E78] text-white'
                        : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Đồ thị v–t
                  </button>
                  <button
                    type="button"
                    onClick={() => setFreeFallGraphType('ht')}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                      freeFallGraphType === 'ht'
                        ? 'bg-[#164E78] text-white'
                        : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Đồ thị s–t
                  </button>
                  <button
                    type="button"
                    onClick={() => setFfPlaying((p) => !p)}
                    className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    {ffPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    <span>{ffPlaying ? 'Dừng' : 'Chạy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFfTime(0);
                      setFfPlaying(true);
                    }}
                    className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                    title="Thả lại từ đầu"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <svg
                viewBox="0 0 360 250"
                className="mt-3 w-full rounded-xl border border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
                role="img"
                aria-label="Mô phỏng sự rơi tự do đồng bộ đồ thị vận tốc v-t và quãng đường s-t"
              >
                <defs>
                  <marker id="ffVelArrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
                    <polygon points="0 0, 7 3.5, 0 7" fill="#D97706" />
                  </marker>
                </defs>

                {/* Left: Vacuum drop tube & height scale */}
                <rect x="44" y="20" width="40" height="196" rx="8" fill="#E0F2FE" fillOpacity="0.45" stroke="#94A3B8" strokeWidth="1.2" />
                <text x="41" y="14" fontSize="9.5" fontWeight="600" fill="#475569">Chân không</text>
                {/* Ground */}
                <line x1="22" y1={ffGroundY} x2="106" y2={ffGroundY} stroke="#334155" strokeWidth="2.5" />
                {/* Height ruler ticks */}
                <line x1="32" y1={ffTopY} x2="32" y2={ffGroundY} stroke="#94A3B8" strokeWidth="1" strokeDasharray="3 3" />
                <text x="6" y={ffTopY + 4} fontSize="9.5" fill="#475569">{dropHeight}m</text>
                <text x="12" y={ffGroundY + 3} fontSize="9.5" fill="#475569">0m</text>

                {/* Falling steel sphere */}
                <circle cx="64" cy={ballY} r="9" fill="#164E78" />
                <circle cx="61" cy={ballY - 3} r="2.4" fill="#BAE6FD" />

                {/* Instantaneous velocity vector */}
                {velArrowLen > 5 && (
                  <line
                    x1="64"
                    y1={ballY + 9}
                    x2="64"
                    y2={Math.min(ffGroundY - 2, ballY + 9 + velArrowLen)}
                    stroke="#D97706"
                    strokeWidth="2.2"
                    markerEnd="url(#ffVelArrow)"
                  />
                )}
                <text x="18" y="236" fontSize="10" fontWeight="600" fill="#164E78">
                  t = {clampedFfTime.toFixed(2)}s · v = {currentFallVelocity.toFixed(1)} m/s
                </text>

                {/* Right: Synchronized v-t or s-t graph */}
                <line x1={ffGraphLeft} y1={ffGraphBottom} x2={ffGraphRight + 8} y2={ffGraphBottom} stroke="#475569" strokeWidth="1.6" />
                <line x1={ffGraphLeft} y1={ffGraphTop - 8} x2={ffGraphLeft} y2={ffGraphBottom} stroke="#475569" strokeWidth="1.6" />

                {/* Grid guide lines */}
                {[0.25, 0.5, 0.75, 1].map((r) => (
                  <g key={r}>
                    <line
                      x1={ffGraphLeft}
                      y1={ffGraphBottom - r * ffGraphH}
                      x2={ffGraphRight}
                      y2={ffGraphBottom - r * ffGraphH}
                      stroke="#CBD5E1"
                      strokeWidth="0.8"
                      strokeDasharray="2 3"
                    />
                    <text
                      x={ffGraphLeft - 30}
                      y={ffGraphBottom - r * ffGraphH + 3}
                      fontSize="9"
                      fill="#64748B"
                    >
                      {freeFallGraphType === 'vt'
                        ? `${(r * impactVelocity).toFixed(0)}`
                        : `${(r * dropHeight).toFixed(0)}`}
                    </text>
                  </g>
                ))}
                {[0.5, 1].map((r) => (
                  <text
                    key={r}
                    x={ffGraphLeft + r * ffGraphW - 10}
                    y={ffGraphBottom + 14}
                    fontSize="9.5"
                    fill="#64748B"
                  >
                    {(r * totalFallTime).toFixed(1)}s
                  </text>
                ))}

                <text x={ffGraphLeft + 4} y={ffGraphTop - 12} fontSize="10.5" fontWeight="700" fill="#164E78">
                  {freeFallGraphType === 'vt' ? 'v (m/s) · Độ dốc = g' : 's (m) · Parabol s = ½gt²'}
                </text>
                <text x={ffGraphRight - 14} y={ffGraphBottom + 28} fontSize="10" fontWeight="600" fill="#475569">
                  t (s)
                </text>

                {/* Curve */}
                <path d={ffGraphPath} fill="none" stroke="#0284C7" strokeWidth="2.8" />
                {/* Live projection lines & dot */}
                <line x1={ffDotX} y1={ffDotY} x2={ffDotX} y2={ffGraphBottom} stroke="#D97706" strokeWidth="1.2" strokeDasharray="3 3" />
                <line x1={ffGraphLeft} y1={ffDotY} x2={ffDotX} y2={ffDotY} stroke="#D97706" strokeWidth="1.2" strokeDasharray="3 3" />
                <circle cx={ffDotX} cy={ffDotY} r="4.8" fill="#D97706" />
              </svg>
            </>
          )}

          {diagramMode === 'vectors' && (
            <>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Sơ đồ tương tác: Điều chỉnh độ lớn &amp; góc α để luyện mô tả vectơ
                </p>
                <span className="font-mono-tabular text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                  F = {resultant.toFixed(2)} N
                </span>
              </div>
              <svg
                viewBox="0 0 360 250"
                className="mt-3 w-full rounded-xl border border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
                role="img"
                aria-label="Biểu đồ vectơ tổng hợp hai lực theo quy tắc hình bình hành"
              >
                <defs>
                  <marker id="arrowBlue" markerWidth="8" markerHeight="8" refX="7" refY="3.5" orient="auto">
                    <polygon points="0 0, 8 3.5, 0 7" fill="#164E78" />
                  </marker>
                  <marker id="arrowSky" markerWidth="8" markerHeight="8" refX="7" refY="3.5" orient="auto">
                    <polygon points="0 0, 8 3.5, 0 7" fill="#0284C7" />
                  </marker>
                  <marker id="arrowAmber" markerWidth="8" markerHeight="8" refX="7" refY="3.5" orient="auto">
                    <polygon points="0 0, 8 3.5, 0 7" fill="#D97706" />
                  </marker>
                </defs>
                <line x1="35" y1={originY} x2="340" y2={originY} stroke="#94A3B8" strokeWidth="1" strokeDasharray="3 3" />
                <line x1={originX} y1="20" x2={originX} y2="235" stroke="#94A3B8" strokeWidth="1" strokeDasharray="3 3" />
                <text x="330" y={originY + 15} fontSize="11" fill="#64748B">x</text>
                <text x={originX - 14} y="30" fontSize="11" fill="#64748B">y</text>

                <line x1={f1EndX} y1={f1EndY} x2={resEndX} y2={resEndY} stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="4 4" />
                <line x1={f2EndX} y1={f2EndY} x2={resEndX} y2={resEndY} stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="4 4" />

                <line x1={originX} y1={originY} x2={f1EndX} y2={f1EndY} stroke="#164E78" strokeWidth="2.6" markerEnd="url(#arrowBlue)" />
                <text x={(originX + f1EndX) / 2 - 8} y={originY + 18} fontSize="12" fontWeight="600" fill="#164E78">
                  F1 = {f1}N
                </text>

                <line x1={originX} y1={originY} x2={f2EndX} y2={f2EndY} stroke="#0284C7" strokeWidth="2.6" markerEnd="url(#arrowSky)" />
                <text x={f2EndX - 24} y={f2EndY - 8} fontSize="12" fontWeight="600" fill="#0284C7">
                  F2 = {f2}N
                </text>

                <line x1={originX} y1={originY} x2={resEndX} y2={resEndY} stroke="#D97706" strokeWidth="3.2" markerEnd="url(#arrowAmber)" />
                <text x={resEndX + 6} y={resEndY - 4} fontSize="12" fontWeight="700" fill="#D97706">
                  F = {resultant.toFixed(1)}N
                </text>

                <circle cx={originX} cy={originY} r="3.5" fill="#101827" />
                <text x={originX - 16} y={originY + 14} fontSize="11" fill="#64748B">O</text>
                <text x={originX + 18} y={originY - 12} fontSize="11" fill="#475569">α = {alphaDeg}°</text>
              </svg>
            </>
          )}

          {diagramMode === 'graph' && (
            <>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Đồ thị độ dịch chuyển – thời gian (d–t): Luyện giải thích trục &amp; độ dốc
                </p>
                <span className="font-mono-tabular text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                  Slope v = {velocity.toFixed(1)} m/s
                </span>
              </div>
              <svg
                viewBox="0 0 360 250"
                className="mt-3 w-full rounded-xl border border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
                role="img"
                aria-label="Đồ thị độ dịch chuyển theo thời gian"
              >
                <line x1="55" y1="210" x2="330" y2="210" stroke="#475569" strokeWidth="1.8" />
                <line x1="55" y1="25" x2="55" y2="210" stroke="#475569" strokeWidth="1.8" />
                {[1, 2, 3, 4, 5].map((t) => (
                  <g key={t}>
                    <line x1={55 + t * 50} y1="206" x2={55 + t * 50} y2="214" stroke="#64748B" />
                    <text x={51 + t * 50} y="228" fontSize="10" fill="#64748B">{t}s</text>
                  </g>
                ))}
                {[5, 10, 15, 20].map((d) => (
                  <g key={d}>
                    <line x1="51" y1={210 - d * 8.5} x2="59" y2={210 - d * 8.5} stroke="#64748B" />
                    <text x="26" y={214 - d * 8.5} fontSize="10" fill="#64748B">{d}m</text>
                  </g>
                ))}
                <text x="275" y="244" fontSize="11" fontWeight="600" fill="#475569">Time t (s)</text>
                <text x="12" y="20" fontSize="11" fontWeight="600" fill="#475569">d (m)</text>
                {(() => {
                  const maxT = Math.min(5, 20 / Math.max(0.5, velocity));
                  const endX = 55 + maxT * 50;
                  const endY = 210 - maxT * velocity * 8.5;
                  return (
                    <>
                      <line x1="55" y1="210" x2={endX} y2={endY} stroke="#0284C7" strokeWidth="3" />
                      <line x1="155" y1={210 - 2 * velocity * 8.5} x2="205" y2={210 - 2 * velocity * 8.5} stroke="#D97706" strokeWidth="1.5" strokeDasharray="3 3" />
                      <line x1="205" y1={210 - 2 * velocity * 8.5} x2="205" y2={210 - 3 * velocity * 8.5} stroke="#D97706" strokeWidth="1.5" strokeDasharray="3 3" />
                      <text x="210" y={210 - 2.4 * velocity * 8.5} fontSize="11" fill="#D97706">
                        Δd = {velocity.toFixed(1)}m
                      </text>
                    </>
                  );
                })()}
              </svg>
            </>
          )}

          {diagramMode === 'shm' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Mô phỏng sống: Con lắc lò xo đồng bộ đồ thị li độ x(t)
                </p>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                    x(t) = {currentX >= 0 ? '+' : ''}{currentX.toFixed(1)} cm
                  </span>
                  <button
                    type="button"
                    onClick={() => setShmPlaying((p) => !p)}
                    className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    {shmPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    <span>{shmPlaying ? 'Tạm dừng' : 'Chạy tiếp'}</span>
                  </button>
                </div>
              </div>
              <svg
                viewBox="0 0 360 250"
                className="mt-3 w-full rounded-xl border border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
                role="img"
                aria-label="Mô phỏng con lắc lò xo dao động điều hòa và đồ thị hình sin"
              >
                <rect x="28" y="18" width="56" height="8" rx="2" fill="#475569" />
                <line x1="20" y1={shmCenterY} x2="346" y2={shmCenterY} stroke="#94A3B8" strokeWidth="1" strokeDasharray="4 4" />
                <text x="12" y={shmCenterY - 4} fontSize="10" fill="#64748B">O</text>

                <line x1="112" y1={shmCenterY - amplitude * shmPxPerCm} x2="346" y2={shmCenterY - amplitude * shmPxPerCm} stroke="#CBD5E1" strokeWidth="1" strokeDasharray="2 3" />
                <line x1="112" y1={shmCenterY + amplitude * shmPxPerCm} x2="346" y2={shmCenterY + amplitude * shmPxPerCm} stroke="#CBD5E1" strokeWidth="1" strokeDasharray="2 3" />
                <text x="92" y={shmCenterY - amplitude * shmPxPerCm + 4} fontSize="9.5" fill="#164E78">+A</text>
                <text x="92" y={shmCenterY + amplitude * shmPxPerCm + 4} fontSize="9.5" fill="#164E78">-A</text>

                <path d={springPath} fill="none" stroke="#164E78" strokeWidth="2.2" strokeLinejoin="round" />
                <rect x="38" y={massY - 14} width="36" height="28" rx="6" fill="#0284C7" />
                <text x="51" y={massY + 4} fontSize="11" fontWeight="700" fill="#FFFFFF">m</text>

                <line x1="74" y1={massY} x2="118" y2={massY} stroke="#D97706" strokeWidth="1.5" strokeDasharray="3 3" />

                <line x1="118" y1="30" x2="118" y2="226" stroke="#475569" strokeWidth="1.5" />
                <text x="124" y="34" fontSize="10" fontWeight="600" fill="#475569">x (cm)</text>
                <text x="314" y={shmCenterY + 14} fontSize="10" fontWeight="600" fill="#475569">t (s)</text>

                <path d={wavePath} fill="none" stroke="#0284C7" strokeWidth="2.6" />
                <circle cx="118" cy={massY} r="4.5" fill="#D97706" />
              </svg>
            </>
          )}

          {diagramMode === 'flux' && (
            <>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Mô phỏng Từ thông: Xoay mặt khung dây để quan sát số đường sức từ
                </p>
                <span className="font-mono-tabular text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                  Φ = {magneticFlux.toFixed(3)} Wb
                </span>
              </div>
              <svg
                viewBox="0 0 360 250"
                className="mt-3 w-full rounded-xl border border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
                role="img"
                aria-label="Mô phỏng từ thông qua diện tích khung dây đặt trong từ trường đều"
              >
                <defs>
                  <marker id="magArrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
                    <polygon points="0 0, 7 3.5, 0 7" fill="#0284C7" />
                  </marker>
                  <marker id="normArrow" markerWidth="8" markerHeight="8" refX="7" refY="3.5" orient="auto">
                    <polygon points="0 0, 8 3.5, 0 7" fill="#D97706" />
                  </marker>
                </defs>

                {[55, 90, 125, 160, 195].map((yPos) => (
                  <line
                    key={yPos}
                    x1="34"
                    y1={yPos}
                    x2="326"
                    y2={yPos}
                    stroke="#0284C7"
                    strokeOpacity={0.35 + bField * 0.6}
                    strokeWidth={1.2 + bField * 1.1}
                    markerEnd="url(#magArrow)"
                  />
                ))}
                <text x="292" y="42" fontSize="12" fontWeight="700" fill="#0284C7">
                  B = {bField.toFixed(1)} T
                </text>

                {(() => {
                  const cx = 180;
                  const cy = 125;
                  const ry = 48 + area * 65;
                  const rx = Math.max(8, Math.abs(Math.sin(fluxAngleRad)) * 34 + 10);
                  const normalLen = 78;
                  const nx = cx + normalLen * Math.cos(fluxAngleRad);
                  const ny = cy - normalLen * Math.sin(fluxAngleRad);
                  return (
                    <g>
                      <ellipse
                        cx={cx}
                        cy={cy}
                        rx={rx}
                        ry={ry}
                        transform={`rotate(${-fluxAngleDeg} ${cx} ${cy})`}
                        fill="#164E78"
                        fillOpacity="0.16"
                        stroke="#164E78"
                        strokeWidth="3"
                      />
                      <line
                        x1={cx}
                        y1={cy}
                        x2={nx}
                        y2={ny}
                        stroke="#D97706"
                        strokeWidth="2.8"
                        markerEnd="url(#normArrow)"
                      />
                      <circle cx={cx} cy={cy} r="3.5" fill="#101827" />
                      <text x={nx + 6} y={ny + 2} fontSize="12" fontWeight="700" fill="#D97706">
                        n⃗
                      </text>
                      <text x={cx + 26} y={cy - 10} fontSize="11" fontWeight="600" fill="#475569">
                        α = {fluxAngleDeg}°
                      </text>
                      <text x={cx - 64} y={232} fontSize="11" fill="#475569">
                        {fluxAngleDeg === 90
                          ? 'Mặt khung song song B → Φ = 0 Wb'
                          : `Số đường sức xuyên qua tỉ lệ với cos(${fluxAngleDeg}°) = ${Math.cos(fluxAngleRad).toFixed(2)}`}
                      </text>
                    </g>
                  );
                })()}
              </svg>
            </>
          )}
        </div>

        {/* Sliders & Speaking Script */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-[#111827]">
          <h3 className="text-sm font-semibold text-[#101827] dark:text-white">
            Thông số điều khiển
          </h3>

          {diagramMode === 'custom' && (
            <div className="space-y-3 text-xs">
              {currentGeneratedSim ? (
                <>
                  <div>
                    <div className="flex justify-between">
                      <span>
                        {currentGeneratedSim.param1.labelVi} ({currentGeneratedSim.param1.symbol})
                      </span>
                      <span className="font-mono-tabular font-semibold">
                        {formatSimNumber(customP1)} {currentGeneratedSim.param1.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={currentGeneratedSim.param1.min}
                      max={currentGeneratedSim.param1.max}
                      step={currentGeneratedSim.param1.step}
                      value={customP1}
                      onChange={(e) => setCustomP1(Number(e.target.value))}
                      className="mt-1 w-full accent-[#164E78]"
                    />
                  </div>
                  {currentGeneratedSim.param2.enabled && (
                    <div>
                      <div className="flex justify-between">
                        <span>
                          {currentGeneratedSim.param2.labelVi} ({currentGeneratedSim.param2.symbol})
                        </span>
                        <span className="font-mono-tabular font-semibold">
                          {formatSimNumber(customP2)} {currentGeneratedSim.param2.unit}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={currentGeneratedSim.param2.min}
                        max={currentGeneratedSim.param2.max}
                        step={currentGeneratedSim.param2.step}
                        value={customP2}
                        onChange={(e) => setCustomP2(Number(e.target.value))}
                        className="mt-1 w-full accent-[#0284C7]"
                      />
                    </div>
                  )}
                  <div className="rounded-lg bg-slate-50 p-2.5 text-center dark:bg-slate-900">
                    <MathFormula latex={currentGeneratedSim.formulaLatex} />
                  </div>
                </>
              ) : (
                <p className="text-slate-500 dark:text-slate-400">
                  {simLoading
                    ? 'Đang tạo thanh trượt thông số từ công thức trong giáo án...'
                    : 'Bấm "Tự sinh mô phỏng theo giáo án bài này" để tạo thanh trượt tương tác riêng cho bài học.'}
                </p>
              )}
            </div>
          )}

          {diagramMode === 'freefall' && (
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between">
                  <span>Độ cao thả rơi h₀</span>
                  <span className="font-mono-tabular font-semibold">{dropHeight} m</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={80}
                  step={5}
                  value={dropHeight}
                  onChange={(e) => {
                    setDropHeight(Number(e.target.value));
                    setFfTime(0);
                  }}
                  className="mt-1 w-full accent-[#164E78]"
                />
              </div>
              <div>
                <div className="flex justify-between">
                  <span>Gia tốc rơi tự do g</span>
                  <span className="font-mono-tabular font-semibold">{gravityG.toFixed(1)} m/s²</span>
                </div>
                <input
                  type="range"
                  min={1.6}
                  max={10.0}
                  step={0.2}
                  value={gravityG}
                  onChange={(e) => {
                    setGravityG(Number(e.target.value));
                    setFfTime(0);
                  }}
                  className="mt-1 w-full accent-[#0284C7]"
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {[
                    { label: 'Trái Đất (9,8)', val: 9.8 },
                    { label: 'Chuẩn SGK (10)', val: 10.0 },
                    { label: 'Mặt Trăng (1,6)', val: 1.6 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setGravityG(preset.val);
                        setFfTime(0);
                      }}
                      className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                        Math.abs(gravityG - preset.val) < 0.05
                          ? 'bg-[#164E78] text-white'
                          : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 text-center dark:bg-slate-900">
                {freeFallGraphType === 'vt' ? (
                  <MathFormula
                    latex={`v = g t = ${gravityG.toFixed(1)} \\times ${totalFallTime.toFixed(2)} \\approx ${impactVelocity.toFixed(1)}\\,\\text{m/s}`}
                  />
                ) : (
                  <MathFormula
                    latex={`t = \\sqrt{\\frac{2h}{g}} = \\sqrt{\\frac{2(${dropHeight})}{${gravityG.toFixed(1)}}} \\approx ${totalFallTime.toFixed(2)}\\,\\text{s}`}
                  />
                )}
              </div>
            </div>
          )}

          {diagramMode === 'vectors' && (
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between">
                  <span>Độ lớn lực F₁</span>
                  <span className="font-mono-tabular font-semibold">{f1} N</span>
                </div>
                <input type="range" min={1} max={6} step={1} value={f1} onChange={(e) => setF1(Number(e.target.value))} className="mt-1 w-full accent-[#164E78]" />
              </div>
              <div>
                <div className="flex justify-between">
                  <span>Độ lớn lực F₂</span>
                  <span className="font-mono-tabular font-semibold">{f2} N</span>
                </div>
                <input type="range" min={1} max={6} step={1} value={f2} onChange={(e) => setF2(Number(e.target.value))} className="mt-1 w-full accent-[#0284C7]" />
              </div>
              <div>
                <div className="flex justify-between">
                  <span>Góc α giữa hai vectơ</span>
                  <span className="font-mono-tabular font-semibold">{alphaDeg}°</span>
                </div>
                <input type="range" min={0} max={150} step={15} value={alphaDeg} onChange={(e) => setAlphaDeg(Number(e.target.value))} className="mt-1 w-full accent-[#D97706]" />
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 text-center dark:bg-slate-900">
                <MathFormula latex={`F = \\sqrt{${f1}^2 + ${f2}^2 + 2(${f1})(${f2})\\cos(${alphaDeg}^\\circ)} \\approx ${resultant.toFixed(1)}\\,\\text{N}`} />
              </div>
            </div>
          )}

          {diagramMode === 'graph' && (
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between">
                  <span>Vận tốc không đổi (độ dốc đồ thị)</span>
                  <span className="font-mono-tabular font-semibold">{velocity.toFixed(1)} m/s</span>
                </div>
                <input type="range" min={1} max={4} step={0.5} value={velocity} onChange={(e) => setVelocity(Number(e.target.value))} className="mt-1 w-full accent-[#164E78]" />
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 text-center dark:bg-slate-900">
                <MathFormula latex={`v = \\frac{\\Delta d}{\\Delta t} = ${velocity.toFixed(1)}\\,\\text{m/s}`} />
              </div>
            </div>
          )}

          {diagramMode === 'shm' && (
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between">
                  <span>Biên độ dao động A</span>
                  <span className="font-mono-tabular font-semibold">{amplitude} cm</span>
                </div>
                <input type="range" min={2} max={8} step={1} value={amplitude} onChange={(e) => setAmplitude(Number(e.target.value))} className="mt-1 w-full accent-[#164E78]" />
              </div>
              <div>
                <div className="flex justify-between">
                  <span>Tần số dao động f</span>
                  <span className="font-mono-tabular font-semibold">{frequency.toFixed(2)} Hz (T = {period.toFixed(1)}s)</span>
                </div>
                <input type="range" min={0.25} max={1.0} step={0.25} value={frequency} onChange={(e) => setFrequency(Number(e.target.value))} className="mt-1 w-full accent-[#0284C7]" />
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 text-center dark:bg-slate-900">
                <MathFormula latex={`x = ${amplitude}\\cos(${(2 * frequency).toFixed(1)}\\pi t)\\;(\\text{cm})`} />
              </div>
            </div>
          )}

          {diagramMode === 'flux' && (
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between">
                  <span>Cảm ứng từ B</span>
                  <span className="font-mono-tabular font-semibold">{bField.toFixed(1)} T</span>
                </div>
                <input type="range" min={0.2} max={1.0} step={0.2} value={bField} onChange={(e) => setBField(Number(e.target.value))} className="mt-1 w-full accent-[#0284C7]" />
              </div>
              <div>
                <div className="flex justify-between">
                  <span>Diện tích khung dây S</span>
                  <span className="font-mono-tabular font-semibold">{area.toFixed(1)} m²</span>
                </div>
                <input type="range" min={0.1} max={0.5} step={0.1} value={area} onChange={(e) => setArea(Number(e.target.value))} className="mt-1 w-full accent-[#164E78]" />
              </div>
              <div>
                <div className="flex justify-between">
                  <span>Góc α giữa pháp tuyến n⃗ và B⃗</span>
                  <span className="font-mono-tabular font-semibold">{fluxAngleDeg}°</span>
                </div>
                <input type="range" min={0} max={90} step={15} value={fluxAngleDeg} onChange={(e) => setFluxAngleDeg(Number(e.target.value))} className="mt-1 w-full accent-[#D97706]" />
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 text-center dark:bg-slate-900">
                <MathFormula latex={`\\Phi = ${bField.toFixed(1)} \\times ${area.toFixed(1)} \\times \\cos(${fluxAngleDeg}^\\circ) = ${magneticFlux.toFixed(2)}\\,\\text{Wb}`} />
              </div>
            </div>
          )}

          <div className="space-y-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                Câu mô tả tiếng Anh theo thông số vừa chỉnh
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPracticeLength('short')}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                    practiceLength === 'short'
                      ? 'bg-[#164E78] text-white'
                      : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  1 câu ngắn
                </button>
                <button
                  type="button"
                  onClick={() => setPracticeLength('full')}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                    practiceLength === 'full'
                      ? 'bg-[#164E78] text-white'
                      : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  Đủ đoạn
                </button>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[#101827] dark:text-slate-100">
              “{activeSentence}”
            </p>
            <SentencePhonetics text={activeSentence} />
            <div className="pt-1">
              <SpeakButton text={activeSentence} voiceId={voiceId} speed={speed} label="Đọc mẫu câu mô tả" />
            </div>
          </div>
        </div>
      </div>

      <VoiceRecorderCard
        targetText={activeSentence}
        contextType="Luyện mô tả đồ thị và mô phỏng Vật lí"
        physicsTopic={activeLesson.title}
        voiceId={voiceId}
        speed={speed}
        recordingConsent={recordingConsent}
        onGrantConsent={onGrantConsent}
        onSaveMistake={onSaveMistake}
        onEvaluationComplete={(res: SpeechEvaluationResult) =>
          onPracticeLogged?.(activeScript.topic, res.overallScore ?? undefined)
        }
      />
    </div>
  );
}
