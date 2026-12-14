import {
  Coins,
  Columns2,
  Columns3,
  Container,
  FileText,
  GalleryHorizontal,
  Heading,
  House,
  IdCard,
  Image as ImageIcon,
  Images,
  Link,
  List,
  Mail,
  Map as MapIcon,
  RectangleHorizontal,
  Send,
  Share2,
  Square,
  SquareCode,
  SquarePlay,
  Timer,
  Type,
} from "lucide-react";
import type { SectionType } from "@/lib/types/section";
import { getAllSectionDefinitions } from "./section-registry";
import type { IconComponent, PaletteGroupId } from "./types";

export interface PaletteGroup {
  id: PaletteGroupId;
  label: string;
  /** Expanded when the panel first renders. */
  defaultOpen: boolean;
}

/** Group order and labels follow the reference screenshots. */
export const PALETTE_GROUPS: readonly PaletteGroup[] = [
  { id: "basic", label: "Basic", defaultOpen: true },
  { id: "layout", label: "Layout", defaultOpen: true },
  { id: "property-travel", label: "Property & Travel", defaultOpen: true },
  { id: "content-media", label: "Content & Media", defaultOpen: false },
  { id: "widgets", label: "Widgets", defaultOpen: false },
  { id: "forms", label: "Forms", defaultOpen: false },
];

export type PaletteItem =
  | {
      kind: "section";
      key: string;
      label: string;
      icon: IconComponent;
      order: number;
      sectionType: SectionType;
    }
  | {
      /** Shown for visual parity with the reference; not draggable. */
      kind: "placeholder";
      key: string;
      label: string;
      icon: IconComponent;
      order: number;
    };

type PlaceholderSpec = { label: string; icon: IconComponent; order: number };

/** Out-of-scope elements from the reference, rendered disabled ("coming soon"). */
const PLACEHOLDERS: Record<PaletteGroupId, PlaceholderSpec[]> = {
  basic: [
    { label: "Text", icon: Type, order: 10 },
    { label: "Link", icon: Link, order: 20 },
    { label: "Image", icon: ImageIcon, order: 30 },
    { label: "Video", icon: SquarePlay, order: 40 },
    { label: "Map", icon: MapIcon, order: 50 },
    { label: "Button", icon: RectangleHorizontal, order: 60 },
    { label: "Heading", icon: Heading, order: 70 },
  ],
  layout: [
    { label: "1 Column", icon: Square, order: 10 },
    { label: "2 Columns", icon: Columns2, order: 20 },
    { label: "3 Columns", icon: Columns3, order: 30 },
    { label: "Container", icon: Container, order: 40 },
    { label: "Div", icon: SquareCode, order: 50 },
  ],
  "property-travel": [
    { label: "Property Search Button", icon: House, order: 10 },
    { label: "Activity Tiles", icon: IdCard, order: 30 },
    { label: "Currency Switcher", icon: Coins, order: 40 },
    { label: "Property List", icon: List, order: 50 },
  ],
  "content-media": [
    { label: "Gallery", icon: Images, order: 10 },
    { label: "Carousel", icon: GalleryHorizontal, order: 20 },
  ],
  widgets: [
    { label: "Social Icons", icon: Share2, order: 10 },
    { label: "Countdown", icon: Timer, order: 20 },
  ],
  forms: [
    { label: "Contact Form", icon: Mail, order: 10 },
    { label: "Newsletter", icon: Send, order: 20 },
    { label: "Inquiry Form", icon: FileText, order: 30 },
  ],
};

/** Registered sections + placeholders for one group, sorted by `order`. */
export function getPaletteItems(groupId: PaletteGroupId): PaletteItem[] {
  const sectionItems: PaletteItem[] = getAllSectionDefinitions()
    .filter((definition) => definition.palette.group === groupId)
    .map((definition) => ({
      kind: "section",
      key: `section:${definition.type}`,
      label: definition.palette.label,
      icon: definition.palette.icon,
      order: definition.palette.order,
      sectionType: definition.type,
    }));

  const placeholderItems: PaletteItem[] = PLACEHOLDERS[groupId].map((spec) => ({
    kind: "placeholder",
    key: `placeholder:${groupId}:${spec.label}`,
    ...spec,
  }));

  return [...sectionItems, ...placeholderItems].sort((a, b) => a.order - b.order);
}