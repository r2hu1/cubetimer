import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Icon } from '@/components/ui/icon';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import {
  adjustedTime,
  bestSingle,
  calculateAverage,
  formatTime,
  PUZZLES,
  type AverageResult,
  type PuzzleKey,
} from '@/lib/stats/average';
import { generateScramble } from '@/lib/scrambler/threeByThree';
import type { StopResult, TimerPhase } from '@/lib/timer/useTimerEngine';
import { useTimerEngine } from '@/lib/timer/useTimerEngine';
import { useSessionStore } from '@/store/useSessionStore';
import { useSolveStore } from '@/store/useSolveStore';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { cn } from '@/lib/utils';
import {
  ChevronDown,
  Gauge,
  Hand,
  HandMetal,
  Layers,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Square,
  Target,
  Timer,
  Trophy,
} from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import * as React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  FadeIn,
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const TIMER_PALETTE = {
  light: { idle: 'hsl(0 0% 9%)', hold: 'hsl(38 92% 50%)', go: 'hsl(150 100% 28%)' },
  dark: { idle: 'hsl(0 0% 98%)', hold: 'hsl(38 92% 60%)', go: 'hsl(140 100% 55%)' },
} as const;

const STATS = [
  { key: 'best', label: 'Best', icon: Trophy },
  { key: 'ao5', label: 'Ao5', icon: Gauge },
  { key: 'ao12', label: 'Ao12', icon: Target },
] as const;

