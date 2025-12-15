import { create } from "zustand";
import dayjs from "dayjs";

type AppState = {
  currentProjectId: string;
  currentUserId: string;
  selectedDate: string;
  setProject: (projectId: string) => void;
  setUser: (userId: string) => void;
  setDate: (date: string) => void;
};

export const useAppStore = create<AppState>((set) => ({
  currentProjectId: "00000000-0000-0000-0000-000000000000",
  currentUserId: "22222222-2222-2222-2222-222222222222",
  selectedDate: dayjs().format("YYYY-MM-DD"),
  setProject: (projectId) => set({ currentProjectId: projectId }),
  setUser: (userId) => set({ currentUserId: userId }),
  setDate: (date) => set({ selectedDate: date }),
}));
