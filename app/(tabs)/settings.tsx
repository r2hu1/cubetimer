import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { PUZZLES, type PuzzleKey } from '@/lib/stats/average';
import { cn } from '@/lib/utils';
import { useSessionStore } from '@/store/useSessionStore';
import { AlarmClock, Monitor, Moon, Sun, Hourglass, Palette, Timer, Vibrate } from 'lucide-react-native';
import * as React from 'react';
import { Pressable, View } from 'react-native';

const THEME_OPTIONS = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
] as const;

export default function SettingsScreen() {
  const activeSessionId = useSessionStore((s) => s.activeSessionId);
  const sessions = useSessionStore((s) => s.sessions);
  const renameSession = useSessionStore((s) => s.renameSession);
  const setSessionPuzzle = useSessionStore((s) => s.setSessionPuzzle);
  const updateSessionSettings = useSessionStore((s) => s.updateSessionSettings);
  const theme = useSessionStore((s) => s.theme);
  const setTheme = useSessionStore((s) => s.setTheme);

  const session = sessions.find((s) => s.id === activeSessionId) ?? sessions[0];

  const settings = session.settings;

  function updateInspection(value: boolean) {
    updateSessionSettings(session.id, { inspectionEnabled: value });
  }

  function updateInspectionSeconds(text: string) {
    const num = parseInt(text, 10);
    if (!Number.isNaN(num) && num >= 0) {
      updateSessionSettings(session.id, { inspectionSeconds: num });
    }
  }

  function updateHoldDelay(text: string) {
    const num = parseInt(text, 10);
    if (!Number.isNaN(num) && num >= 0) {
      updateSessionSettings(session.id, { holdDelayMs: num });
    }
  }

  return (
    <View className="flex-1 gap-6 bg-background px-5 py-4">
      <View className="gap-3">
        <View className="flex-row items-center gap-2">
          <Icon as={AlarmClock} className="size-4 text-muted-foreground" />
          <Text className="text-sm font-semibold uppercase text-muted-foreground">Timer</Text>
        </View>
        <View className="gap-4">
          <SettingRow label="Inspection enabled" icon={Timer}>
            <Switch checked={settings.inspectionEnabled} onCheckedChange={updateInspection} />
          </SettingRow>
          <View className="gap-2">
            <View className="flex-row items-center gap-2">
              <Icon as={Hourglass} className="size-4 text-muted-foreground" />
              <Text className="text-sm text-muted-foreground">Inspection seconds</Text>
            </View>
            <Input
              keyboardType="number-pad"
              value={String(settings.inspectionSeconds)}
              onChangeText={updateInspectionSeconds}
            />
          </View>
          <View className="gap-2">
            <View className="flex-row items-center gap-2">
              <Icon as={Hourglass} className="size-4 text-muted-foreground" />
              <Text className="text-sm text-muted-foreground">Hold delay (ms)</Text>
            </View>
            <Input
              keyboardType="number-pad"
              value={String(settings.holdDelayMs)}
              onChangeText={updateHoldDelay}
            />
          </View>
          <SettingRow label="Vibration" icon={Vibrate}>
            <Switch
              checked={settings.vibrationEnabled}
              onCheckedChange={(value) =>
                updateSessionSettings(session.id, { vibrationEnabled: value })
              }
            />
          </SettingRow>
        </View>
      </View>

      <View className="gap-3">
        <View className="flex-row items-center gap-2">
          <Icon as={Palette} className="size-4 text-muted-foreground" />
          <Text className="text-sm font-semibold uppercase text-muted-foreground">Appearance</Text>
        </View>
        <View className="flex-row gap-3">
          {THEME_OPTIONS.map((option) => {
            const active = theme === option.value;
            return (
              <Pressable
                key={option.value}
                className="flex-1"
                onPress={() => setTheme(option.value)}>
                <View
                  className={cn(
                    'items-center gap-2 rounded-lg border py-4',
                    active ? 'border-foreground bg-accent' : 'border-border'
                  )}>
                  <Icon
                    as={option.icon}
                    className={cn('size-5', active ? 'text-foreground' : 'text-muted-foreground')}
                  />
                  <Text className={cn('text-sm', active && 'font-semibold')}>{option.label}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

function SettingRow({
  children,
  icon,
  label,
}: {
  children: React.ReactNode;
  icon?: React.ComponentProps<typeof Icon>['as'];
  label: string;
}) {
  return (
    <View className="flex-row items-center justify-between gap-4">
      <View className="flex-row items-center gap-2">
        {icon && <Icon as={icon} className="size-4 text-muted-foreground" />}
        <Text className="text-sm">{label}</Text>
      </View>
      {children}
    </View>
  );
}