export default function HomeScreen() {
  const router = useRouter();
  const sessions = useSessionStore((s) => s.sessions);
  const activeSessionId = useSessionStore((s) => s.activeSessionId);
  const setActiveSession = useSessionStore((s) => s.setActiveSession);
  const createSession = useSessionStore((s) => s.createSession);
  const solves = useSolveStore((s) => s.solves);
  const addSolve = useSolveStore((s) => s.addSolve);

  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? sessions[0];

  const [scramble, setScramble] = useState(() => generateScramble(activeSession.puzzle));
  const scrambleRef = useRef(scramble);
  scrambleRef.current = scramble;

  const [newSessionOpen, setNewSessionOpen] = useState(false);
  const [newSessionPuzzle, setNewSessionPuzzle] = useState<PuzzleKey>('3x3');

  React.useEffect(() => {
    setScramble(generateScramble(activeSession.puzzle));
  }, [activeSession.puzzle]);

  const handleStop = useCallback(
    (result: StopResult) => {
      addSolve({
        sessionId: activeSession.id,
        puzzle: activeSession.puzzle,
        scramble: scrambleRef.current,
        time: result.elapsedMs,
        penalty: result.penalty,
      });
      setScramble(generateScramble(activeSession.puzzle));
    },
    [activeSession.id, activeSession.puzzle, addSolve]
  );

  const engine = useTimerEngine({
    inspectionEnabled: activeSession.settings.inspectionEnabled,
    inspectionSeconds: activeSession.settings.inspectionSeconds,
    holdDelayMs: activeSession.settings.holdDelayMs,
    onStop: handleStop,
  });

  const sessionSolves = useMemo(
    () => solves.filter((s) => s.sessionId === activeSession.id),
    [solves, activeSession.id]
  );

  const vibrationEnabled = activeSession.settings.vibrationEnabled;
  const { phase } = engine;
  useEffect(() => {
    if (!vibrationEnabled) {
      return;
    }
    switch (phase) {
      case 'ready':
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
      case 'running':
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case 'stopped':
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
    }
  }, [phase, vibrationEnabled]);

  const stats = useMemo(() => {
    const best = bestSingle(sessionSolves);
    const ao5 = calculateAverage(sessionSolves, 5);
    const ao12 = calculateAverage(sessionSolves, 12);
    return { best, ao5, ao12 };
  }, [sessionSolves]);

  const { isPb } = useMemo(() => {
    const last = sessionSolves[sessionSolves.length - 1];
    if (!last) {
      return { isPb: false };
    }
    const lastAdjusted = adjustedTime(last);
    if (lastAdjusted === null) {
      return { isPb: false };
    }
    const beforeBest = bestSingle(sessionSolves.slice(0, -1));
    return {
      isPb:
        beforeBest.status !== 'value' ||
        (beforeBest.value !== undefined && lastAdjusted < beforeBest.value),
    };
  }, [sessionSolves]);

  const displayValue =
    engine.phase === 'inspecting'
      ? String(Math.max(0, Math.ceil(engine.inspectionRemaining)))
      : formatTime(engine.inspectionPenalty === 'dnf' ? null : Math.round(engine.displayMs));

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
      <View className="flex-1 gap-4 bg-background px-5 pb-5 pt-4">
        <View className="items-center">
          <Image source={require('@/assets/logo.png')} className="size-20" resizeMode="contain" />
        </View>
        <DropdownMenu className="w-full">
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="lg"
              className="w-full shrink justify-between px-3 text-left">
              <View className="flex-row items-center gap-2">
                <Icon as={Layers} className="size-4 text-muted-foreground" />
                <Text className="text-base font-semibold">{activeSession.name}</Text>
              </View>
              <Icon as={ChevronDown} className="size-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="min-w-[300px]">
            <DropdownMenuLabel>Your Sessions</DropdownMenuLabel>
            <ScrollView className="max-h-72" nestedScrollEnabled>
              {sessions.map((session) => (
                <DropdownMenuItem
                  key={session.id}
                  onPress={() => setActiveSession(session.id)}
                  className={session.id === activeSession.id ? 'bg-accent' : ''}>
                  <Text>{session.name}</Text>
                </DropdownMenuItem>
              ))}
            </ScrollView>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onPress={() => {
                setNewSessionPuzzle('3x3');
                setNewSessionOpen(true);
              }}
              className="w-full">
              <Icon as={Plus} className="size-4 text-muted-foreground" />
              <Text>New session</Text>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Pressable onPress={() => setScramble(generateScramble(activeSession.puzzle))}>
          <Card className="gap-0 p-2 px-3">
            <View className="flex-row items-center justify-between gap-2">
              <Text className="flex-1 font-mono text-sm leading-6 text-muted-foreground">
                {scramble}
              </Text>
              <Icon as={RefreshCw} className="size-4 shrink-0 text-muted-foreground" />
            </View>
          </Card>
        </Pressable>

        <View className="flex-1 items-center justify-center">
          <TimerSurface
            engine={engine}
            displayValue={displayValue}
            holdDelayMs={activeSession.settings.holdDelayMs}
          />
        </View>

        <Card className="gap-0 py-3">
          <View className="flex-row items-center justify-evenly">
            {STATS.map((stat, index) => (
              <React.Fragment key={stat.key}>
                {index > 0 && <Separator orientation="vertical" className="h-8" />}
                <View className="flex-1 items-center gap-1">
                  <View className="flex-row items-center gap-1">
                    <Icon as={stat.icon} className="size-3.5 text-muted-foreground" />
                    <Text className="text-xs text-muted-foreground">{stat.label}</Text>
                  </View>
                  <PbPulse
                    pulseKey={stat.key === 'best' ? `${sessionSolves.length}` : undefined}
                    animated={stat.key === 'best' && isPb}>
                    <Text className="font-mono text-base tabular-nums">
                      {formatStat(stats[stat.key])}
                    </Text>
                  </PbPulse>
                </View>
              </React.Fragment>
            ))}
          </View>
        </Card>
      </View>

      <Dialog open={newSessionOpen} onOpenChange={setNewSessionOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>New session</DialogTitle>
          </DialogHeader>
          <View className="flex-row flex-wrap gap-2">
            {PUZZLES.map((puzzle) => {
              const active = newSessionPuzzle === puzzle;
              return (
                <Pressable
                  key={puzzle}
                  className={cn(
                    'flex-1 basis-1/3 items-center rounded-lg border py-4',
                    active ? 'border-foreground bg-accent' : 'border-border'
                  )}
                  onPress={() => setNewSessionPuzzle(puzzle)}>
                  <Text className={cn('text-sm', active && 'font-semibold')}>{puzzle}</Text>
                </Pressable>
              );
            })}
          </View>
          <DialogFooter>
            <Button
              onPress={() => {
                createSession(undefined, newSessionPuzzle);
                setNewSessionOpen(false);
              }}>
              <Text>Create</Text>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SafeAreaView>
  );
}

