"use client";

import Image from "next/image";
import { useState } from "react";
import { PROPERTY_PLACEHOLDER_IMAGE, type Property } from "@/lib/types/property";
import { cn } from "@/lib/utils";
import {
  Amenities,
  AreaLine,
  CoreFacts,
  DealColumn,
  FavoriteButton,
  HighlightBadge,
  PriceBlock,
  ReviewLine,
  TypeLine,
} from "./property-card-parts";

interface CardProps {
  property: Property;
  /** true where visitors see the page: the title and VIEW DEAL open the listing. */
  interactive: boolean;
}

/** The property's photo, or a placeholder when it has none or the photo can't load. */
function PropertyImage({ property, sizes }: { property: Property; sizes: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <Image
      src={!failed && property.image ? property.image : PROPERTY_PLACEHOLDER_IMAGE}
      alt={property.title}
      fill
      // The image service already sends resized JPEGs.
      unoptimized
      sizes={sizes}
      onError={() => setFailed(true)}
      className="object-cover transition-transform duration-300 group-hover/card:scale-104"
    />
  );
}

/** The photo with its badge and heart button: a fixed 200px tall, like rentbyowner.com. */
function PhotoArea({ property, className, sizes }: { property: Property; className?: string; sizes: string }) {
  return (
    <div className={cn("relative h-50 shrink-0 overflow-hidden bg-[rgb(231,230,230)]", className)}>
      <PropertyImage property={property} sizes={sizes} />
      {property.highlight && <HighlightBadge highlight={property.highlight} />}
      <FavoriteButton title={property.title} />
    </div>
  );
}

/**
 * The title. Where visitors see the page it links to the listing, and its link covers the whole
 * card (the after: layer), so a click anywhere on the card opens it, as on rentbyowner.com.
 */
function Title({ property, interactive }: CardProps) {
  const text =
    "line-clamp-2 text-[17px] leading-[21px] font-bold wrap-anywhere text-[rgb(16,24,40)] group-hover/card:underline";
  return (
    <h3 className="mt-1 mb-2 min-h-10.5">
      {interactive && property.dealUrl ? (
        <a
          href={property.dealUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(text, "outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline")}
        >
          {property.title}
        </a>
      ) : (
        <span className={text}>{property.title}</span>
      )}
    </h3>
  );
}

/**
 * Everything below the photo: details on top, price and VIEW DEAL at the bottom.
 * It is a container (details), so the bottom row can rearrange itself when the card is narrow,
 * for example several cards side by side inside a column.
 */
function Details({ property, interactive, className }: CardProps & { className?: string }) {
  return (
    <div className={cn("@container/details flex min-w-0 flex-1 flex-col justify-around", className)}>
      <div className="flex min-h-51.25 flex-col px-4 py-3">
        <TypeLine property={property} />
        <Title property={property} interactive={interactive} />
        <div className="mb-3">
          <AreaLine property={property} />
        </div>
        {property.rating !== null && (
          <div className="pb-2.5">
            <ReviewLine rating={property.rating} reviewCount={property.reviewCount} />
          </div>
        )}
        <div className="pb-3">
          <CoreFacts property={property} />
        </div>
        <Amenities amenities={property.amenities} />
      </div>
      <div
        className={cn(
          "flex min-h-18.25 flex-wrap items-center justify-between gap-x-2 gap-y-2 px-4 pb-2",
          "@max-[20rem]/details:grid @max-[20rem]/details:grid-cols-[minmax(0,1fr)_auto]",
        )}
      >
        <PriceBlock price={property.price} />
        <DealColumn property={property} interactive={interactive} />
      </div>
    </div>
  );
}

const cardClasses =
  "group/card relative overflow-hidden rounded-[15px] bg-white pb-1 text-left shadow-[0_0_9px_0_rgba(0,0,0,0.15)] transition-shadow duration-200 hover:shadow-[0_4px_15px_0_rgba(0,0,0,0.15)]";

/** Row View and Slider View: photo on top, details below (482px tall, as on rentbyowner.com). */
export function PropertyTile({ property, interactive, className }: CardProps & { className?: string }) {
  return (
    <article className={cn(cardClasses, "flex h-full min-h-120.5 flex-col", interactive && "cursor-pointer", className)}>
      <PhotoArea property={property} className="rounded-t-lg" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" />
      <Details property={property} interactive={interactive} />
    </article>
  );
}

/** List View: the same card on its side, photo beside the details. */
export function PropertyListItem({ property, interactive }: CardProps) {
  return (
    <article className={cn(cardClasses, "flex", interactive && "cursor-pointer")}>
      <PhotoArea
        property={property}
        className="h-auto min-h-50 w-32 self-stretch rounded-l-lg @md:w-56 @3xl:w-90"
        sizes="(min-width: 768px) 360px, 128px"
      />
      <Details property={property} interactive={interactive} />
    </article>
  );
}