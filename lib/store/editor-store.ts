import { create } from "zustand";
import type { DeviceMode } from "@/lib/editor/devices";
import { buildSection, createSectionId } from "@/lib/section-model";
import type { Section, SectionSettingsMap, SectionType } from "@/lib/types/section";

export type MoveDirection = "up" | "down";

export interface EditorState {
  /** Page sections in render order. */
  sections: Section[];
  selectedId: string | null;
  /** Section whose settings dialog is open (null = closed). */
  settingsSectionId: string | null;
  device: DeviceMode;
  /** True when there are changes that haven't been saved yet. */
  isDirty: boolean;
  lastSavedAt: string | null;
  /** False until the saved page has been read from storage (or a page was loaded some other way). */
  hasLoaded: boolean;
}

export interface EditorActions {
  insertSection: (section: Section, index?: number) => void;
  duplicateSection: (id: string) => void;
  removeSection: (id: string) => void;
  toggleHidden: (id: string) => void;
  moveSection: (id: string, direction: MoveDirection) => void;
  reorderSections: (activeId: string, overId: string) => void;
  updateSettings: <T extends SectionType>(
    id: string,
    type: T,
    settings: SectionSettingsMap[T],
  ) => void;
  selectSection: (id: string | null) => void;
  openSettings: (id: string) => void;
  closeSettings: () => void;
  setDevice: (device: DeviceMode) => void;
  loadLayout: (sections: Section[], savedAt: string | null) => void;
  markSaved: (savedAt: string) => void;
}

export type EditorStore = EditorState & EditorActions;

export const initialEditorState: EditorState = {
  sections: [],
  selectedId: null,
  settingsSectionId: null,
  device: "desktop",
  isDirty: false,
  lastSavedAt: null,
  hasLoaded: false,
};

/** Returns a new array with the item at `from` moved to `to` (same semantics as dnd-kit's arrayMove). */
function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  const [item] = next.splice(from, 1);
  if (item === undefined) return next;
  next.splice(to, 0, item);
  return next;
}

export const useEditorStore = create<EditorStore>()((set, get) => ({
  ...initialEditorState,

  insertSection: (section, index) =>
    set((state) => {
      const at =
        index === undefined ? state.sections.length : Math.max(0, Math.min(index, state.sections.length));
      const sections = [...state.sections];
      sections.splice(at, 0, section);
      return { sections, selectedId: section.id, isDirty: true };
    }),

  duplicateSection: (id) =>
    set((state) => {
      const index = state.sections.findIndex((s) => s.id === id);
      const original = state.sections[index];
      if (!original) return state;
      // Deep clone so the copy's settings are fully independent of the original.
      const copy: Section = { ...structuredClone(original), id: createSectionId() };
      const sections = [...state.sections];
      sections.splice(index + 1, 0, copy);
      return { sections, selectedId: copy.id, isDirty: true };
    }),

  removeSection: (id) =>
    set((state) => ({
      sections: state.sections.filter((s) => s.id !== id),
      selectedId: state.selectedId === id ? null : state.selectedId,
      settingsSectionId: state.settingsSectionId === id ? null : state.settingsSectionId,
      isDirty: true,
    })),

  toggleHidden: (id) =>
    set((state) => ({
      sections: state.sections.map((s) => (s.id === id ? { ...s, hidden: !s.hidden } : s)),
      isDirty: true,
    })),

  moveSection: (id, direction) =>
    set((state) => {
      const from = state.sections.findIndex((s) => s.id === id);
      const to = direction === "up" ? from - 1 : from + 1;
      if (from === -1 || to < 0 || to >= state.sections.length) return state;
      return { sections: moveItem(state.sections, from, to), isDirty: true };
    }),

  reorderSections: (activeId, overId) =>
    set((state) => {
      if (activeId === overId) return state;
      const from = state.sections.findIndex((s) => s.id === activeId);
      const to = state.sections.findIndex((s) => s.id === overId);
      if (from === -1 || to === -1) return state;
      return { sections: moveItem(state.sections, from, to), isDirty: true };
    }),

  updateSettings: (id, type, settings) =>
    set((state) => ({
      // Only the section with this id (and matching type) changes — other sections,
      // including other sections of the same type, keep their own settings.
      sections: state.sections.map((s) =>
        s.id === id && s.type === type ? buildSection(type, s.id, s.hidden, settings) : s,
      ),
      isDirty: true,
    })),

  selectSection: (id) => set({ selectedId: id }),

  openSettings: (id) => {
    if (!get().sections.some((s) => s.id === id)) return;
    set({ settingsSectionId: id, selectedId: id });
  },

  closeSettings: () => set({ settingsSectionId: null }),

  setDevice: (device) => set({ device }),

  loadLayout: (sections, savedAt) =>
    set({
      sections,
      selectedId: null,
      settingsSectionId: null,
      isDirty: false,
      lastSavedAt: savedAt,
      hasLoaded: true,
    }),

  markSaved: (savedAt) => set({ isDirty: false, lastSavedAt: savedAt }),
}));