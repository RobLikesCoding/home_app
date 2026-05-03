export const WMO_MAP: Record<number, { text: string; icon: string }> = {
  0:  { text: 'Clear',    icon: 'sunny' },
  1:  { text: 'Clear',    icon: 'sunny' },
  2:  { text: 'Cloudy',   icon: 'partly_cloudy_day' },
  3:  { text: 'Overcast', icon: 'cloud' },
  45: { text: 'Fog',      icon: 'foggy' },
  48: { text: 'Fog',      icon: 'foggy' },
  51: { text: 'Drizzle',  icon: 'rainy' },
  53: { text: 'Drizzle',  icon: 'rainy' },
  55: { text: 'Drizzle',  icon: 'rainy' },
  61: { text: 'Rain',     icon: 'rainy' },
  63: { text: 'Rain',     icon: 'rainy' },
  65: { text: 'Rain',     icon: 'rainy' },
  71: { text: 'Snow',     icon: 'ac_unit' },
  73: { text: 'Snow',     icon: 'ac_unit' },
  75: { text: 'Snow',     icon: 'ac_unit' },
  80: { text: 'Showers',  icon: 'rainy' },
  81: { text: 'Showers',  icon: 'rainy' },
  95: { text: 'Storm',    icon: 'thunderstorm' },
  96: { text: 'Storm',    icon: 'thunderstorm' },
  99: { text: 'Storm',    icon: 'thunderstorm' },
};

export const TFL_VICTORIA_ENDPOINT = 'https://api.tfl.gov.uk/Line/victoria/Status';
export const TFL_BUS_ENDPOINT      = 'https://api.tfl.gov.uk/StopPoint/490014169W/Arrivals';
export const TFL_JOURNEY_BASE      = 'https://api.tfl.gov.uk/Journey/JourneyResults';
export const POSTCODES_IO          = 'https://api.postcodes.io/postcodes';
export const BBC_RSS_JSON          = 'https://api.rss2json.com/v1/api.json?rss_url=http://feeds.bbci.co.uk/news/uk/rss.xml';
