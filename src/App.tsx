import { useEffect } from 'react';
import { useGameStore } from './store/useGameStore';
import { audioManager } from './utils/audio';
import { MainMenuScreen } from './ui/MainMenuScreen';
import { BuildScreen } from './ui/BuildScreen';
import { MinigameSelectScreen } from './ui/MinigameSelectScreen';
import { MinigameScreen } from './ui/MinigameScreen';
import { UiPreviewScreen } from './ui/UiPreviewScreen';

export function App() {
  const screen = useGameStore((s) => s.screen);

  useEffect(() => {
    audioManager.startBgm();
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const btn = target.closest('button, [role="button"]');
      if (!btn || (btn as HTMLButtonElement).disabled) return;
      audioManager.playSfx('tick');
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => window.removeEventListener('pointerdown', onPointerDown, true);
  }, []);

  if (
    import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    window.location.pathname === '/ui-preview'
  ) {
    return <UiPreviewScreen />;
  }

  const renderScreen = () => {
    switch (screen.name) {
      case 'main-menu':
        return <MainMenuScreen />;
      case 'build':
        return <BuildScreen />;
      case 'minigame-select':
        return <MinigameSelectScreen />;
      case 'minigame':
        return (
          <>
            <BuildScreen />
            <div style={{ position: 'fixed', inset: 0, zIndex: 20 }}>
              <MinigameScreen minigameId={screen.minigameId} />
            </div>
          </>
        );
    }
  };

  const screenKey =
    screen.name === 'build' || screen.name === 'minigame' ? 'build-group' : screen.name;

  return (
    <div
      key={screenKey}
      className="sb-screen-enter"
      style={{ width: '100%', height: '100%' }}
    >
      {renderScreen()}
    </div>
  );
}

export default App;
