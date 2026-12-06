import { create } from 'zustand';

export type LearningTrack = 'design-patterns' | 'system-design';

interface TrackState {
  track: LearningTrack;
  setTrack: (track: LearningTrack) => void;
}

export const useTrackStore = create<TrackState>((set) => ({
  track: 'design-patterns',
  setTrack: (track) => set({ track }),
}));
