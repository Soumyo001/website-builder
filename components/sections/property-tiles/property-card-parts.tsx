"use client";

import { Ellipsis, Heart, Info, MapPin, Star, ThumbsUp } from "lucide-react";
import Image from "next/image";
import { useId, useState, type CSSProperties } from "react";
import { formatPrice, ratingLabel } from "@/lib/format";
import type { Property, PropertyProvider } from "@/lib/types/property";
import { cn } from "@/lib/utils";

/** Card colours and sizes, measured from rentbyowner.com's property tiles. */
export const CARD = {
  type: "text-[11px] leading-4 font-medium text-[rgb(54,65,83)]",
  link: "text-[rgb(10,132,177)]",
  muted: "text-[rgb(106,114,130)]",
} as const;

/** Nights in the stay total shown under the nightly price. */
export const STAY_NIGHTS = 7;

const ICONS = "/images/listing-icons";

/** Our copies of the booking sites' logos, at the size the card shows them. */
const PROVIDER_LOGOS: Record<PropertyProvider, { src: string; alt: string; width: number; height: number }> = {
  vrbo: { src: "/images/providers/vrbo.svg", alt: "Vrbo", width: 46, height: 16 },
  booking: { src: "/images/providers/booking.svg", alt: "Booking.com", width: 82, height: 14 },
  expedia: { src: "/images/providers/expedia.svg", alt: "Expedia", width: 72, height: 16 },
};

/** Badge colours per highlight id (3 Highly Rated, 5 Price Dropped, 6 Frequently Viewed, 7 Top % in area). */
const HIGHLIGHT_STYLES: Record<string, CSSProperties> = {
  "3": { color: "#fff", backgroundImage: "linear-gradient(268deg, rgb(232,187,18) -7.44%, rgb(190,142,35) 104.02%)" },
  "5": { color: "rgb(14,116,144)", backgroundColor: "rgb(236,254,255)" },
  "6": { color: "rgb(217,119,6)", backgroundColor: "rgb(255,251,235)" },
  "7": { color: "rgb(120,53,15)", backgroundColor: "rgb(254,243,199)" },
};

/** A small icon from public/, hidden if the file is missing rather than shown broken. */
function ListingIcon({ src, className }: { src: string; className?: string }) {
  const [missing, setMissing] = useState(false);
  if (missing) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny decorative SVGs, nothing to optimise
    <img src={src} alt="" aria-hidden onError={() => setMissing(true)} className={cn("h-3 w-auto shrink-0", className)} />
  );
}

/** "Highly Rated", "Price Dropped"…: the pill at the top left of the photo. */
export function HighlightBadge({ highlight }: { highlight: NonNullable<Property["highlight"]> }) {
  return (
    <span
      style={HIGHLIGHT_STYLES[highlight.id] ?? { color: "rgb(16,24,40)", backgroundColor: "#fff" }}
      className="absolute top-2.5 left-2 z-10 flex h-[26px] max-w-[calc(100%-4rem)] items-center gap-1.5 rounded-full px-[13px] py-1.5 text-[11px] leading-[14px] font-semibold"
    >
      <ListingIcon src={`${ICONS}/highlight${highlight.id}.svg`} className="size-[13px]" />
      <span className="truncate">{highlight.label}</span>
    </span>
  );
}

