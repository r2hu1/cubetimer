import type { Penalty } from '@/lib/stats/average';
import { useCallback, useEffect, useRef, useState } from 'react';

export type TimerPhase = 'idle' | 'holding' | 'ready' | 'inspecting' | 'running' | 'stopped';

export interface StopResult {
  elapsedMs: number;
  penalty: Penalty;
}

export interface TimerEngineOptions {
  inspectionEnabled: boolean;
  inspectionSeconds: number;
  holdDelayMs: number;
  onStop?: (result: StopResult) => void;
}

export interface TimerEngine {
  phase: TimerPhase;
  displayMs: number;
  inspectionRemaining: number;
  inspectionPenalty: Penalty;
  onPressIn: () => void;
  onPressOut: () => void;
  reset: () => void;
}

export function useTimerEngine(options: TimerEngineOptions): TimerEngine {
  const { inspectionEnabled, inspectionSeconds, holdDelayMs, onStop } = options;

  const [phase, setPhase] = useState<TimerPhase>('idle');
  const [displayMs, setDisplayMs] = useState(0);
  const [inspectionRemaining, setInspectionRemaining] = useState(inspectionSeconds);
  const [inspectionPenalty, setInspectionPenalty] = useState<Penalty>('none');

  const phaseRef = useRef<TimerPhase>('idle');
  const holdTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loopRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const runStartRef = useRef(0);
  const inspectionEndRef = useRef(0);
  const penaltyRef = useRef<Penalty>('none');
  const onStopRef = useRef(onStop);
  onStopRef.current = onStop;

  const setPhaseBoth = useCallback((next: TimerPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const clearLoop = useCallback(() => {
    if (loopRef.current !== null) {
      clearInterval(loopRef.current);
      loopRef.current = null;
    }
  }, []);

  const stopWithPenalty = useCallback(
    (penalty: Penalty, elapsedOverride?: number) => {
      clearLoop();
      const elapsed = elapsedOverride ?? Math.max(0, performance.now() - runStartRef.current);
      setDisplayMs(elapsed);
      setPhaseBoth('stopped');
      onStopRef.current?.({ elapsedMs: elapsed, penalty });
    },
    [clearLoop, setPhaseBoth]
  );

  useEffect(() => {
    if (phaseRef.current === 'running' || phaseRef.current === 'inspecting') {
      const tick = () => {
        const now = performance.now();
        if (phaseRef.current === 'running') {
          setDisplayMs(now - runStartRef.current);
        } else if (phaseRef.current === 'inspecting') {
          const remaining = (inspectionEndRef.current - now) / 1000;
          setInspectionRemaining(remaining);
          if (remaining <= 0 && penaltyRef.current === 'none') {
            penaltyRef.current = 'plus2';
            setInspectionPenalty('plus2');
          } else if (remaining <= -2) {
            stopWithPenalty('dnf', 0);
          }
        }
      };
      loopRef.current = setInterval(tick, 20);
      return clearLoop;
    }
  }, [phase, clearLoop, stopWithPenalty]);

  useEffect(() => clearLoop, [clearLoop]);

  const beginHold = useCallback(() => {
    clearLoop();
    penaltyRef.current = 'none';
    setInspectionPenalty('none');
    setInspectionRemaining(inspectionSeconds);
    setPhaseBoth('holding');
    if (holdTimeoutRef.current) {
      clearTimeout(holdTimeoutRef.current);
    }
    holdTimeoutRef.current = setTimeout(() => {
      holdTimeoutRef.current = null;
      setPhaseBoth('ready');
    }, holdDelayMs);
  }, [clearLoop, holdDelayMs, inspectionSeconds, setInspectionPenalty, setInspectionRemaining, setPhaseBoth]);

  const startRun = useCallback(() => {
    runStartRef.current = performance.now();
    setDisplayMs(0);
    setPhaseBoth('running');
  }, [setDisplayMs, setPhaseBoth]);

  const onPressIn = useCallback(() => {
    const current = phaseRef.current;
    if (current === 'running') {
      stopWithPenalty('none');
    } else if (current === 'inspecting') {
      startRun();
    } else if (current === 'idle' || current === 'stopped') {
      beginHold();
    }
  }, [beginHold, startRun, stopWithPenalty]);

  const onPressOut = useCallback(() => {
    const current = phaseRef.current;
    if (current === 'holding') {
      if (holdTimeoutRef.current) {
        clearTimeout(holdTimeoutRef.current);
        holdTimeoutRef.current = null;
      }
      setPhaseBoth('idle');
    } else if (current === 'ready') {
      if (inspectionEnabled) {
        inspectionEndRef.current = performance.now() + inspectionSeconds * 1000;
        setPhaseBoth('inspecting');
      } else {
        startRun();
      }
    }
  }, [inspectionEnabled, inspectionSeconds, setPhaseBoth, startRun]);

  const reset = useCallback(() => {
    clearLoop();
    setDisplayMs(0);
    setInspectionPenalty('none');
    setInspectionRemaining(inspectionSeconds);
    setPhaseBoth('idle');
  }, [clearLoop, inspectionSeconds, setInspectionPenalty, setInspectionRemaining, setPhaseBoth]);

  return {
    phase,
    displayMs,
    inspectionRemaining,
    inspectionPenalty,
    onPressIn,
    onPressOut,
    reset,
  };
}