import { useGameStore } from './store/useGameStore';
import { MainMenuScreen } from './ui/MainMenuScreen';
import { BuildScreen } from './ui/BuildScreen';
import { MinigameSelectScreen } from './ui/MinigameSelectScreen';
import { MinigameScreen } from './ui/MinigameScreen';
import { UiPreviewScreen } from './ui/UiPreviewScreen';

export function App() {
  const screen = useGameStore((s) => s.screen);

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
        return <MinigameScreen minigameId={screen.minigameId} />;
    }
  };

  return (
    <div
      key={screen.name}
      className="sb-screen-enter"
      style={{ width: '100%', height: '100%' }}
    >
      {renderScreen()}
    </div>
  );
}

export default App;
