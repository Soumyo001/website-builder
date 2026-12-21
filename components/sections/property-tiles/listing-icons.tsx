import { createElement } from "react";
import {
  Accessibility,
  Baby,
  Bath,
  BedDouble,
  Briefcase,
  Bus,
  Cigarette,
  CircleCheck,
  CircleParking,
  Coffee,
  ConciergeBell,
  CookingPot,
  Droplets,
  Eye,
  Fence,
  Flame,
  Flower2,
  HandHeart,
  House,
  Leaf,
  Mountain,
  MountainSnow,
  Music,
  PawPrint,
  PersonStanding,
  ShieldCheck,
  Shirt,
  Star,
  Sunset,
  ThumbsUp,
  TreePalm,
  TreePine,
  TrendingDown,
  Tv,
  Users,
  Utensils,
  UtensilsCrossed,
  Volleyball,
  Waves,
  WavesLadder,
  Wifi,
  Wind,
  Wine,
  Zap,
  type LucideIcon,
} from "lucide-react";

/**
 * Icons for the TravelAPI's amenity ids, chosen to look like rentbyowner.com's own
 * (1 Air Conditioner, 2 Balcony/Terrace, 10 Parking, 12 Pool, …).
 */
const AMENITY_ICONS: Record<string, LucideIcon> = {
  "1": Wind,
  "2": Fence,
  "3": BedDouble,
  "4": Coffee,
  "5": Baby,
  "6": Bath,
  "7": Wifi,
  "8": CookingPot,
  "9": Shirt,
  "10": CircleParking,
  "11": PawPrint,
  "12": Waves,
  "13": Cigarette,
  "14": Tv,
  "15": Eye,
  "16": Accessibility,
  "17": WavesLadder,
  "18": TreePalm,
  "19": Waves,
  "20": Sunset,
  "21": TreePine,
  "22": House,
  "23": Mountain,
  "24": PersonStanding,
  "25": Bus,
  "26": ShieldCheck,
  "27": Zap,
  "28": Briefcase,
  "29": Volleyball,
  "30": MountainSnow,
  "31": HandHeart,
  "32": Flower2,
  "33": Flame,
  "34": UtensilsCrossed,
  "35": Wine,
  "36": Droplets,
  "37": ConciergeBell,
  "38": Music,
  "39": Leaf,
  "40": Utensils,
};

/** An amenity's icon; ids without one of their own get a plain check mark. */
export function AmenityIcon({ id, className }: { id: string; className?: string }) {
  return createElement(AMENITY_ICONS[id] ?? CircleCheck, { "aria-hidden": true, className });
}

/** Icons for the photo badges (3 Highly Rated, 5 Price Dropped, 6 Frequently Viewed, 7 Top % in area). */
const HIGHLIGHT_ICONS: Record<string, LucideIcon> = {
  "1": Users,
  "3": ThumbsUp,
  "4": Star,
  "5": TrendingDown,
  "6": Eye,
  "7": Star,
};

/** A badge's icon, or nothing when the badge has none. */
export function HighlightIcon({ id, className }: { id: string; className?: string }) {
  const icon = HIGHLIGHT_ICONS[id];
  return icon ? createElement(icon, { "aria-hidden": true, className }) : null;
}