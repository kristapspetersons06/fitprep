import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_HANGBOARD_CONFIG,
  HANGBOARD_PRESETS,
  MOBILITY_FLOW_STEPS,
  STORAGE_KEYS,
} from '../data/defaultPlan';
import {
  HangboardConfig,
  HangboardPhase,
  TimerMode,
  TimerStatus,
} from '../types/training';
import {
  playCompleteFanfare,
  playCountdownTick,
  playHalfwayChime,
  playRestChime,
  playWorkChime,
  unlockAudio,
} from '../utils/audio';
import { useLocalStorage } from './useLocalStorage';

interface TimerEngineState {
  mode: TimerMode;
  status: TimerStatus;
  label: string;
  secondsLeft: number;
  totalSeconds: number;
  // Hangboard state
  hangPhase: HangboardPhase;
  currentRep: number;
  currentSet: number;
  // Mobility state
  mobilityStepIndex: number;
  mobilityTotalElapsed: number;
}

const TOTAL_MOBILITY_SECONDS = MOBILITY_FLOW_STEPS.reduce(
  (sum, step) => sum + step.durationSeconds,
  0
);

export function formatSeconds(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function useTimer() {
  const [hangConfig, setHangConfig] = useLocalStorage<HangboardConfig>(
    STORAGE_KEYS.HANGBOARD,
    DEFAULT_HANGBOARD_CONFIG
  );

  const [muted, setMuted] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);

  const [state, setState] = useState<TimerEngineState>({
    mode: 'rest',
    status: 'idle',
    label: 'Rest Timer',
    secondsLeft: 90,
    totalSeconds: 90,
    hangPhase: 'prep',
    currentRep: 1,
    currentSet: 1,
    mobilityStepIndex: 0,
    mobilityTotalElapsed: 0,
  });

  const stateRef = useRef(state);
  stateRef.current = state;

  const hangConfigRef = useRef(hangConfig);
  hangConfigRef.current = hangConfig;

  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const releaseWakeLock = useCallback(async () => {
    if (wakeLockRef.current) {
      try {
        await wakeLockRef.current.release();
      } catch {
        // Ignore release error
      }
      wakeLockRef.current = null;
    }
    setWakeLockActive(false);
  }, []);

  const acquireWakeLock = useCallback(async () => {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      wakeLockRef.current = sentinel;
      setWakeLockActive(true);
      sentinel.addEventListener('release', () => {
        setWakeLockActive(false);
      });
    } catch {
      setWakeLockActive(false);
    }
  }, []);

  // Keep Wake Lock synced with running status
  useEffect(() => {
    if (state.status === 'running') {
      void acquireWakeLock();
    } else {
      void releaseWakeLock();
    }
  }, [state.status, acquireWakeLock, releaseWakeLock]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && stateRef.current.status === 'running') {
        void acquireWakeLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      void releaseWakeLock();
    };
  }, [acquireWakeLock, releaseWakeLock]);

  // 1-second interval tick engine
  useEffect(() => {
    if (state.status !== 'running') return;

    const interval = window.setInterval(() => {
      setState((prev) => {
        if (prev.status !== 'running') return prev;
        const isMuted = mutedRef.current;

        // Mobility halfway chime for bilateral side switches
        if (prev.mode === 'mobility') {
          const currentStep = MOBILITY_FLOW_STEPS[prev.mobilityStepIndex];
          if (currentStep?.sideNote) {
            const halfwayRemaining = Math.floor(currentStep.durationSeconds / 2) + 1;
            if (prev.secondsLeft === halfwayRemaining) {
              playHalfwayChime(isMuted);
            }
          }
        }

        // Countdown ticks on final 3 seconds
        if (prev.secondsLeft > 1 && prev.secondsLeft <= 4) {
          playCountdownTick(isMuted);
        }

        if (prev.secondsLeft > 1) {
          return {
            ...prev,
            secondsLeft: prev.secondsLeft - 1,
            mobilityTotalElapsed:
              prev.mode === 'mobility'
                ? Math.min(TOTAL_MOBILITY_SECONDS, prev.mobilityTotalElapsed + 1)
                : prev.mobilityTotalElapsed,
          };
        }

        // secondsLeft reached 1 -> transition now!
        if (prev.mode === 'rest') {
          playCompleteFanfare(isMuted);
          return {
            ...prev,
            secondsLeft: 0,
            status: 'completed',
          };
        }

        if (prev.mode === 'hangboard') {
          const cfg = hangConfigRef.current;

          if (prev.hangPhase === 'prep') {
            playWorkChime(isMuted);
            return {
              ...prev,
              hangPhase: 'hang',
              label: `Hang • Set ${prev.currentSet}/${cfg.sets} • Rep ${prev.currentRep}/${cfg.reps}`,
              secondsLeft: cfg.hangSec,
              totalSeconds: cfg.hangSec,
            };
          }

          if (prev.hangPhase === 'hang') {
            if (prev.currentRep < cfg.reps && cfg.restSec > 0) {
              playRestChime(isMuted);
              return {
                ...prev,
                hangPhase: 'rest',
                label: `Rest • Set ${prev.currentSet}/${cfg.sets} • Next Rep ${prev.currentRep + 1}/${cfg.reps}`,
                secondsLeft: cfg.restSec,
                totalSeconds: cfg.restSec,
              };
            }

            // Completed final rep of set
            if (prev.currentSet < cfg.sets) {
              playRestChime(isMuted);
              return {
                ...prev,
                hangPhase: 'setRest',
                label: `Set Rest • Prepare for Set ${prev.currentSet + 1}/${cfg.sets}`,
                secondsLeft: cfg.setRestSec,
                totalSeconds: cfg.setRestSec,
              };
            }

            playCompleteFanfare(isMuted);
            return {
              ...prev,
              secondsLeft: 0,
              status: 'completed',
              label: 'Hangboard Protocol Complete',
            };
          }

          if (prev.hangPhase === 'rest') {
            const nextRep = prev.currentRep + 1;
            playWorkChime(isMuted);
            return {
              ...prev,
              hangPhase: 'hang',
              currentRep: nextRep,
              label: `Hang • Set ${prev.currentSet}/${cfg.sets} • Rep ${nextRep}/${cfg.reps}`,
              secondsLeft: cfg.hangSec,
              totalSeconds: cfg.hangSec,
            };
          }

          if (prev.hangPhase === 'setRest') {
            const nextSet = prev.currentSet + 1;
            playWorkChime(isMuted);
            return {
              ...prev,
              hangPhase: 'hang',
              currentSet: nextSet,
              currentRep: 1,
              label: `Hang • Set ${nextSet}/${cfg.sets} • Rep 1/${cfg.reps}`,
              secondsLeft: cfg.hangSec,
              totalSeconds: cfg.hangSec,
            };
          }
        }

        if (prev.mode === 'mobility') {
          const nextIdx = prev.mobilityStepIndex + 1;
          const nextElapsed = Math.min(TOTAL_MOBILITY_SECONDS, prev.mobilityTotalElapsed + 1);

          if (nextIdx < MOBILITY_FLOW_STEPS.length) {
            const nextStep = MOBILITY_FLOW_STEPS[nextIdx];
            playWorkChime(isMuted);
            return {
              ...prev,
              mobilityStepIndex: nextIdx,
              label: nextStep.name,
              secondsLeft: nextStep.durationSeconds,
              totalSeconds: nextStep.durationSeconds,
              mobilityTotalElapsed: nextElapsed,
            };
          }

          playCompleteFanfare(isMuted);
          return {
            ...prev,
            secondsLeft: 0,
            status: 'completed',
            label: '10-Min Mobility Complete',
            mobilityTotalElapsed: TOTAL_MOBILITY_SECONDS,
          };
        }

        return prev;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [state.status]);

  const startRestTimer = useCallback((seconds: number, label = 'Rest Timer') => {
    unlockAudio();
    const safeSeconds = Math.max(5, Math.round(seconds));
    playWorkChime(mutedRef.current);
    setState({
      mode: 'rest',
      status: 'running',
      label,
      secondsLeft: safeSeconds,
      totalSeconds: safeSeconds,
      hangPhase: 'prep',
      currentRep: 1,
      currentSet: 1,
      mobilityStepIndex: 0,
      mobilityTotalElapsed: 0,
    });
  }, []);

  const startHangboardTimer = useCallback(() => {
    unlockAudio();
    const cfg = hangConfigRef.current;
    playCountdownTick(mutedRef.current);
    setState({
      mode: 'hangboard',
      status: 'running',
      label: `Get Ready • Set 1/${cfg.sets}`,
      secondsLeft: cfg.prepSec,
      totalSeconds: cfg.prepSec,
      hangPhase: 'prep',
      currentRep: 1,
      currentSet: 1,
      mobilityStepIndex: 0,
      mobilityTotalElapsed: 0,
    });
  }, []);

  const startHangboardPreset = useCallback(
    (presetId: 'maxhangs' | 'repeaters') => {
      unlockAudio();
      const preset = HANGBOARD_PRESETS[presetId];
      const cfg = preset.config;
      hangConfigRef.current = cfg;
      setHangConfig(cfg);
      playCountdownTick(mutedRef.current);
      setState({
        mode: 'hangboard',
        status: 'running',
        label: `${preset.title} • Get Ready`,
        secondsLeft: cfg.prepSec,
        totalSeconds: cfg.prepSec,
        hangPhase: 'prep',
        currentRep: 1,
        currentSet: 1,
        mobilityStepIndex: 0,
        mobilityTotalElapsed: 0,
      });
    },
    [setHangConfig]
  );

  const startMobilityFlow = useCallback((startStepIndex = 0) => {
    unlockAudio();
    const idx = Math.max(0, Math.min(MOBILITY_FLOW_STEPS.length - 1, startStepIndex));
    const step = MOBILITY_FLOW_STEPS[idx];
    const priorSeconds = MOBILITY_FLOW_STEPS.slice(0, idx).reduce(
      (sum, item) => sum + item.durationSeconds,
      0
    );
    playWorkChime(mutedRef.current);
    setState({
      mode: 'mobility',
      status: 'running',
      label: step.name,
      secondsLeft: step.durationSeconds,
      totalSeconds: step.durationSeconds,
      hangPhase: 'prep',
      currentRep: 1,
      currentSet: 1,
      mobilityStepIndex: idx,
      mobilityTotalElapsed: priorSeconds,
    });
  }, []);

  const skipMobilityStep = useCallback((direction: 1 | -1) => {
    unlockAudio();
    setState((prev) => {
      if (prev.mode !== 'mobility') return prev;
      const nextIdx = Math.max(
        0,
        Math.min(MOBILITY_FLOW_STEPS.length - 1, prev.mobilityStepIndex + direction)
      );
      const step = MOBILITY_FLOW_STEPS[nextIdx];
      const priorSeconds = MOBILITY_FLOW_STEPS.slice(0, nextIdx).reduce(
        (sum, item) => sum + item.durationSeconds,
        0
      );
      playWorkChime(mutedRef.current);
      return {
        ...prev,
        status: 'running',
        mobilityStepIndex: nextIdx,
        label: step.name,
        secondsLeft: step.durationSeconds,
        totalSeconds: step.durationSeconds,
        mobilityTotalElapsed: priorSeconds,
      };
    });
  }, []);

  const togglePause = useCallback(() => {
    unlockAudio();
    setState((prev) => {
      if (prev.status === 'running') {
        return { ...prev, status: 'paused' };
      }
      if (prev.status === 'paused') {
        return { ...prev, status: 'running' };
      }
      return prev;
    });
  }, []);

  const resetTimer = useCallback(() => {
    setState((prev) => {
      if (prev.mode === 'rest') {
        return {
          ...prev,
          status: 'idle',
          secondsLeft: prev.totalSeconds,
        };
      }
      if (prev.mode === 'hangboard') {
        const cfg = hangConfigRef.current;
        return {
          ...prev,
          status: 'idle',
          hangPhase: 'prep',
          currentRep: 1,
          currentSet: 1,
          label: `Hangboard ${cfg.hangSec}s / ${cfg.restSec}s × ${cfg.reps}`,
          secondsLeft: cfg.prepSec,
          totalSeconds: cfg.prepSec,
        };
      }
      const firstStep = MOBILITY_FLOW_STEPS[0];
      return {
        ...prev,
        status: 'idle',
        mobilityStepIndex: 0,
        mobilityTotalElapsed: 0,
        label: firstStep.name,
        secondsLeft: firstStep.durationSeconds,
        totalSeconds: firstStep.durationSeconds,
      };
    });
  }, []);

  const selectMode = useCallback((mode: TimerMode) => {
    setState((prev) => {
      if (prev.status === 'running') return prev;
      if (mode === 'rest') {
        return {
          ...prev,
          mode: 'rest',
          status: 'idle',
          label: 'Rest Timer',
          secondsLeft: 90,
          totalSeconds: 90,
        };
      }
      if (mode === 'hangboard') {
        const cfg = hangConfigRef.current;
        return {
          ...prev,
          mode: 'hangboard',
          status: 'idle',
          hangPhase: 'prep',
          currentRep: 1,
          currentSet: 1,
          label: `Hangboard ${cfg.hangSec}s / ${cfg.restSec}s × ${cfg.reps}`,
          secondsLeft: cfg.prepSec,
          totalSeconds: cfg.prepSec,
        };
      }
      const firstStep = MOBILITY_FLOW_STEPS[0];
      return {
        ...prev,
        mode: 'mobility',
        status: 'idle',
        mobilityStepIndex: 0,
        mobilityTotalElapsed: 0,
        label: firstStep.name,
        secondsLeft: firstStep.durationSeconds,
        totalSeconds: firstStep.durationSeconds,
      };
    });
  }, []);

  const addRestSeconds = useCallback((deltaSec: number) => {
    unlockAudio();
    setState((prev) => {
      if (prev.mode !== 'rest') return prev;
      const nextSecondsLeft = Math.max(5, prev.secondsLeft + deltaSec);
      const nextTotal = Math.max(prev.totalSeconds, nextSecondsLeft);
      return {
        ...prev,
        status: prev.status === 'completed' ? 'running' : prev.status,
        secondsLeft: nextSecondsLeft,
        totalSeconds: nextTotal,
      };
    });
  }, []);

  const skipRest = useCallback(() => {
    setState((prev) => {
      if (prev.mode !== 'rest') return prev;
      return {
        ...prev,
        status: 'idle',
        secondsLeft: prev.totalSeconds,
      };
    });
  }, []);

  return {
    state,
    hangConfig,
    setHangConfig,
    muted,
    setMuted,
    wakeLockActive,
    totalMobilitySeconds: TOTAL_MOBILITY_SECONDS,
    startRestTimer,
    startHangboardTimer,
    startHangboardPreset,
    startMobilityFlow,
    skipMobilityStep,
    addRestSeconds,
    skipRest,
    togglePause,
    resetTimer,
    selectMode,
  };
}

export type TimerController = ReturnType<typeof useTimer>;
