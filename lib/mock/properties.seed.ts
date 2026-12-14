import type { Property } from "@/lib/types/property";

type Seed = Omit<Property, "image">;

/** Seeded mock data: 30 properties across 6 locations (5 each). Prices are USD per night. */
const SEED: Seed[] = [
  { id: "p01", title: "Sea Breeze Villa", location: "Cox's Bazar", country: "Bangladesh", type: "Villa", price: 145, rating: 4.8, reviewCount: 212, bedrooms: 4, guests: 8 },
  { id: "p02", title: "Inani Beach House", location: "Cox's Bazar", country: "Bangladesh", type: "Beach House", price: 98, rating: 4.6, reviewCount: 134, bedrooms: 3, guests: 6 },
  { id: "p03", title: "Marine Drive Studio", location: "Cox's Bazar", country: "Bangladesh", type: "Apartment", price: 42, rating: 4.2, reviewCount: 88, bedrooms: 1, guests: 2 },
  { id: "p04", title: "Sunset Dune Resort", location: "Cox's Bazar", country: "Bangladesh", type: "Resort", price: 210, rating: 4.9, reviewCount: 401, bedrooms: 2, guests: 4 },
  { id: "p05", title: "Laboni Point Loft", location: "Cox's Bazar", country: "Bangladesh", type: "Loft", price: 64, rating: 4.0, reviewCount: 57, bedrooms: 1, guests: 3 },

  { id: "p06", title: "Gulshan Skyline Apartment", location: "Dhaka", country: "Bangladesh", type: "Apartment", price: 85, rating: 4.5, reviewCount: 176, bedrooms: 2, guests: 4 },
  { id: "p07", title: "Banani Garden Loft", location: "Dhaka", country: "Bangladesh", type: "Loft", price: 72, rating: 4.3, reviewCount: 93, bedrooms: 1, guests: 2 },
  { id: "p08", title: "Dhanmondi Lakeside Home", location: "Dhaka", country: "Bangladesh", type: "Cottage", price: 110, rating: 4.7, reviewCount: 148, bedrooms: 3, guests: 6 },
  { id: "p09", title: "Old Dhaka Heritage Stay", location: "Dhaka", country: "Bangladesh", type: "Villa", price: 58, rating: 4.1, reviewCount: 64, bedrooms: 2, guests: 5 },
  { id: "p10", title: "Uttara Business Suite", location: "Dhaka", country: "Bangladesh", type: "Apartment", price: 49, rating: 3.9, reviewCount: 41, bedrooms: 1, guests: 2 },

  { id: "p11", title: "Tea Garden Cottage", location: "Sylhet", country: "Bangladesh", type: "Cottage", price: 76, rating: 4.8, reviewCount: 189, bedrooms: 2, guests: 4 },
  { id: "p12", title: "Jaflong Riverside Villa", location: "Sylhet", country: "Bangladesh", type: "Villa", price: 132, rating: 4.6, reviewCount: 102, bedrooms: 4, guests: 9 },
  { id: "p13", title: "Ratargul Forest Lodge", location: "Sylhet", country: "Bangladesh", type: "Resort", price: 164, rating: 4.9, reviewCount: 255, bedrooms: 3, guests: 6 },
  { id: "p14", title: "Zindabazar City Flat", location: "Sylhet", country: "Bangladesh", type: "Apartment", price: 38, rating: 4.0, reviewCount: 47, bedrooms: 1, guests: 3 },
  { id: "p15", title: "Hillside Tea Loft", location: "Sylhet", country: "Bangladesh", type: "Loft", price: 59, rating: 4.4, reviewCount: 71, bedrooms: 1, guests: 2 },

  { id: "p16", title: "Ubud Jungle Villa", location: "Bali", country: "Indonesia", type: "Villa", price: 189, rating: 4.9, reviewCount: 512, bedrooms: 3, guests: 6 },
  { id: "p17", title: "Seminyak Pool Apartment", location: "Bali", country: "Indonesia", type: "Apartment", price: 96, rating: 4.5, reviewCount: 230, bedrooms: 2, guests: 4 },
  { id: "p18", title: "Canggu Surf Cottage", location: "Bali", country: "Indonesia", type: "Cottage", price: 67, rating: 4.3, reviewCount: 118, bedrooms: 1, guests: 2 },
  { id: "p19", title: "Uluwatu Cliff Resort", location: "Bali", country: "Indonesia", type: "Resort", price: 275, rating: 4.8, reviewCount: 389, bedrooms: 2, guests: 4 },
  { id: "p20", title: "Sanur Beach House", location: "Bali", country: "Indonesia", type: "Beach House", price: 154, rating: 4.6, reviewCount: 167, bedrooms: 4, guests: 8 },

  { id: "p21", title: "Alfama Rooftop Loft", location: "Lisbon", country: "Portugal", type: "Loft", price: 118, rating: 4.7, reviewCount: 301, bedrooms: 1, guests: 2 },
  { id: "p22", title: "Belém Riverside Apartment", location: "Lisbon", country: "Portugal", type: "Apartment", price: 104, rating: 4.4, reviewCount: 142, bedrooms: 2, guests: 4 },
  { id: "p23", title: "Sintra Hills Villa", location: "Lisbon", country: "Portugal", type: "Villa", price: 238, rating: 4.9, reviewCount: 96, bedrooms: 5, guests: 10 },
  { id: "p24", title: "Cascais Beach House", location: "Lisbon", country: "Portugal", type: "Beach House", price: 199, rating: 4.6, reviewCount: 121, bedrooms: 3, guests: 7 },
  { id: "p25", title: "Bairro Alto Studio", location: "Lisbon", country: "Portugal", type: "Apartment", price: 79, rating: 4.1, reviewCount: 208, bedrooms: 1, guests: 2 },

  { id: "p26", title: "Gion Machiya House", location: "Kyoto", country: "Japan", type: "Cottage", price: 172, rating: 4.9, reviewCount: 344, bedrooms: 2, guests: 5 },
  { id: "p27", title: "Arashiyama Bamboo Retreat", location: "Kyoto", country: "Japan", type: "Resort", price: 260, rating: 4.8, reviewCount: 187, bedrooms: 2, guests: 4 },
  { id: "p28", title: "Kawaramachi Smart Loft", location: "Kyoto", country: "Japan", type: "Loft", price: 88, rating: 4.2, reviewCount: 129, bedrooms: 1, guests: 2 },
  { id: "p29", title: "Higashiyama Garden Villa", location: "Kyoto", country: "Japan", type: "Villa", price: 315, rating: 4.7, reviewCount: 73, bedrooms: 4, guests: 8 },
  { id: "p30", title: "Kyoto Station Apartment", location: "Kyoto", country: "Japan", type: "Apartment", price: 69, rating: 4.0, reviewCount: 256, bedrooms: 1, guests: 3 },
];

export function propertyImagePath(id: string): string {
  return `/api/properties/${id}/image`;
}

/** Every property's image is served by the mock backend itself (no third-party image hosts). */
export const PROPERTIES: readonly Property[] = SEED.map((seed) => ({ ...seed, image: propertyImagePath(seed.id) }));