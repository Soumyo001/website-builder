"use client";

import { BedDouble, MapPin, Star, Users } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { formatPrice, pluralize } from "@/lib/format";
import { PROPERTY_PLACEHOLDER_IMAGE, type Property } from "@/lib/types/property";
import { cn } from "@/lib/utils";

/** The property's photo, or a placeholder when it has none or the photo can't load. */
function PropertyImage({ property, sizes }: { property: Property; sizes: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <Image
      src={!failed && property.image ? property.image : PROPERTY_PLACEHOLDER_IMAGE}
      alt={property.title}
      fill
      // The image service already sends resized 640×417 JPEGs.
      unoptimized
      sizes={sizes}
      onError={() => setFailed(true)}
      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
}

function Rating({ property }: { property: Property }) {
  if (property.rating === null) {
    return (
      <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
        New<span className="sr-only"> — no reviews yet</span>
      </span>
    );
  }
  const rating = property.rating.toFixed(1);
  const reviews = property.reviewCount;
  return (
    <span className="flex shrink-0 items-center gap-1 text-sm font-medium">
      <Star aria-hidden className="size-3.5 fill-amber-400 text-amber-400" />
      <span aria-hidden>{rating}</span>
      <span className="sr-only">
        Rated {rating} out of 5{reviews !== null && ` from ${reviews} ${reviews === 1 ? "review" : "reviews"}`}
      </span>
      {reviews !== null && (
        <span aria-hidden className="text-xs font-normal text-muted-foreground">
          ({reviews})
        </span>
      )}
    </span>
  );
}

function Facts({ property }: { property: Property }) {
  const { bedrooms, guests } = property;
  if (bedrooms === null && guests === null) return null;
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
      {bedrooms !== null && (
        <li className="flex items-center gap-1">
          <BedDouble aria-hidden className="size-4" />
          {bedrooms === 0 ? "Studio" : pluralize(bedrooms, "bedroom")}
        </li>
      )}
      {guests !== null && (
        <li className="flex items-center gap-1">
          <Users aria-hidden className="size-4" />
          {pluralize(guests, "guest")}
        </li>
      )}
    </ul>
  );
}

/** "Gulshan, Bangladesh" (the country is left out when the service doesn't give one). */
function placeLine(property: Property): string {
  return [property.location, property.country].filter(Boolean).join(", ");
}

function Price({ property, className }: { property: Property; className?: string }) {
  return (
    <p className={className}>
      <span className="text-base font-semibold">{formatPrice(property.price)}</span>
      <span className="text-sm text-muted-foreground"> / night</span>
    </p>
  );
}

/** Vertical card: Row View and Slider View. */
export function PropertyTile({ property, className }: { property: Property; className?: string }) {
  return (
    <article className={cn("group flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-xs", className)}>
      <div className="relative aspect-4/3 overflow-hidden bg-muted">
        <PropertyImage property={property} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" />
        <span className="absolute top-2 left-2 rounded-full bg-background/90 px-2 py-0.5 text-xs font-medium shadow-xs">
          {property.type}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-semibold">{property.title}</h3>
          <Rating property={property} />
        </div>
        <p className="flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin aria-hidden className="size-3.5" />
          {placeLine(property)}
        </p>
        <Facts property={property} />
        <Price property={property} className="mt-auto pt-1" />
      </div>
    </article>
  );
}

/** Horizontal row: List View — image beside the details. */
export function PropertyListItem({ property }: { property: Property }) {
  return (
    <article className="group flex overflow-hidden rounded-xl border bg-card shadow-xs">
      <div className="relative min-h-32 w-32 shrink-0 self-stretch overflow-hidden bg-muted @md:w-48 @3xl:w-64">
        <PropertyImage property={property} sizes="(min-width: 768px) 256px, 128px" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-3 @md:p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-primary">{property.type}</p>
            <h3 className="line-clamp-2 font-semibold @md:text-lg">{property.title}</h3>
          </div>
          <Rating property={property} />
        </div>
        <p className="flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin aria-hidden className="size-3.5" />
          {placeLine(property)}
        </p>
        <Facts property={property} />
        <Price property={property} className="mt-auto pt-1 @md:text-right" />
      </div>
    </article>
  );
}