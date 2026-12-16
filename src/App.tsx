import { useEffect } from 'react';
import { useGameStore } from './store/useGameStore';
import { useProgressionStore } from './store/useProgressionStore';
import { TourMapScreen } from './ui/TourMapScreen';
import { ChampionshipScreen } from './ui/ChampionshipScreen';
import { ChallengesScreen } from './ui/ChallengesScreen';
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
import {
  ExitConfirmModal,
  RotateOverlay,
} from './ui/components';
import { useViewport } from './ui/hooks/useViewport';
import {
  exitNativeApp,
  handleFirstUserInteraction,
  initPlatformOnStart,
  registerAndroidBackHandler,
  registerAppStateListener,
} from './utils/platform';

export default function App() {
  const screen = useGameStore((s) => s.screen);
  const exitConfirmOpen = useGameStore((s) => s.exitConfirmOpen);
  const setExitConfirmOpen = useGameStore((s) => s.setExitConfirmOpen);
  const setOrientationBlocked = useGameStore((s) => s.setOrientationBlocked);
  const { isPortrait } = useViewport();

  // Pause game & timers immediately when held upright (portrait)
  useEffect(() => {
    setOrientationBlocked(isPortrait);
  }, [isPortrait, setOrientationBlocked]);

  useEffect(() => {
    void initPlatformOnStart();

    const onFirstTap = () => {
      void handleFirstUserInteraction();
    };
    window.addEventListener('pointerdown', onFirstTap, { once: true, passive: true });

    const unregisterBack = registerAndroidBackHandler(() => {
      if (useGameStore.getState().orientationBlocked) return;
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

    // Prevent browser context menu, pinch zoom, and accidental text selection on touch devices
    const preventContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };
    const preventGesture = (e: Event) => {
      e.preventDefault();
    };
    const preventMultiTouchZoom = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };
    const preventSelect = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
    };

    window.addEventListener('contextmenu', preventContextMenu);
    window.addEventListener('gesturestart', preventGesture, { passive: false } as AddEventListenerOptions);
    window.addEventListener('gesturechange', preventGesture, { passive: false } as AddEventListenerOptions);
    window.addEventListener('touchmove', preventMultiTouchZoom, { passive: false });
    document.addEventListener('selectstart', preventSelect);

    return () => {
      window.removeEventListener('pointerdown', onFirstTap);
      unregisterBack();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('contextmenu', preventContextMenu);
      window.removeEventListener('gesturestart', preventGesture);
      window.removeEventListener('gesturechange', preventGesture);
      window.removeEventListener('touchmove', preventMultiTouchZoom);
      document.removeEventListener('selectstart', preventSelect);
    };
  }, []);

  useEffect(() => {
    const pauseGameNow = (respectBlurSetting = false) => {
      const store = useGameStore.getState();
      if (store.screen !== 'game' || store.paused) return;
      if (respectBlurSetting && !useProgressionStore.getState().autoPauseOnBlur) return;
      store.setPaused(true);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        pauseGameNow(false);
      }
    };

    const onPageHide = () => {
      pauseGameNow(false);
    };

    const onBlur = () => {
      pauseGameNow(true);
    };

    const unregisterAppState = registerAppStateListener((isActive) => {
      if (!isActive) {
        pauseGameNow(false);
      }
    });

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('blur', onBlur);
    return () => {
      unregisterAppState();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('blur', onBlur);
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
        open={exitConfirmOpen && !isPortrait}
        onCancel={() => setExitConfirmOpen(false)}
        onConfirmExit={() => {
          setExitConfirmOpen(false);
          void exitNativeApp();
        }}
      />

      {isPortrait && <RotateOverlay isGameActive={screen === 'game'} />}
    </>
  );
}
