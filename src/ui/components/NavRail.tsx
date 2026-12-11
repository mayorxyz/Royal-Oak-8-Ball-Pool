import React from 'react';
import { BarChart3, Home, Play, User } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { useGameStore } from '../../store/useGameStore';

export type NavTab = 'home' | 'play' | 'stats' | 'profile';

interface NavRailProps {
  activeTab: NavTab;
  onSelect?: (tab: NavTab) => void;
}

const ITEMS: {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'play', label: 'Play', icon: Play },
  { id: 'stats', label: 'Stats', icon: BarChart3 },
  { id: 'profile', label: 'More', icon: User },
];

export const NavRail: React.FC<NavRailProps> = ({ activeTab, onSelect }) => {
  const navigate = useGameStore((s) => s.navigate);
  const screen = useGameStore((s) => s.screen);

  if (screen !== 'menu') return null;

  const handleSelect = (tab: NavTab) => {
    if (onSelect) {
      onSelect(tab);
      return;
    }
    soundEngine.playUiTap();
    if (tab === 'home') navigate('menu');
    else if (tab === 'play') navigate('mode_select');
    else if (tab === 'stats') navigate('stats');
    else navigate('settings');
  };

  return (
    <aside
      aria-label="Primary navigation"
      className="z-20 portrait:w-full portrait:h-auto landscape:w-[clamp(52px,7.5dvw,66px)] landscape:h-full shrink-0 flex portrait:flex-row landscape:flex-col justify-center"
    >
      <nav className="w-full max-h-full bg-[#111111] portrait:rounded-[18px] landscape:rounded-[24px] portrait:px-2 portrait:py-1 landscape:p-1.5 grid portrait:grid-cols-4 landscape:flex landscape:flex-col items-center justify-between portrait:gap-1.5 landscape:gap-2 shadow-soft">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`press-feedback w-full min-h-[44px] portrait:h-[46px] landscape:h-[clamp(44px,12dvh,56px)] portrait:rounded-[13px] landscape:rounded-[18px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                active
                  ? 'bg-white/14 text-white'
                  : 'text-[#8A8A8E] hover:text-white/85'
              }`}
            >
              <Icon className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.85} />
              <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
};
