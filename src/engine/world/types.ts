export type PlaceId = "cabin" | "tokyo" | "library" | "camp" | "train" | "space" | "damascus" | "coast";
export type Season = "spring" | "summer" | "autumn" | "winter";
export type Weather = "clear" | "cloudy" | "rain" | "storm" | "snow" | "fog";
export type WorldState = { place: PlaceId; hour: number; season: Season; weather: Weather; windowOpen: boolean; fire: boolean; lamps: number; people: number; cam: number };
