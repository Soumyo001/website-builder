import type { ColumnsSectionType, ContentSection, Section, SectionType } from "@/lib/types/section";
import { buildSection, createSectionId } from "./section-model";

/**
 * The page is a list of sections, and a Columns section keeps one more list per column.
 * These helpers find, add, move and replace sections anywhere in that tree without mutating it:
 * only the arrays on the path to a change are copied, everything else keeps its reference.
 */

export const COLUMN_COUNT: Record<ColumnsSectionType, number> = {
  "two-columns": 2,
  "three-columns": 3,
};

export function isColumnsType(type: SectionType): type is ColumnsSectionType {
  return Object.hasOwn(COLUMN_COUNT, type);
}

export function isColumnsSection(section: Section): section is Section<ColumnsSectionType> {
  return isColumnsType(section.type);
}

export function isContentSection(section: Section): section is ContentSection {
  return !isColumnsSection(section);
}

/** Where a list of sections lives: the page itself, or one column of a Columns section. */
export type SectionListRef = { parentId: null } | { parentId: string; column: number };

export type ColumnListRef = Extract<SectionListRef, { parentId: string }>;

export const PAGE_LIST: SectionListRef = { parentId: null };

/** A position in a list: `index` is where a section is, or where one would be inserted. */
export interface SectionLocation {
  list: SectionListRef;
  index: number;
}

export function isSameList(a: SectionListRef, b: SectionListRef): boolean {
  if (a.parentId === null || b.parentId === null) return a.parentId === b.parentId;
  return a.parentId === b.parentId && a.column === b.column;
}

/** Every section, including the ones inside columns (each Columns section before its contents). */
export function allSections(sections: readonly Section[]): Section[] {
  return sections.flatMap((section) =>
    isColumnsSection(section) ? [section, ...section.settings.columns.flat()] : [section],
  );
}

export function findSection(sections: readonly Section[], id: string): Section | null {
  return allSections(sections).find((section) => section.id === id) ?? null;
}

export function findLocation(sections: readonly Section[], id: string): SectionLocation | null {
  for (const [index, section] of sections.entries()) {
    if (section.id === id) return { list: PAGE_LIST, index };
    if (!isColumnsSection(section)) continue;
    for (const [column, items] of section.settings.columns.entries()) {
      const at = items.findIndex((item) => item.id === id);
      if (at !== -1) return { list: { parentId: section.id, column }, index: at };
    }
  }
  return null;
}

function findColumnsSection(sections: readonly Section[], parentId: string): Section<ColumnsSectionType> | null {
  const parent = sections.find((section) => section.id === parentId);
  return parent && isColumnsSection(parent) ? parent : null;
}

/** The sections in a list (empty when the list doesn't exist). */
export function getList(sections: readonly Section[], list: SectionListRef): readonly Section[] {
  if (list.parentId === null) return sections;
  return findColumnsSection(sections, list.parentId)?.settings.columns[list.column] ?? [];
}

/** Whether `section` may be placed in `list`: Columns sections only go on the page itself. */
export function canPlaceIn(section: Section, list: SectionListRef): boolean {
  return list.parentId === null || isContentSection(section);
}

/** Replaces the contents of one list. Returns null when the list doesn't exist. */
function setList(sections: readonly Section[], list: SectionListRef, items: Section[]): Section[] | null {
  if (list.parentId === null) return items;

  const parent = findColumnsSection(sections, list.parentId);
  if (!parent || list.column < 0 || list.column >= parent.settings.columns.length) return null;

  const columns = parent.settings.columns.map((column, i) =>
    i === list.column ? items.filter(isContentSection) : column,
  );
  const updated = buildSection(parent.type, parent.id, parent.hidden, { ...parent.settings, columns });
  return sections.map((section) => (section === parent ? updated : section));
}

/** Inserts a section at a position (clamped to the list). Null when it can't go there. */
export function insertAt(sections: readonly Section[], section: Section, at: SectionLocation): Section[] | null {
  if (!canPlaceIn(section, at.list)) return null;
  const items = [...getList(sections, at.list)];
  items.splice(Math.max(0, Math.min(at.index, items.length)), 0, section);
  return setList(sections, at.list, items);
}

/** Removes a section (with its contents, for a Columns section). Unknown ids change nothing. */
export function removeById(sections: readonly Section[], id: string): Section[] {
  const location = findLocation(sections, id);
  if (!location) return [...sections];
  const items = getList(sections, location.list).filter((section) => section.id !== id);
  return setList(sections, location.list, items) ?? [...sections];
}

/** Puts `next` where the section with the same id is. */
export function replaceById(sections: readonly Section[], next: Section): Section[] {
  const location = findLocation(sections, next.id);
  if (!location || !canPlaceIn(next, location.list)) return [...sections];
  const items = getList(sections, location.list).map((section) => (section.id === next.id ? next : section));
  return setList(sections, location.list, items) ?? [...sections];
}

/** Moves a section inside its own list from one index to another (dnd-kit's arrayMove semantics). */
export function moveWithinList(sections: readonly Section[], id: string, toIndex: number): Section[] | null {
  const location = findLocation(sections, id);
  if (!location) return null;
  const items = [...getList(sections, location.list)];
  if (toIndex < 0 || toIndex >= items.length || toIndex === location.index) return null;
  const [item] = items.splice(location.index, 1);
  items.splice(toIndex, 0, item!);
  return setList(sections, location.list, items);
}

/**
 * Moves a section to another place, in the same list or a different one.
 * `to.index` is counted in the target list as it is before the move, the way the drop line shows it.
 * Returns null when the move isn't allowed or changes nothing.
 */
export function moveTo(sections: readonly Section[], id: string, to: SectionLocation): Section[] | null {
  const from = findLocation(sections, id);
  const section = findSection(sections, id);
  if (!from || !section || !canPlaceIn(section, to.list)) return null;

  let index = to.index;
  if (isSameList(from.list, to.list)) {
    if (index > from.index) index -= 1;
    if (index === from.index) return null;
  }

  const removed = removeById(sections, id);
  return insertAt(removed, section, { list: to.list, index });
}

/** A deep copy with fresh ids, including every section inside its columns. */
export function cloneWithNewIds<T extends Section>(section: T): T {
  const copy = structuredClone(section);
  copy.id = createSectionId();
  if (isColumnsSection(copy)) {
    copy.settings.columns = copy.settings.columns.map((items) => items.map((item) => cloneWithNewIds(item)));
  }
  return copy;
}

/** Whether a visitor sees anything of this section: not hidden, and for Columns, something visible inside. */
export function isShownInPreview(section: Section): boolean {
  if (section.hidden) return false;
  return isColumnsSection(section) ? section.settings.columns.flat().some((item) => !item.hidden) : true;
}

/** How many sections a Columns section holds (0 for any other section). */
export function countInnerSections(section: Section): number {
  return isColumnsSection(section) ? section.settings.columns.flat().length : 0;
}