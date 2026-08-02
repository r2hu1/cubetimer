import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Text } from '@/components/ui/text';
import { Textarea } from '@/components/ui/textarea';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';
import {
  formatTime,
  formatTimestamp,
  PLUS_TWO_MS,
  type Penalty,
  type Solve,
} from '@/lib/stats/average';
import { useSessionStore } from '@/store/useSessionStore';
import { useSolveStore } from '@/store/useSolveStore';
import { useLocalSearchParams } from 'expo-router';
import { Inbox, Trash2, X, Zap } from 'lucide-react-native';
import * as React from 'react';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Button } from '@/components/ui/button';

const PENALTY_OPTIONS: { value: Penalty; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'plus2', label: '+2' },
  { value: 'dnf', label: 'DNF' },
];

export default function HistoryScreen() {
  const sessions = useSessionStore((s) => s.sessions);
  const activeSessionId = useSessionStore((s) => s.activeSessionId);
  const deleteSession = useSessionStore((s) => s.deleteSession);
  const solves = useSolveStore((s) => s.solves);
  const setPenalty = useSolveStore((s) => s.setPenalty);
  const setNotes = useSolveStore((s) => s.setNotes);
  const deleteSolve = useSolveStore((s) => s.deleteSolve);
  const deleteSolvesForSession = useSolveStore((s) => s.deleteSolvesForSession);

  const { id: paramSessionId } = useLocalSearchParams<{ id?: string }>();
  const [filter, setFilter] = useState<{ value: string; label: string } | undefined>(() => {
    const initial = paramSessionId ?? activeSessionId;
    const session = sessions.find((s) => s.id === initial);
    return session ? { value: session.id, label: session.name } : undefined;
  });
  const filterId = filter?.value ?? activeSessionId;
  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? sessions[0];
  const displayFilter =
    filter ?? (activeSession ? { value: activeSession.id, label: activeSession.name } : undefined);

  const filteredSolves = solves
    .filter((s) => s.sessionId === filterId)
    .slice()
    .reverse();

  const [editing, setEditing] = useState<Solve | null>(null);
  const [deleting, setDeleting] = useState<Solve | null>(null);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState('');

  function openEditor(solve: Solve) {
    setEditing(solve);
    setNotesDraft(solve.notes ?? '');
  }

  return (
    <>
      <View className="flex-1 gap-4 bg-background px-3">
        <View className="flex-row gap-2">
          <View className="flex-1">
            <Select
              value={displayFilter}
              onValueChange={(option) =>
                option && setFilter({ value: option.value, label: option.label })
              }>
              <SelectTrigger>
                <SelectValue
                  placeholder="Session"
                  className={filter ? '' : 'text-muted-foreground'}
                />
              </SelectTrigger>
              <SelectContent className="min-w-[300px]">
                <ScrollView className="max-h-72" nestedScrollEnabled>
                  {sessions.map((session) => (
                    <SelectItem key={session.id} label={session.name} value={session.id} />
                  ))}
                </ScrollView>
              </SelectContent>
            </Select>
          </View>
          <Button variant="outline" size="icon" onPress={() => setDeletingSessionId(filterId)}>
            <Icon as={Trash2} className="size-4" />
          </Button>
        </View>

        {filteredSolves.length === 0 ? (
          <View className="flex-1 items-center justify-center gap-2">
            <Icon as={Inbox} className="size-10 text-muted-foreground" />
            <Text variant="muted" className="text-center">
              No solves yet for this session.
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredSolves}
            keyExtractor={(item) => item.id}
            contentContainerClassName="gap-3 pb-8"
            renderItem={({ item }) => (
              <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(100)}>
                <ContextMenu>
                  <ContextMenuTrigger asChild>
                    <Pressable onPress={() => openEditor(item)}>
                      <SolveRow solve={item} />
                    </Pressable>
                  </ContextMenuTrigger>
                  <ContextMenuContent>
                    <ContextMenuItem
                      onPress={() =>
                        setPenalty(item.id, item.penalty === 'plus2' ? 'none' : 'plus2')
                      }>
                      <Icon as={Zap} className="size-4 text-muted-foreground" />
                      <Text>+2</Text>
                    </ContextMenuItem>
                    <ContextMenuItem
                      onPress={() => setPenalty(item.id, item.penalty === 'dnf' ? 'none' : 'dnf')}>
                      <Icon as={X} className="size-4 text-muted-foreground" />
                      <Text>DNF</Text>
                    </ContextMenuItem>
                    <ContextMenuItem variant="destructive" onPress={() => setDeleting(item)}>
                      <Icon as={Trash2} className="size-4 text-destructive" />
                      <Text>Delete</Text>
                    </ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
              </Animated.View>
            )}
          />
        )}
      </View>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Solve details</DialogTitle>
            <DialogDescription className="font-mono text-xs">{editing?.scramble}</DialogDescription>
          </DialogHeader>

          <Text className="text-sm font-medium">Penalty</Text>
          {editing && (
            <View className="flex-row overflow-hidden rounded-md border border-border">
              {PENALTY_OPTIONS.map((option, index) => {
                const active = editing.penalty === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      setPenalty(editing.id, option.value);
                      setEditing(null);
                    }}
                    className={cn(
                      'flex-1 items-center justify-center border-l border-border py-2',
                      index === 0 && 'border-l-0',
                      active && 'bg-accent'
                    )}>
                    <Text className={cn('text-sm font-medium', active && 'text-accent-foreground')}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <Text className="text-sm font-medium">Notes</Text>
          <Textarea
            value={notesDraft}
            onChangeText={setNotesDraft}
            editable={editing !== null}
            onEndEditing={() => editing && setNotes(editing.id, notesDraft.trim())}
            placeholder="Optional notes…"
            className="min-h-28 min-w-full"
          />

          <DialogFooter>
            <Button
              onPress={() => {
                if (editing) {
                  setNotes(editing.id, notesDraft.trim());
                }
                setEditing(null);
              }}>
              <Text>Done</Text>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deletingSessionId !== null}
        onOpenChange={(open) => !open && setDeletingSessionId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete session?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the session and all of its solves.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              <Text>Cancel</Text>
            </AlertDialogCancel>
            <AlertDialogAction
              onPress={() => {
                if (deletingSessionId) {
                  deleteSession(deletingSessionId);
                  deleteSolvesForSession(deletingSessionId);
                }
                setDeletingSessionId(null);
                setFilter(undefined);
              }}>
              <Text>Delete</Text>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete solve?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove this solve from your history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              <Text>Cancel</Text>
            </AlertDialogCancel>
            <AlertDialogAction
              onPress={() => {
                if (deleting) {
                  deleteSolve(deleting.id);
                }
                setDeleting(null);
              }}>
              <Text>Delete</Text>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function SolveRow({ solve }: { solve: Solve }) {
  const effective =
    solve.penalty === 'dnf' ? null : solve.time + (solve.penalty === 'plus2' ? PLUS_TWO_MS : 0);
  return (
    <Card className="gap-0 p-3 px-4">
      <View className="gap-1">
        <View className="flex-row items-center justify-between gap-3">
          <Text className="font-mono text-lg tabular-nums">{formatTime(effective)}</Text>
          <Text variant="muted" className="text-xs">
            {formatTimestamp(solve.startedAt)}
          </Text>
        </View>
        <Text variant="muted" className="font-mono text-xs" numberOfLines={1}>
          {solve.scramble}
        </Text>
        {solve.notes ? (
          <Text variant="muted" className="text-sm" numberOfLines={2}>
            {solve.notes}
          </Text>
        ) : null}
        {solve.penalty !== 'none' && (
          <Badge
            variant={solve.penalty === 'dnf' ? 'destructive' : 'secondary'}
            className="self-start">
            <Text>{solve.penalty === 'dnf' ? 'DNF' : '+2'}</Text>
          </Badge>
        )}
      </View>
    </Card>
  );
}
