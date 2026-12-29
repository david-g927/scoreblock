import { create } from 'zustand';
import type { QuickButtonDef } from '../types/game';

export interface KeypadSession {
  label: string;
  initialValue: number;
  allowNegative: boolean;
  quickButtons?: QuickButtonDef[];
  onChange: (value: number) => void;
}

interface KeypadStore {
  session: KeypadSession | null;
  open: (session: KeypadSession) => void;
  close: () => void;
}

export const useKeypad = create<KeypadStore>((set) => ({
  session: null,
  open: (session) => set({ session }),
  close: () => set({ session: null }),
}));