function formatStat(result: AverageResult): string {
  if (result.status === 'value') {
    return formatTime(result.value);
  }
  return result.status === 'dnf' ? 'DNF' : '–';
}

function PbPulse({
  animated,
  children,
  pulseKey,
}: {
  animated: boolean;
  children: React.ReactNode;
  pulseKey?: string;
}) {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (!animated || pulseKey === undefined) {
      return;
    }
    scale.value = withTiming(1.12, { duration: 80 });
    scale.value = withDelay(80, withSpring(1, { damping: 12, stiffness: 260 }));
  }, [animated, pulseKey, scale]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

function TimerSurface({
  displayValue,
  engine,
  holdDelayMs,
}: {
  displayValue: string;
  engine: ReturnType<typeof useTimerEngine>;
  holdDelayMs: number;
}) {
  const { phase, inspectionPenalty, onPressIn, onPressOut } = engine;
  const { colorScheme } = useColorScheme();
  const palette = TIMER_PALETTE[colorScheme ?? 'light'];

  const progress = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    switch (phase) {
      case 'holding':
        progress.value = withTiming(1, {
          duration: Math.max(50, holdDelayMs),
          easing: Easing.inOut(Easing.quad),
        });
        break;
      case 'ready':
      case 'running':
        progress.value = 2;
        break;
      case 'inspecting':
        progress.value = 1;
        break;
      default:
        progress.value = withTiming(0, { duration: 150 });
    }
  }, [phase, holdDelayMs, progress]);

  useEffect(() => {
    if (phase === 'stopped') {
      scale.value = withSpring(1.05, { damping: 14, stiffness: 240 });
      scale.value = withDelay(150, withSpring(1, { damping: 20, stiffness: 240 }));
    }
  }, [phase, scale]);

  const colorTextStyle = useAnimatedStyle(() => ({
    color: interpolateColor(progress.value, [0, 1, 2], [palette.idle, palette.hold, palette.go]),
  }));
  const scaleStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Pressable
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      className="w-full flex-1 items-center justify-center">
      <View className="items-center gap-4">
        <Animated.Text
          style={[colorTextStyle, scaleStyle]}
          className="font-mono text-7xl tabular-nums">
          {displayValue}
        </Animated.Text>
        {phase === 'inspecting' && inspectionPenalty !== 'none' && (
          <Animated.View entering={FadeIn.duration(120)}>
            <Badge variant="destructive">
              <Text>{inspectionPenalty === 'plus2' ? '+2' : 'DNF'}</Text>
            </Badge>
          </Animated.View>
        )}
        <View className="flex-row items-center gap-2">
          <Icon as={inspectionIcon(phase)} className="size-4 text-muted-foreground" />
          <Text variant="muted" className="text-sm">
            {inspectionHint(phase)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

function inspectionIcon(phase: TimerPhase) {
  switch (phase) {
    case 'holding':
      return HandMetal;
    case 'ready':
      return Play;
    case 'inspecting':
      return Timer;
    case 'running':
      return Square;
    case 'stopped':
      return RotateCcw;
    default:
      return Hand;
  }
}

function inspectionHint(phase: TimerPhase): string {
  switch (phase) {
    case 'idle':
      return 'Hold to start';
    case 'holding':
      return 'Keep holding';
    case 'ready':
      return 'Release to start';
    case 'inspecting':
      return 'Tap to start';
    case 'running':
      return 'Tap to stop';
    case 'stopped':
      return 'Hold for next';
  }
}
