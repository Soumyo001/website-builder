import type { Property } from "@/lib/types/property";

/** `photo` is the Unsplash photo id; it becomes the full `image` URL below. */
type Seed = Omit<Property, "image"> & { photo: string };

/** Seeded mock data: 30 properties across 6 locations (5 each). Prices are USD per night. */
const SEED: Seed[] = [
  { id: "p01", photo: "1580587771525-78b9dba3b914", title: "Sea Breeze Villa", location: "Cox's Bazar", country: "Bangladesh", type: "Villa", price: 145, rating: 4.8, reviewCount: 212, bedrooms: 4, guests: 8 },
  { id: "p02", photo: "1499793983690-e29da59ef1c2", title: "Inani Beach House", location: "Cox's Bazar", country: "Bangladesh", type: "Beach House", price: 98, rating: 4.6, reviewCount: 134, bedrooms: 3, guests: 6 },
  { id: "p03", photo: "1522708323590-d24dbb6b0267", title: "Marine Drive Studio", location: "Cox's Bazar", country: "Bangladesh", type: "Apartment", price: 42, rating: 4.2, reviewCount: 88, bedrooms: 1, guests: 2 },
  { id: "p04", photo: "1520250497591-112f2f40a3f4", title: "Sunset Dune Resort", location: "Cox's Bazar", country: "Bangladesh", type: "Resort", price: 210, rating: 4.9, reviewCount: 401, bedrooms: 2, guests: 4 },
  { id: "p05", photo: "1505873242700-f289a29e1e0f", title: "Laboni Point Loft", location: "Cox's Bazar", country: "Bangladesh", type: "Loft", price: 64, rating: 4.0, reviewCount: 57, bedrooms: 1, guests: 3 },

  { id: "p06", photo: "1502672260266-1c1ef2d93688", title: "Gulshan Skyline Apartment", location: "Dhaka", country: "Bangladesh", type: "Apartment", price: 85, rating: 4.5, reviewCount: 176, bedrooms: 2, guests: 4 },
  { id: "p07", photo: "1611048267451-e6ed903d4a38", title: "Banani Garden Loft", location: "Dhaka", country: "Bangladesh", type: "Loft", price: 72, rating: 4.3, reviewCount: 93, bedrooms: 1, guests: 2 },
  { id: "p08", photo: "1598228723793-52759bba239c", title: "Dhanmondi Lakeside Home", location: "Dhaka", country: "Bangladesh", type: "Cottage", price: 110, rating: 4.7, reviewCount: 148, bedrooms: 3, guests: 6 },
  { id: "p09", photo: "1512917774080-9991f1c4c750", title: "Old Dhaka Heritage Stay", location: "Dhaka", country: "Bangladesh", type: "Villa", price: 58, rating: 4.1, reviewCount: 64, bedrooms: 2, guests: 5 },
  { id: "p10", photo: "1560448204-e02f11c3d0e2", title: "Uttara Business Suite", location: "Dhaka", country: "Bangladesh", type: "Apartment", price: 49, rating: 3.9, reviewCount: 41, bedrooms: 1, guests: 2 },

  { id: "p11", photo: "1588880331179-bc9b93a8cb5e", title: "Tea Garden Cottage", location: "Sylhet", country: "Bangladesh", type: "Cottage", price: 76, rating: 4.8, reviewCount: 189, bedrooms: 2, guests: 4 },
  { id: "p12", photo: "1613977257365-aaae5a9817ff", title: "Jaflong Riverside Villa", location: "Sylhet", country: "Bangladesh", type: "Villa", price: 132, rating: 4.6, reviewCount: 102, bedrooms: 4, guests: 9 },
  { id: "p13", photo: "1584132967334-10e028bd69f7", title: "Ratargul Forest Lodge", location: "Sylhet", country: "Bangladesh", type: "Resort", price: 164, rating: 4.9, reviewCount: 255, bedrooms: 3, guests: 6 },
  { id: "p14", photo: "1583847268964-b28dc8f51f92", title: "Zindabazar City Flat", location: "Sylhet", country: "Bangladesh", type: "Apartment", price: 38, rating: 4.0, reviewCount: 47, bedrooms: 1, guests: 3 },
  { id: "p15", photo: "1600376646622-dab45268282b", title: "Hillside Tea Loft", location: "Sylhet", country: "Bangladesh", type: "Loft", price: 59, rating: 4.4, reviewCount: 71, bedrooms: 1, guests: 2 },

  { id: "p16", photo: "1600596542815-ffad4c1539a9", title: "Ubud Jungle Villa", location: "Bali", country: "Indonesia", type: "Villa", price: 189, rating: 4.9, reviewCount: 512, bedrooms: 3, guests: 6 },
  { id: "p17", photo: "1564078516393-cf04bd966897", title: "Seminyak Pool Apartment", location: "Bali", country: "Indonesia", type: "Apartment", price: 96, rating: 4.5, reviewCount: 230, bedrooms: 2, guests: 4 },
  { id: "p18", photo: "1570127828934-c60aa3e1e5af", title: "Canggu Surf Cottage", location: "Bali", country: "Indonesia", type: "Cottage", price: 67, rating: 4.3, reviewCount: 118, bedrooms: 1, guests: 2 },
  { id: "p19", photo: "1540541338287-41700207dee6", title: "Uluwatu Cliff Resort", location: "Bali", country: "Indonesia", type: "Resort", price: 275, rating: 4.8, reviewCount: 389, bedrooms: 2, guests: 4 },
  { id: "p20", photo: "1528913775512-624d24b27b96", title: "Sanur Beach House", location: "Bali", country: "Indonesia", type: "Beach House", price: 154, rating: 4.6, reviewCount: 167, bedrooms: 4, guests: 8 },

  { id: "p21", photo: "1617817643768-8855fc457e3a", title: "Alfama Rooftop Loft", location: "Lisbon", country: "Portugal", type: "Loft", price: 118, rating: 4.7, reviewCount: 301, bedrooms: 1, guests: 2 },
  { id: "p22", photo: "1484154218962-a197022b5858", title: "Belém Riverside Apartment", location: "Lisbon", country: "Portugal", type: "Apartment", price: 104, rating: 4.4, reviewCount: 142, bedrooms: 2, guests: 4 },
  { id: "p23", photo: "1613490493576-7fde63acd811", title: "Sintra Hills Villa", location: "Lisbon", country: "Portugal", type: "Villa", price: 238, rating: 4.9, reviewCount: 96, bedrooms: 5, guests: 10 },
  { id: "p24", photo: "1517541866997-ea18e32ea9e9", title: "Cascais Beach House", location: "Lisbon", country: "Portugal", type: "Beach House", price: 199, rating: 4.6, reviewCount: 121, bedrooms: 3, guests: 7 },
  { id: "p25", photo: "1628592102751-ba83b0314276", title: "Bairro Alto Studio", location: "Lisbon", country: "Portugal", type: "Apartment", price: 79, rating: 4.1, reviewCount: 208, bedrooms: 1, guests: 2 },

  { id: "p26", photo: "1480074568708-e7b720bb3f09", title: "Gion Machiya House", location: "Kyoto", country: "Japan", type: "Cottage", price: 172, rating: 4.9, reviewCount: 344, bedrooms: 2, guests: 5 },
  { id: "p27", photo: "1445019980597-93fa8acb246c", title: "Arashiyama Bamboo Retreat", location: "Kyoto", country: "Japan", type: "Resort", price: 260, rating: 4.8, reviewCount: 187, bedrooms: 2, guests: 4 },
  { id: "p28", photo: "1543589365-3cc63c87243f", title: "Kawaramachi Smart Loft", location: "Kyoto", country: "Japan", type: "Loft", price: 88, rating: 4.2, reviewCount: 129, bedrooms: 1, guests: 2 },
  { id: "p29", photo: "1564013799919-ab600027ffc6", title: "Higashiyama Garden Villa", location: "Kyoto", country: "Japan", type: "Villa", price: 315, rating: 4.7, reviewCount: 73, bedrooms: 4, guests: 8 },
  { id: "p30", photo: "1512918728675-ed5a9ecdebfd", title: "Kyoto Station Apartment", location: "Kyoto", country: "Japan", type: "Apartment", price: 69, rating: 4.0, reviewCount: 256, bedrooms: 1, guests: 3 },
];

/**
 * Real photos from Unsplash (free to use under the Unsplash License), loaded straight from
 * Unsplash's image CDN. That is a static image host, not an API: nothing is queried at runtime.
 * The CDN resizes and compresses for us: 800px wide covers a card at 2x pixel density.
 */
export function unsplashImageUrl(photoId: string, width = 800): string {
  return `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=${width}&q=75`;
}

export const PROPERTIES: readonly Property[] = SEED.map(({ photo, ...rest }) => ({
  ...rest,
  image: unsplashImageUrl(photo),
}));