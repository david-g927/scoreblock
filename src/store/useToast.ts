import { create } from 'zustand';

export interface ToastItem {
  id: number;
  message: string;
  tone: 'success' | 'info';
}

interface ToastStore {
  toasts: ToastItem[];
  show: (message: string, tone?: 'success' | 'info') => void;
  dismiss: (id: number) => void;
}

let nextToastId = 1;

export const useToast = create<ToastStore>((set) => ({
  toasts: [],
  show: (message, tone = 'success') => {
    const id = nextToastId++;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, message, tone }] }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 2800);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
