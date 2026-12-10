import { useEffect, useRef, useState } from 'react';
import { useGameStore } from './store/useGameStore';
import { TourMapScreen } from './ui/TourMapScreen';
import { ChampionshipScreen } from './ui/ChampionshipScreen';
import { ChallengesScreen } from './ui/ChallengesScreen';
import { ClubsScreen } from './ui/ClubsScreen';
import { EventsScreen } from './ui/EventsScreen';
import { GameScreen } from './ui/GameScreen';
import { InventoryScreen } from './ui/InventoryScreen';
import { LuckySpinScreen } from './ui/LuckySpinScreen';
import { MainMenu } from './ui/MainMenu';
import { MatchLoadingScreen } from './ui/MatchLoadingScreen';
import { ModeSelectScreen } from './ui/ModeSelectScreen';
import { ResultsScreen } from './ui/ResultsScreen';
import { SettingsScreen } from './ui/SettingsScreen';
import { ShopScreen } from './ui/ShopScreen';
import { SimulatorScreen } from './ui/SimulatorScreen';
import { SplashScreen } from './ui/SplashScreen';
import { StatsScreen } from './ui/StatsScreen';
import { TournamentTrophyScreen } from './ui/TournamentTrophyScreen';
import { TournamentsScreen } from './ui/TournamentsScreen';
import { WalletHistoryScreen } from './ui/WalletHistoryScreen';
import { ExitConfirmModal, RotateOverlay } from './ui/components';
import {
  exitNativeApp,
  handleFirstUserInteraction,
  initPlatformOnStart,
  registerAndroidBackHandler,
} from './utils/platform';

function checkPortrait(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth;
}

export default function App() {
  const screen = useGameStore((s) => s.screen);
  const exitConfirmOpen = useGameStore((s) => s.exitConfirmOpen);
  const setExitConfirmOpen = useGameStore((s) => s.setExitConfirmOpen);
  const [isPortrait, setIsPortrait] = useState<boolean>(checkPortrait);
  const autoPausedByPortraitRef = useRef(false);

  useEffect(() => {
    void initPlatformOnStart();

    const onFirstTap = () => {
      void handleFirstUserInteraction();
    };
    window.addEventListener('pointerdown', onFirstTap, { once: true, passive: true });

    const unregisterBack = registerAndroidBackHandler(() => {
      useGameStore.getState().goBack();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const currentScreen = useGameStore.getState().screen;
        if (currentScreen !== 'splash' && currentScreen !== 'loading') {
          useGameStore.getState().goBack();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('pointerdown', onFirstTap);
      unregisterBack();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    const syncOrientation = () => {
      const portrait = checkPortrait();
      setIsPortrait(portrait);
      const store = useGameStore.getState();
      if (portrait) {
        if (store.screen === 'game' && !store.paused) {
          autoPausedByPortraitRef.current = true;
          store.setPaused(true);
        }
      } else if (autoPausedByPortraitRef.current) {
        autoPausedByPortraitRef.current = false;
        if (store.screen === 'game' && !document.hidden) {
          store.setPaused(false);
        }
      }
    };

    const pauseOnBackground = () => {
      const store = useGameStore.getState();
      if (store.screen === 'game' && !store.paused) {
        autoPausedByPortraitRef.current = false;
        store.setPaused(true);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        pauseOnBackground();
      }
    };

    syncOrientation();
    window.addEventListener('resize', syncOrientation);
    window.addEventListener('orientationchange', syncOrientation);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', pauseOnBackground);
    return () => {
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', syncOrientation);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', pauseOnBackground);
    };
  }, []);

  const renderScreen = () => {
    switch (screen) {
      case 'splash':
        return <SplashScreen />;
      case 'menu':
        return <MainMenu />;
      case 'mode_select':
        return <ModeSelectScreen />;
      case 'tours':
        return <TourMapScreen />;
      case 'championships':
        return <ChampionshipScreen />;
      case 'tournaments':
        return <TournamentsScreen />;
      case 'tournament_trophy':
        return <TournamentTrophyScreen />;
      case 'challenges':
        return <ChallengesScreen />;
      case 'events':
        return <EventsScreen />;
      case 'clubs':
        return <ClubsScreen />;
      case 'lucky_spin':
        return <LuckySpinScreen />;
      case 'inventory':
        return <InventoryScreen />;
      case 'loading':
        return <MatchLoadingScreen />;
      case 'game':
        return <GameScreen />;
      case 'shop':
        return <ShopScreen />;
      case 'stats':
        return <StatsScreen />;
      case 'settings':
        return <SettingsScreen />;
      case 'results':
        return <ResultsScreen />;
      case 'wallet':
        return <WalletHistoryScreen />;
      case 'simulator':
        return <SimulatorScreen />;
      default:
        return <MainMenu />;
    }
  };

  return (
    <>
      {renderScreen()}

      <ExitConfirmModal
        open={exitConfirmOpen}
        onCancel={() => setExitConfirmOpen(false)}
        onConfirmExit={() => {
          setExitConfirmOpen(false);
          void exitNativeApp();
        }}
      />

      {isPortrait && <RotateOverlay />}
    </>
  );
}
