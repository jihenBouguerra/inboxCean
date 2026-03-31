import { create } from 'zustand';

interface SelectionStore {
  selectedSenders: Set<string>;
  toggleSender: (email: string) => void;
  selectAll: (emails: string[]) => void;
  clearSelection: () => void;
}

export const useSelectionStore = create<SelectionStore>((set) => ({
  selectedSenders: new Set(),

  toggleSender: (email) =>
    set((state) => {
      const next = new Set(state.selectedSenders);
      if (next.has(email)) next.delete(email);
      else next.add(email);
      return { selectedSenders: next };
    }),

  selectAll: (emails) =>
    set({ selectedSenders: new Set(emails) }),

  clearSelection: () =>
    set({ selectedSenders: new Set() }),
}));
