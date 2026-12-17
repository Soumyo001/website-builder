import { create } from "zustand";
import type { DeviceMode } from "@/lib/editor/devices";
import { buildSection, createSectionId } from "@/lib/section-model";
import type { Section, SectionSettingsMap, SectionType } from "@/lib/types/section";

export type MoveDirection = "up" | "down";

/** How many steps Undo can go back. */
export const HISTORY_LIMIT = 100;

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
  /** Earlier versions of `sections`, oldest first (for Undo). */
  past: Section[][];
  /** Versions undone, most recent first (for Redo). Cleared by any new change. */
  future: Section[][];
  /** The `sections` that were last saved or loaded; the page is dirty when it differs from this. */
  savedSections: Section[];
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
  replaceSections: (sections: Section[]) => void;
  undo: () => void;
  redo: () => void;
  selectSection: (id: string | null) => void;
  openSettings: (id: string) => void;
  closeSettings: () => void;
  setDevice: (device: DeviceMode) => void;
  loadLayout: (sections: Section[], savedAt: string | null) => void;
  markSaved: (savedAt: string) => void;
}

export type EditorStore = EditorState & EditorActions;

const NO_SECTIONS: Section[] = [];

export const initialEditorState: EditorState = {
  sections: NO_SECTIONS,
  selectedId: null,
  settingsSectionId: null,
  device: "desktop",
  isDirty: false,
  lastSavedAt: null,
  hasLoaded: false,
  past: [],
  future: [],
  savedSections: NO_SECTIONS,
};

/** Returns a new array with the item at `from` moved to `to` (same semantics as dnd-kit's arrayMove). */
function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  const [item] = next.splice(from, 1);
  if (item === undefined) return next;
  next.splice(to, 0, item);
  return next;
}

/**
 * Applies a change to the page and records the previous version for Undo.
 * Section arrays are never mutated, so comparing references is enough to know whether
 * the page matches what was last saved.
 */
function commit(state: EditorState, sections: Section[]): Partial<EditorState> {
  return {
    sections,
    past: [...state.past, state.sections].slice(-HISTORY_LIMIT),
    future: [],
    isDirty: sections !== state.savedSections,
  };
}

/** Moves to another version of the page (Undo / Redo), dropping a selection or open dialog that no longer exists. */
function restore(state: EditorState, sections: Section[]): Partial<EditorState> {
  const exists = (id: string | null) => id !== null && sections.some((s) => s.id === id);
  return {
    sections,
    isDirty: sections !== state.savedSections,
    selectedId: exists(state.selectedId) ? state.selectedId : null,
    settingsSectionId: exists(state.settingsSectionId) ? state.settingsSectionId : null,
  };
}

export const useEditorStore = create<EditorStore>()((set, get) => ({
  ...initialEditorState,

  insertSection: (section, index) =>
    set((state) => {
      const at =
        index === undefined ? state.sections.length : Math.max(0, Math.min(index, state.sections.length));
      const sections = [...state.sections];
      sections.splice(at, 0, section);
      return { ...commit(state, sections), selectedId: section.id };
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
      return { ...commit(state, sections), selectedId: copy.id };
    }),

  removeSection: (id) =>
    set((state) => {
      if (!state.sections.some((s) => s.id === id)) return state;
      return {
        ...commit(
          state,
          state.sections.filter((s) => s.id !== id),
        ),
        selectedId: state.selectedId === id ? null : state.selectedId,
        settingsSectionId: state.settingsSectionId === id ? null : state.settingsSectionId,
      };
    }),

  toggleHidden: (id) =>
    set((state) => {
      if (!state.sections.some((s) => s.id === id)) return state;
      return commit(
        state,
        state.sections.map((s) => (s.id === id ? { ...s, hidden: !s.hidden } : s)),
      );
    }),

  moveSection: (id, direction) =>
    set((state) => {
      const from = state.sections.findIndex((s) => s.id === id);
      const to = direction === "up" ? from - 1 : from + 1;
      if (from === -1 || to < 0 || to >= state.sections.length) return state;
      return commit(state, moveItem(state.sections, from, to));
    }),

  reorderSections: (activeId, overId) =>
    set((state) => {
      if (activeId === overId) return state;
      const from = state.sections.findIndex((s) => s.id === activeId);
      const to = state.sections.findIndex((s) => s.id === overId);
      if (from === -1 || to === -1) return state;
      return commit(state, moveItem(state.sections, from, to));
    }),

  updateSettings: (id, type, settings) =>
    set((state) => {
      // Only the section with this id (and matching type) changes. Other sections,
      // including other sections of the same type, keep their own settings.
      const target = state.sections.find((s) => s.id === id);
      if (target?.type !== type) return state;
      return commit(
        state,
        state.sections.map((s) => (s === target ? buildSection(type, s.id, s.hidden, settings) : s)),
      );
    }),

  replaceSections: (sections) =>
    set((state) => ({ ...commit(state, sections), selectedId: null, settingsSectionId: null })),

  undo: () =>
    set((state) => {
      const previous = state.past.at(-1);
      if (!previous) return state;
      return {
        ...restore(state, previous),
        past: state.past.slice(0, -1),
        future: [state.sections, ...state.future],
      };
    }),

  redo: () =>
    set((state) => {
      const [next, ...rest] = state.future;
      if (!next) return state;
      return {
        ...restore(state, next),
        past: [...state.past, state.sections],
        future: rest,
      };
    }),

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
      past: [],
      future: [],
      savedSections: sections,
    }),

  markSaved: (savedAt) => set((state) => ({ isDirty: false, lastSavedAt: savedAt, savedSections: state.sections })),
}));