/** Heart button at the top right of the photo. Kept only for this visit. */
export function FavoriteButton({ title }: { title: string }) {
  const [saved, setSaved] = useState(false);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${title} from favourites` : `Add ${title} to favourites`}
      // Pressing here must not start dragging the section in the editor.
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        setSaved((value) => !value);
      }}
      className="absolute top-2 right-2 z-10 flex size-[30px] items-center justify-center rounded-full border border-[rgba(222,222,222,0.4)] bg-[rgba(57,59,68,0.4)] text-white transition-colors hover:bg-[rgba(57,59,68,0.6)] focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
    >
      <Heart aria-hidden className={cn("size-[18px]", saved && "fill-[rgb(239,68,68)] text-[rgb(239,68,68)]")} />
    </button>
  );
}

/** Star class, the "New" tag, and the property type. */
export function TypeLine({ property }: { property: Property }) {
  return (
    <div className="flex h-[22px] items-center gap-[3px]">
      {property.stars !== null && (
        <span className="flex shrink-0 items-center gap-[3px]" role="img" aria-label={`${property.stars}-star property`}>
          {Array.from({ length: property.stars }, (_, i) => (
            <Star key={i} aria-hidden className="size-3 fill-[rgb(255,193,7)] text-[rgb(255,193,7)]" />
          ))}
        </span>
      )}
      {property.isNew && (
        <span className="shrink-0 rounded-[34px] bg-[rgb(5,150,105)] px-2.5 py-1 text-[11.5px] leading-[14px] font-semibold text-white">
          New
        </span>
      )}
      <span className={cn(CARD.type, "truncate")}>{property.type}</span>
    </div>
  );
}

/** Pin, then "Orlando · Windsor Hills" and "0.14 km to center". */
export function AreaLine({ property }: { property: Property }) {
  const areas = property.areas.length > 0 ? property.areas : [property.location];
  return (
    <div className="flex h-[15px] min-w-0 items-center gap-[3px] text-[11px] leading-[15px] whitespace-nowrap">
      <MapPin aria-hidden className={cn("size-3 shrink-0", CARD.link)} />
      <p className="min-w-0 truncate">
        {areas.map((area, i) => (
          <span key={area}>
            {i > 0 && <span className={cn(CARD.link, "px-1 font-medium")}>·</span>}
            <span className={cn(CARD.link, "font-semibold")}>{area}</span>
          </span>
        ))}
        {property.distance && <span className={cn(CARD.muted, "pl-1.5")}>{property.distance} to center</span>}
      </p>
    </div>
  );
}

/** Score pill, then "Exceptional (395 Reviews)". */
export function ReviewLine({ rating, reviewCount }: { rating: number; reviewCount: number | null }) {
  const score = rating.toFixed(1);
  return (
    <div className="flex h-[22px] items-center gap-[5px] whitespace-nowrap">
      <span className="flex h-[22px] shrink-0 items-center gap-1 rounded-[34px] bg-[rgb(73,124,192)] px-2 py-1 text-[11px] font-bold text-white">
        <ThumbsUp aria-hidden className="size-2.5" />
        {score}
        <span className="sr-only"> out of 10</span>
      </span>
      <span className="text-xs leading-4 font-semibold text-[rgb(16,24,40)]">{ratingLabel(rating)}</span>
      {reviewCount !== null && (
        <span className={cn(CARD.muted, "truncate text-[10px]")}>
          ({reviewCount} {reviewCount === 1 ? "Review" : "Reviews"})
        </span>
      )}
    </div>
  );
}

/** 4 Bedrooms • 3 Baths • 8 Guests • 1722 ft² (missing ones are left out) */
export function CoreFacts({ property }: { property: Property }) {
  const { bedrooms, baths, guests, areaSqFt } = property;
  const facts = [
    bedrooms === null ? null : bedrooms === 0 ? "Studio" : `${bedrooms} ${bedrooms === 1 ? "Bedroom" : "Bedrooms"}`,
    baths === null ? null : `${baths} ${baths === 1 ? "Bath" : "Baths"}`,
    guests === null ? null : `${guests} ${guests === 1 ? "Guest" : "Guests"}`,
    areaSqFt === null ? null : `${areaSqFt} ft²`,
  ].filter((fact) => fact !== null);
  if (facts.length === 0) return null;
  return (
    <p className="truncate text-[11px] leading-[14px] text-[rgb(75,85,99)]">
      {facts.map((fact, i) => (
        <span key={fact}>
          {i > 0 && (
            <span aria-hidden className="px-1.5 text-[rgb(156,163,175)]">
              •
            </span>
          )}
          {fact}
        </span>
      ))}
    </p>
  );
}

const chipClasses =
  "flex h-[22px] shrink-0 items-center gap-1 rounded-full border border-[rgb(226,232,240)] bg-[rgb(248,250,252)] px-[9px] py-1 text-[11px] leading-[15px] font-medium whitespace-nowrap text-[rgb(71,85,105)]";

function AmenityChip({ amenity }: { amenity: Property["amenities"][number] }) {
  return (
    <li className={chipClasses}>
      <ListingIcon src={`${ICONS}/amenity${amenity.id}.svg`} />
      {amenity.name}
    </li>
  );
}

/** The first two amenities as chips; "…" opens a box listing all of them (closes on leave, blur or Escape). */
export function Amenities({ amenities }: { amenities: Property["amenities"] }) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  if (amenities.length === 0) return null;
  const hasMore = amenities.length > 2;

  return (
    <div
      className="relative flex h-[22px] items-center gap-1.5"
      onMouseLeave={() => setOpen(false)}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <ul aria-label="Amenities" className="flex min-w-0 gap-[3px] overflow-hidden">
        {amenities.slice(0, 2).map((amenity) => (
          <AmenityChip key={amenity.id} amenity={amenity} />
        ))}
      </ul>
      {hasMore && (
        <>
          <button
            type="button"
            aria-label="More amenities"
            aria-expanded={open}
            aria-controls={listId}
            onMouseEnter={() => setOpen(true)}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            // Hover and focus already open it; a click (or tap) makes sure it's open.
            onClick={(event) => {
              event.stopPropagation();
              setOpen(true);
            }}
            onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
            className="relative z-10 flex size-5 shrink-0 items-center justify-center rounded-full border border-[rgb(214,222,233)] bg-[rgb(248,250,252)] text-[rgb(57,59,68)] focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Ellipsis aria-hidden className="size-3" />
          </button>
          {open && (
            <div
              id={listId}
              className="absolute bottom-full left-0 z-20 mb-2 w-full max-w-[307px] rounded-[10px] border border-[rgb(169,211,217)] bg-white p-[15px] shadow-[0_10px_50px_0_rgba(0,0,0,0.15)]"
            >
              <ul aria-label="All amenities" className="flex flex-wrap gap-1.5">
                {amenities.map((amenity) => (
                  <AmenityChip key={amenity.id} amenity={amenity} />
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** $128 /night ⓘ, then "7 nights - $896". */
export function PriceBlock({ price }: { price: number }) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-0.5">
      <p className="flex items-end gap-0.5 font-semibold whitespace-nowrap">
        <span className="text-xl leading-[22px] font-bold text-[rgb(45,45,45)]">{formatPrice(price)}</span>
        <span className="flex items-center gap-[3px] text-xs leading-[14px] font-medium text-[rgb(129,137,152)]">
          /night
          <Info aria-hidden className="size-3" />
        </span>
      </p>
      <p className="text-xs leading-[15px] font-medium whitespace-nowrap text-[rgb(127,131,130)]">
        {`${STAY_NIGHTS} nights - ${formatPrice(price * STAY_NIGHTS)}`}
      </p>
    </div>
  );
}

const dealButtonClasses =
  "flex h-9 w-full items-center justify-center rounded-md bg-[rgb(0,205,146)] px-3 text-[13px] font-bold whitespace-nowrap text-white uppercase";

/** The booking site's logo, or its name if the logo file can't be loaded. */
function ProviderLogo({ provider }: { provider: PropertyProvider }) {
  const [failed, setFailed] = useState(false);
  const logo = PROVIDER_LOGOS[provider];
  if (failed) return <span className="text-xs font-bold text-[rgb(16,24,40)]">{logo.alt}</span>;
  return (
    <Image
      src={logo.src}
      alt={logo.alt}
      width={logo.width}
      height={logo.height}
      unoptimized
      onError={() => setFailed(true)}
      className="object-contain"
    />
  );
}

/**
 * The booking site's logo above the green VIEW DEAL button. The button is a real link only
 * where visitors see the page; in the editor it stays put, so clicking selects the section.
 */
export function DealColumn({ property, interactive }: { property: Property; interactive: boolean }) {
  return (
    <div className="flex w-[150px] shrink-0 flex-col items-center gap-0.5">
      <div className="flex h-5 items-center justify-center">{property.provider && <ProviderLogo provider={property.provider} />}</div>
      {interactive && property.dealUrl ? (
        <a
          href={property.dealUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(dealButtonClasses, "relative z-10 hover:brightness-95 focus-visible:ring-3 focus-visible:ring-[rgb(0,205,146)]/40 focus-visible:outline-none")}
        >
          View Deal<span className="sr-only"> for {property.title} (opens in a new tab)</span>
        </a>
      ) : (
        <span className={dealButtonClasses}>View Deal</span>
      )}
    </div>
  );
}