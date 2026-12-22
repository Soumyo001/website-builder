import { create } from "zustand";
import type { DeviceMode } from "@/lib/editor/devices";
import { buildSection } from "@/lib/section-model";
import {
  cloneWithNewIds,
  findLocation,
  findSection,
  getList,
  insertAt,
  isSameList,
  moveTo,
  moveWithinList,
  PAGE_LIST,
  removeById,
  replaceById,
  type SectionListRef,
  type SectionLocation,
} from "@/lib/section-tree";
import type { Section, SectionSettingsMap, SectionType } from "@/lib/types/section";

export type MoveDirection = "up" | "down";

/** How many steps Undo can go back. */
export const HISTORY_LIMIT = 100;

export interface EditorState {
  /** Page sections in render order. A Columns section keeps its own sections in its settings. */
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
  /** Adds a section to the page (default) or to a column, at `index` (default: the end). */
  insertSection: (section: Section, index?: number, list?: SectionListRef) => void;
  duplicateSection: (id: string) => void;
  removeSection: (id: string) => void;
  toggleHidden: (id: string) => void;
  moveSection: (id: string, direction: MoveDirection) => void;
  reorderSections: (activeId: string, overId: string) => void;
  moveSectionTo: (id: string, to: SectionLocation) => void;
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
  const exists = (id: string | null) => id !== null && findSection(sections, id) !== null;
  return {
    sections,
    isDirty: sections !== state.savedSections,
    selectedId: exists(state.selectedId) ? state.selectedId : null,
    settingsSectionId: exists(state.settingsSectionId) ? state.settingsSectionId : null,
  };
}

export const useEditorStore = create<EditorStore>()((set, get) => ({
  ...initialEditorState,

  insertSection: (section, index, list = PAGE_LIST) =>
    set((state) => {
      const at = index ?? getList(state.sections, list).length;
      const sections = insertAt(state.sections, section, { list, index: at });
      if (!sections) return state;
      return { ...commit(state, sections), selectedId: section.id };
    }),

  duplicateSection: (id) =>
    set((state) => {
      const original = findSection(state.sections, id);
      const location = findLocation(state.sections, id);
      if (!original || !location) return state;
      // Deep copy with new ids (also for the sections inside columns), so the copy is fully independent.
      const copy = cloneWithNewIds(original);
      const sections = insertAt(state.sections, copy, { list: location.list, index: location.index + 1 });
      if (!sections) return state;
      return { ...commit(state, sections), selectedId: copy.id };
    }),

  removeSection: (id) =>
    set((state) => {
      if (!findSection(state.sections, id)) return state;
      const sections = removeById(state.sections, id);
      // Deleting a Columns section also deletes what's inside it, so check every id that may be gone.
      const stillThere = (other: string | null) => (other !== null && findSection(sections, other) ? other : null);
      return {
        ...commit(state, sections),
        selectedId: stillThere(state.selectedId),
        settingsSectionId: stillThere(state.settingsSectionId),
      };
    }),

  toggleHidden: (id) =>
    set((state) => {
      const section = findSection(state.sections, id);
      if (!section) return state;
      return commit(state, replaceById(state.sections, { ...section, hidden: !section.hidden }));
    }),

  moveSection: (id, direction) =>
    set((state) => {
      const location = findLocation(state.sections, id);
      if (!location) return state;
      const sections = moveWithinList(state.sections, id, location.index + (direction === "up" ? -1 : 1));
      return sections ? commit(state, sections) : state;
    }),

  reorderSections: (activeId, overId) =>
    set((state) => {
      if (activeId === overId) return state;
      const from = findLocation(state.sections, activeId);
      const to = findLocation(state.sections, overId);
      if (!from || !to || !isSameList(from.list, to.list)) return state;
      const sections = moveWithinList(state.sections, activeId, to.index);
      return sections ? commit(state, sections) : state;
    }),

  moveSectionTo: (id, to) =>
    set((state) => {
      const sections = moveTo(state.sections, id, to);
      return sections ? commit(state, sections) : state;
    }),

  updateSettings: (id, type, settings) =>
    set((state) => {
      // Only the section with this id (and matching type) changes. Other sections,
      // including other sections of the same type, keep their own settings.
      const target = findSection(state.sections, id);
      if (target?.type !== type) return state;
      return commit(state, replaceById(state.sections, buildSection(type, target.id, target.hidden, settings)));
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
    if (!findSection(get().sections, id)) return;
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