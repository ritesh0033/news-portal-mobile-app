import { create } from 'zustand';

export type NewsSubTab = 'all' | 'latest' | 'international' | 'trending';

interface NewsTabState {
  activeSubTab: NewsSubTab;
  setActiveSubTab: (tab: NewsSubTab) => void;
  reset: () => void;
}

export const useNewsTabStore = create<NewsTabState>((set) => ({
  activeSubTab: 'all',
  setActiveSubTab: (activeSubTab) => set({ activeSubTab }),
  reset: () => set({ activeSubTab: 'all' }),
}));
