# Royal Oak 8-Ball Pool

A mobile-first 2D top-down 8-ball billiards game built with React, TypeScript, Vite, Tailwind CSS, Zustand, and a custom 120Hz Canvas 2D physics engine.

## Features

- **120Hz Fixed-Timestep Physics**: 3-substep collision resolution, `0.95` ball-to-ball restitution, `0.80` cushion restitution, rolling & sliding cloth friction, cue-ball top/back/left/right spin physics, and 6 pockets with angled jaw knuckles that allow realistic jaw rattles.
- **Standard 8-Ball Rules**: Break shot, open table, solids/stripes assignment, fouls (scratch, no hit, wrong ball first, no rail after contact), ball-in-hand (kitchen on break scratch, open table otherwise), and 8-ball win/loss conditions.
- **Tactile Controls**: Drag on table to aim, precision fine-aim wheel & arrow buttons, 2D cue-ball spin contact selector, and right-edge vertical pull-back power slider (plus desktop `ArrowLeft`/`ArrowRight` and `Space` controls).
- **4 Game Modes**:
  - **vs Bot**: Easy, Medium, Hard, and Pro AI opponents with shot probability scoring, scratch avoidance, bank shots, and difficulty-scaled accuracy.
  - **Local 2-Player**: Pass-and-play on a single device.
  - **Free Practice**: Open table with instant cue-ball repositioning and re-racking.
  - **Career Tour**: 3 Worlds (30 stages total) featuring 8-ball matches, shot-limit clears, and bank trick-shot challenges.
- **Progression & Shop**: Coins from matches, career stages, daily login streak bonuses, and achievements. Shop for Cue Sticks (affecting Aim Guide length, Power, and Spin), Table Cloths, and Ball Sets.
- **Synthesized Web Audio & Haptics**: Procedural cue strikes, velocity-scaled ball clacks, cushion thuds, and pocket drops with Capacitor-ready haptic feedback.

## Project Structure

```
src/
  audio/        # Web Audio API procedural sound effects
  data/         # Career worlds/stages, shop skins, achievements
  engine/       # 120Hz physics, collisions, pockets, constants
  game/         # 8-ball rules, rack layouts, bot AI
  render/       # Canvas 2D felt texture, balls, cue stick, guidelines
  store/        # Zustand game session & localStorage progression stores
  ui/           # Splash, Main Menu, Mode Select, Career, Game, Shop, Settings, Results
  utils/        # Capacitor-ready haptics and orientation helpers
```

## Run & Build (Web)

```bash
npm install
npm run dev       # Starts Vite dev server on port 3000
npm run lint      # Runs TypeScript type-checking
npm run build     # Outputs production bundle to dist/
```

## Packaging as an Android APK with Capacitor

1. **Install Capacitor & Android platform**:
   ```bash
   npm install @capacitor/core @capacitor/haptics @capacitor/screen-orientation
   npm install -D @capacitor/cli @capacitor/android
   npx cap init "Royal Oak 8-Ball" "com.royaloak.pool" --web-dir dist
   npx cap add android
   ```

2. **Build web assets & sync to Android**:
   ```bash
   npm run build
   npx cap sync android
   ```

3. **Lock Landscape Orientation in Android**:
   Open `android/app/src/main/AndroidManifest.xml` and set `android:screenOrientation="sensorLandscape"` on the main `<activity>` tag.

4. **Build APK in Android Studio or CLI**:
   ```bash
   npx cap open android
   ```
   Or build a debug/release APK from the `android/` directory:
   ```bash
   cd android && ./gradlew assembleDebug
   ```
   The generated APK will be at `android/app/build/outputs/apk/debug/app-debug.apk`.
