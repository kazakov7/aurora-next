export interface TravelChatCard {
  kind: 'hotel' | 'tour' | 'destination';
  id: string;
  name: string;
  city?: string;
  country?: string;
  nightlyPrice?: number;
  price?: number;
  currency?: string;
  image?: string;
  description?: string;
  address?: string;
  maxGuests?: number;
  start?: string;
  end?: string;
  remainingSeats?: number;
  destinationId?: string;
  testListing?: boolean;
  rating?: number;
  bedrooms?: number;
  amenities?: string[];
  departureCity?: string;
  departureCountry?: string;
}

export interface TravelChatSearch {
  kind: TravelChatCard['kind'];
  destinationId?: string;
  listingId?: string;
  city?: string;
  country?: string;
  query?: string;
  allCities?: boolean;
  page?: number;
  limit?: number;
  guests?: number;
  minPrice?: number;
  maxPrice?: number;
  sort?: 'price_asc' | 'price_desc' | 'rating' | 'popular' | 'newest' | 'date';
  sortByPrice?: 'asc' | 'desc';
  amenities?: string[];
  bedrooms?: number;
  checkIn?: string;
  checkOut?: string;
  startDate?: string;
  endDate?: string;
}

export interface TravelChatContext {
  searches: TravelChatSearch[];
  references: { kind: TravelChatCard['kind']; id: string }[];
}

export interface TravelChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface TravelChatMessage extends TravelChatTurn {
  cards?: TravelChatCard[];
  hotelCity?: string | null;
  interrupted?: boolean;
  context?: TravelChatContext;
}

export interface TravelChatReply {
  message: string;
  cards?: TravelChatCard[];
  hotelCity?: string | null;
  context?: TravelChatContext;
}

export type TravelChatCatalog = Omit<TravelChatReply, 'message'>;

export interface TravelChatInput {
  message: string;
  history: TravelChatTurn[];
  hotelCity?: string | null;
  locale: string;
  context?: TravelChatContext;
  timeZone?: string;
}

export type TravelChatPhase = 'checking' | 'searching' | 'answering';

export type TravelChatErrorCode =
  | 'AI_BUSY'
  | 'AI_TIMEOUT'
  | 'AI_CONFIGURATION'
  | 'AI_AUTHENTICATION'
  | 'AI_CATALOG_UNAVAILABLE'
  | 'AI_INTERRUPTED'
  | 'AI_UNAVAILABLE';
