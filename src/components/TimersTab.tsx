import React from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer as TimerIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HANGBOARD_PRESETS, MOBILITY_FLOW_STEPS } from '../data/defaultPlan';
import { formatSeconds, TimerController } from '../hooks/useTimer';
import { TimerMode } from '../types/training';

interface TimersTabProps {
  timer: TimerController;
  inDrawer?: boolean;
  onMarkMobilityComplete?: () => void;
}

const REST_PRESETS = [
  { seconds: 60, label: '60s', sub: 'Core / Quick' },
  { seconds: 90, label: '90s', sub: 'Strength / Slab' },
  { seconds: 120, label: '2:00', sub: 'Heavy Pull / ARC' },
  { seconds: 240, label: '4:00', sub: '4×4 Circuit' },
];

export const TimersTab: React.FC<TimersTabProps> = ({
  timer,
  inDrawer = false,
  onMarkMobilityComplete,
}) => {
  const {
    state,
    hangConfig,
    setHangConfig,
    muted,
    setMuted,
    wakeLockActive,
    totalMobilitySeconds,
    startRestTimer,
    startHangboardTimer,
    startHangboardPreset,
    startMobilityFlow,
    skipMobilityStep,
    togglePause,
    resetTimer,
    selectMode,
  } = timer;

  const progressPct =
    state.totalSeconds > 0
      ? Math.max(
          0,
          Math.min(100, ((state.totalSeconds - state.secondsLeft) / state.totalSeconds) * 100)
        )
      : 0;

  const mobilityTotalPct = Math.max(
    0,
    Math.min(100, (state.mobilityTotalElapsed / totalMobilitySeconds) * 100)
  );

  const currentMobilityStep = MOBILITY_FLOW_STEPS[state.mobilityStepIndex];

  const handleModeSwitch = (mode: TimerMode) => {
    selectMode(mode);
  };

  const getTimerColorClass = () => {
    if (state.status === 'completed') return 'text-alpineEmerald';
    if (state.mode === 'hangboard') {
      if (state.hangPhase === 'hang') return 'text-glacier';
      if (state.hangPhase === 'prep') return 'text-summit';
      return 'text-alpineEmerald';
    }
    if (state.mode === 'mobility') return 'text-glacier';
    return 'text-summit';
  };

  const getProgressBarColor = () => {
    if (state.status === 'completed') return 'bg-alpineEmerald';
    if (state.mode === 'hangboard' && state.hangPhase === 'hang') return 'bg-glacier';
    if (state.mode === 'mobility') return 'bg-glacier';
    return 'bg-summit';
  };

  const updateHangField = (field: keyof typeof hangConfig, raw: string, min: number, max: number) => {
    const val = Number.parseInt(raw, 10);
    if (Number.isNaN(val)) return;
    const clamped = Math.max(min, Math.min(max, val));
    setHangConfig((prev) => ({ ...prev, [field]: clamped }));
  };

  return (
    <div className={inDrawer ? 'space-y-4' : 'space-y-4 pb-6'}>
      {/* Mode Selector + Hardware Indicators */}
      <div className="flex items-center justify-between gap-2">
        <div className="grid grid-cols-3 gap-1.5 flex-1 bg-obsidian p-1 rounded-xl border border-borderSubtle">
          {(
            [
              { id: 'rest', label: 'Rest' },
              { id: 'hangboard', label: 'Hangboard' },
              { id: 'mobility', label: '10m Mobility' },
            ] as { id: TimerMode; label: string }[]
          ).map((item) => {
            const active = state.mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleModeSwitch(item.id)}
                disabled={state.status === 'running' && !active}
                className={`min-h-[44px] px-2 rounded-lg text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-card text-glacier border border-glacier/40'
                    : 'text-slate-400 hover:text-slate-200 disabled:opacity-40'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setMuted((prev) => !prev)}
          aria-label={muted ? 'Unmute timer chimes' : 'Mute timer chimes'}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-card border border-borderSubtle text-slate-300 hover:text-white"
        >
          {muted ? <VolumeX className="w-5 h-5 text-slate-500" /> : <Volume2 className="w-5 h-5 text-glacier" />}
        </button>
      </div>

      {/* Main Countdown Card */}
      <div className="bg-card border border-borderSubtle rounded-2xl p-5 shadow-lg">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-start gap-2 min-w-0">
            {state.mode === 'hangboard' ? (
              <Flame className="w-4 h-4 text-glacier shrink-0 mt-0.5" />
            ) : state.mode === 'mobility' ? (
              <Sparkles className="w-4 h-4 text-glacier shrink-0 mt-0.5" />
            ) : (
              <TimerIcon className="w-4 h-4 text-summit shrink-0 mt-0.5" />
            )}
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300 leading-snug">
              {state.label}
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border shrink-0 whitespace-nowrap ${
              wakeLockActive
                ? 'bg-alpineEmerald/15 text-alpineEmerald border-alpineEmerald/30'
                : 'bg-obsidian text-slate-400 border-borderSubtle'
            }`}
          >
            <ShieldCheck className="w-3 h-3" />
            {wakeLockActive ? 'Awake' : 'Wake Lock'}
          </span>
        </div>

        {/* Countdown Clock */}
        <div className="text-center py-3">
          <div
            data-testid="timer-display"
            className={`font-mono text-6xl font-bold tracking-tight tabular-nums ${getTimerColorClass()}`}
          >
            {formatSeconds(state.secondsLeft)}
          </div>
          {state.mode === 'hangboard' && (
            <div className="mt-2 flex items-center justify-center gap-2 text-xs text-slate-300">
              <span className="px-2.5 py-1 rounded-full bg-obsidian border border-borderSubtle font-mono">
                Set {state.currentSet}/{hangConfig.sets}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-obsidian border border-borderSubtle font-mono">
                Rep {state.currentRep}/{hangConfig.reps}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-obsidian border border-borderSubtle uppercase font-semibold text-glacier">
                {state.hangPhase === 'setRest' ? 'Set Rest' : state.hangPhase}
              </span>
            </div>
          )}
          {state.mode === 'mobility' && currentMobilityStep && (
            <div className="mt-3 text-left bg-obsidian/80 border border-borderSubtle rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-glacier font-semibold">
                <span>
                  Step {state.mobilityStepIndex + 1} of {MOBILITY_FLOW_STEPS.length}
                </span>
                <span className="font-mono">
                  Total {formatSeconds(state.mobilityTotalElapsed)} / 10:00
                </span>
              </div>
              {currentMobilityStep.imagePath && (
                <div className="rounded-lg overflow-hidden border border-borderSubtle bg-[#0F151D]">
                  <img
                    src={currentMobilityStep.imagePath}
                    alt={`${currentMobilityStep.name} form diagram`}
                    className="w-full h-auto max-h-44 object-contain mx-auto block"
                  />
                </div>
              )}
              {currentMobilityStep.sideNote && (
                <p className="text-xs font-semibold text-summit">
                  {currentMobilityStep.sideNote}
                </p>
              )}
              <p className="text-xs text-slate-300 leading-relaxed">
                {currentMobilityStep.cue}
              </p>
              {currentMobilityStep.formCues && currentMobilityStep.formCues.length > 0 && (
                <ul className="space-y-1 text-[11px] text-slate-400 leading-relaxed">
                  {currentMobilityStep.formCues.map((fc, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-glacier">•</span>
                      <span>{fc}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Step Progress Bar */}
        <div className="w-full h-2.5 bg-obsidian rounded-full overflow-hidden border border-borderSubtle mt-2">
          <div
            className={`h-full transition-all duration-300 ${getProgressBarColor()}`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Primary Timer Controls (44px+ Tap Targets) */}
        <div className="grid grid-cols-2 gap-2.5 mt-4">
          {state.status === 'running' || state.status === 'paused' ? (
            <button
              type="button"
              onClick={togglePause}
              className="min-h-[48px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2 bg-summit text-obsidian hover:brightness-110 active:scale-[0.99] transition"
            >
              {state.status === 'running' ? (
                <>
                  <Pause className="w-5 h-5" /> Pause
                </>
              ) : (
                <>
                  <Play className="w-5 h-5" /> Resume
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (state.mode === 'hangboard') startHangboardTimer();
                else if (state.mode === 'mobility') startMobilityFlow(0);
                else startRestTimer(state.totalSeconds || 90, state.label);
              }}
              className="min-h-[48px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2 bg-glacier text-obsidian hover:brightness-110 active:scale-[0.99] transition"
            >
              <Play className="w-5 h-5" /> Start
            </button>
          )}

          <button
            type="button"
            onClick={resetTimer}
            className="min-h-[48px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2 bg-obsidian border border-borderSubtle text-slate-200 hover:bg-cardHover active:scale-[0.99] transition"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
        </div>

        {state.mode === 'mobility' && state.status === 'completed' && onMarkMobilityComplete && (
          <button
            type="button"
            onClick={onMarkMobilityComplete}
            className="w-full mt-3 min-h-[48px] rounded-xl bg-alpineEmerald text-obsidian font-bold text-sm flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-5 h-5" /> Mark Today&apos;s Mobility Done
          </button>
        )}
      </div>

      {/* Mode-Specific Controls */}
      {state.mode === 'rest' && (
        <div className="bg-card border border-borderSubtle rounded-2xl p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Quick Rest Presets (1-Tap Launch)
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            {REST_PRESETS.map((preset) => (
              <button
                key={preset.seconds}
                type="button"
                onClick={() => startRestTimer(preset.seconds, `Rest • ${preset.label}`)}
                className="min-h-[54px] px-3 py-2 rounded-xl bg-obsidian border border-borderSubtle hover:border-summit/60 text-left flex items-center justify-between transition"
              >
                <div>
                  <div className="font-mono text-lg font-bold text-summit">{preset.label}</div>
                  <div className="text-[11px] text-slate-400">{preset.sub}</div>
                </div>
                <Play className="w-4 h-4 text-slate-400" />
              </button>
            ))}
          </div>
        </div>
      )}

      {state.mode === 'hangboard' && (
        <div className="space-y-3">
          {/* Dedicated Home Hangboard Presets */}
          <div className="bg-card border border-glacier/30 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-glacier">
                🏠 Home Hangboard Protocols (1-Tap Launch)
              </h3>
              <span className="text-[11px] text-slate-400 font-mono">18–20 mm</span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                data-testid="preset-maxhangs"
                onClick={() => startHangboardPreset('maxhangs')}
                className="min-h-[54px] px-3.5 py-2.5 rounded-xl bg-obsidian border border-borderSubtle hover:border-glacier/60 text-left flex items-center justify-between gap-3 transition active:scale-[0.99]"
              >
                <div>
                  <div className="text-sm font-bold text-white">
                    {HANGBOARD_PRESETS.maxhangs.title}
                  </div>
                  <div className="text-xs font-mono text-summit mt-0.5">
                    {HANGBOARD_PRESETS.maxhangs.summary}
                  </div>
                </div>
                <Play className="w-5 h-5 text-glacier shrink-0" />
              </button>

              <button
                type="button"
                data-testid="preset-repeaters"
                onClick={() => startHangboardPreset('repeaters')}
                className="min-h-[54px] px-3.5 py-2.5 rounded-xl bg-obsidian border border-borderSubtle hover:border-glacier/60 text-left flex items-center justify-between gap-3 transition active:scale-[0.99]"
              >
                <div>
                  <div className="text-sm font-bold text-white">
                    {HANGBOARD_PRESETS.repeaters.title}
                  </div>
                  <div className="text-xs font-mono text-alpineEmerald mt-0.5">
                    {HANGBOARD_PRESETS.repeaters.summary}
                  </div>
                </div>
                <Play className="w-5 h-5 text-glacier shrink-0" />
              </button>
            </div>
          </div>

          <div className="bg-card border border-borderSubtle rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Custom Hangboard Config
              </h3>
              <span className="text-[11px] text-slate-400">{hangConfig.prepSec}s Prep</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="block">
                <span className="text-[11px] text-slate-400 block mb-1">Hang (s)</span>
                <input
                  type="number"
                  min={3}
                  max={30}
                  value={hangConfig.hangSec}
                  onChange={(e) => updateHangField('hangSec', e.target.value, 3, 30)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-borderSubtle text-white font-mono text-sm focus:border-glacier focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-400 block mb-1">Rest (s)</span>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={hangConfig.restSec}
                  onChange={(e) => updateHangField('restSec', e.target.value, 0, 30)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-borderSubtle text-white font-mono text-sm focus:border-glacier focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-400 block mb-1">Reps / Set</span>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={hangConfig.reps}
                  onChange={(e) => updateHangField('reps', e.target.value, 1, 12)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-borderSubtle text-white font-mono text-sm focus:border-glacier focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-400 block mb-1">Sets</span>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={hangConfig.sets}
                  onChange={(e) => updateHangField('sets', e.target.value, 1, 8)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-borderSubtle text-white font-mono text-sm focus:border-glacier focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-400 block mb-1">Set Rest (s)</span>
                <input
                  type="number"
                  min={30}
                  max={300}
                  value={hangConfig.setRestSec}
                  onChange={(e) => updateHangField('setRestSec', e.target.value, 30, 300)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-borderSubtle text-white font-mono text-sm focus:border-glacier focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-400 block mb-1">Prep (s)</span>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={hangConfig.prepSec}
                  onChange={(e) => updateHangField('prepSec', e.target.value, 1, 15)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-borderSubtle text-white font-mono text-sm focus:border-glacier focus:outline-none"
                />
              </label>
            </div>
            <p className="text-xs text-slate-400">
              Home Hangboard protocol: 18–20 mm edge, strict 90° PIP half-crimp, unstacked thumb, zero pulley pain.
            </p>
          </div>
        </div>
      )}

      {state.mode === 'mobility' && (
        <div className="bg-card border border-borderSubtle rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              10-Min Guided Mobility Script
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => skipMobilityStep(-1)}
                disabled={state.mobilityStepIndex === 0}
                aria-label="Previous mobility step"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-obsidian border border-borderSubtle text-slate-300 disabled:opacity-35"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => skipMobilityStep(1)}
                disabled={state.mobilityStepIndex === MOBILITY_FLOW_STEPS.length - 1}
                aria-label="Next mobility step"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-obsidian border border-borderSubtle text-slate-300 disabled:opacity-35"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="w-full h-1.5 bg-obsidian rounded-full overflow-hidden">
            <div
              className="h-full bg-alpineEmerald transition-all duration-300"
              style={{ width: `${mobilityTotalPct}%` }}
            />
          </div>

          <div className="space-y-2">
            {MOBILITY_FLOW_STEPS.map((step, idx) => {
              const isCurrent = idx === state.mobilityStepIndex;
              const isDone =
                state.status === 'completed' || idx < state.mobilityStepIndex;

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => startMobilityFlow(idx)}
                  className={`w-full min-h-[48px] px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-3 transition ${
                    isCurrent
                      ? 'bg-glacier/10 border-glacier/50 text-white'
                      : isDone
                      ? 'bg-alpineEmerald/10 border-alpineEmerald/30 text-slate-300'
                      : 'bg-obsidian border-borderSubtle text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold leading-snug">{step.name}</div>
                    {step.sideNote && (
                      <div className="text-[11px] text-summit">{step.sideNote}</div>
                    )}
                  </div>
                  <span className="font-mono text-xs font-semibold shrink-0 px-2 py-1 rounded-lg bg-card border border-borderSubtle">
                    {formatSeconds(step.durationSeconds)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
