# CubeTimer

A local-first speedcubing timer for iOS, Android, and Web, built with Expo, Expo Router, and React Native Reusables.

Hold to start, release to time your solve, tap to stop. Track your best, Ao5, and Ao12 with WCA-trimmed averages across named sessions — all data stays on your device.

## Features

- **Timer**: hold-to-start with configurable hold delay, optional 15s inspection with +2/DNF penalties
- **Sessions**: create sessions per puzzle (2x2–7x7, 3x3 OH), switch, rename, and delete
- **History**: browse solves, edit penalty/notes, long-press for quick actions, filter by session
- **Stats**: best single, Ao5, and Ao12 following WCA trimming rules, with personal-best pulse
- **Theming**: light, dark, or system, applied across native nav and custom UI
- **Haptics**: optional impact feedback on timer transitions
- **Local-only**: persistence via AsyncStorage, zero network/auth code

## Screenshots

<p align="center">
  <img src="assets/screenshots/01.jpeg" alt="Screenshot 1" width="200">
  <img src="assets/screenshots/02.jpeg" alt="Screenshot 2" width="200">
  <img src="assets/screenshots/03.jpeg" alt="Screenshot 3" width="200">
</p>
<p align="center">
  <img src="assets/screenshots/04.jpeg" alt="Screenshot 4" width="200">
  <img src="assets/screenshots/05.jpeg" alt="Screenshot 5" width="200">
</p>

## Stack

- [Expo](https://expo.dev) + [Expo Router](https://expo.dev/router) (file-based tabs)
- [TypeScript](https://www.typescriptlang.org/) with strict mode
- [NativeWind](https://www.nativewind.dev/) v4 + Tailwind CSS
- [React Native Reusables](https://reactnativereusables.com) UI components
- [Zustand](https://github.com/pmndrs/zustand) for state, persisted with `@react-native-async-storage/async-storage`
- [react-native-reanimated](https://docs.swmansion.com/react-native-reanimated/) for UI-thread animations
- [expo-haptics](https://docs.expo.dev/versions/latest/sdk/haptics/) for feedback
- New Architecture enabled

## Getting Started

```bash
bun install
bun run dev
```

This starts the Expo dev server:

- **iOS**: press `i` (simulator, Mac only)
- **Android**: press `a` (emulator)
- **Web**: press `w` (browser)

Or scan the QR code with [Expo Go](https://expo.dev/go). The app runs in Expo Go — no dev build required.

> Note: this project uses [Bun](https://bun.sh) as the package manager. If you use `npm`/`yarn`/`pnpm`, reinstall with your preferred tool and commit the updated lockfile.

## Project Structure

```
app/
  (tabs)/
    _layout.tsx     # Tab bar (Timer / History / Settings)
    index.tsx       # Home: session picker, scramble, timer, stats
    history.tsx     # Solve list, detail dialog, delete flows
    settings.tsx    # Timer, appearance settings
  _layout.tsx       # Root: theme sync, safe area, navigation
lib/
  id.ts             # Zero-dependency ID generator
  scrambler/        # 3x3 random-move scramble generator
  stats/average.ts  # Solve types, WCA averages, time formatting
  timer/            # useTimerEngine hook (idle/hold/ready/inspect/run/stop)
store/
  storage.ts        # AsyncStorage adapter for Zustand
  useSessionStore.ts# Sessions + appearance, persisted
  useSolveStore.ts  # Solves, persisted
components/ui/      # React Native Reusables components (copy-in)
```

## Scripts

| Script   | Description                        |
| -------- | ---------------------------------- |
| `dev`    | Start Expo dev server (`-c` clears cache) |
| `android`| Start and open Android             |
| `ios`    | Start and open iOS simulator       |
| `web`    | Start and open web                 |
| `clean`  | Remove `.expo` and `node_modules`  |

## Build & Deploy

The easiest way to ship is with [EAS](https://expo.dev/eas):

```bash
npx eas-cli login
npx eas-cli build --platform ios   # or android / all
npx eas-cli submit --platform ios  # once built
```

See the [EAS Build docs](https://docs.expo.dev/build/introduction/) for details.
