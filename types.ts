export interface WeatherData {
  current: { temp: number; weatherCode: number };
  daily: Array<{ date: string; maxTemp: number; minTemp: number; weatherCode: number }>;
  sunrise: Date;
  sunset: Date;
}

export interface TubeStatus {
  line: string;
  status: string;
  severity: number;
}

export interface BusArrival {
  lineName: string;
  destination: string;
  timeToStation: number;
}

export interface NewsItem {
  title: string;
  pubDate: string;
}

export interface CalendarEvent {
  title: string;
  start: string;
  end: string;
  allDay: boolean;
}

export interface CommuteEstimate {
  duration: number | null;
}

export interface UserSettings {
  homePostcode: string;
  workPostcodeMe: string;
  dest2Name: string;
  dest2Postcode: string;
}

export interface AppState {
  weather: WeatherData | null;
  tube: TubeStatus | null;
  bus: BusArrival[];
  commuteMe: CommuteEstimate | null;
  commutePartner: CommuteEstimate | null;
  news: NewsItem[];
  isDaytime: boolean;
  loading: boolean;
  syncSuccess: boolean;
  error: string | null;
  lastUpdated: Date;
}
