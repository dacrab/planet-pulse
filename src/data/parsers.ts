function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function numeric(value: unknown): number | undefined {
  if (typeof value === 'number') return finiteNumber(value);
  if (typeof value !== 'string' || value.trim() === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function requireRecord(value: unknown, label: string): Record<string, unknown> {
  if (!isRecord(value)) throw new Error(`Unexpected ${label} response`);
  return value;
}

/* -------------------------------------------------------------------------- */
/* Earthquakes — USGS                                                          */
/* -------------------------------------------------------------------------- */

interface QuakeRecord {
  id: string;
  magnitude: number | null;
  place: string | null;
  time: number;
  url: string | undefined;
  lat: number;
  lon: number;
  depth: number;
}

export function parseEarthquakes(payload: unknown): QuakeRecord[] {
  const data = requireRecord(payload, 'USGS');
  const features = data['features'];
  if (!Array.isArray(features)) throw new Error('Unexpected USGS response');

  const records: QuakeRecord[] = [];
  for (const feature of features) {
    if (!isRecord(feature)) continue;

    const id = optionalString(feature['id']);
    const properties = feature['properties'];
    const geometry = feature['geometry'];
    if (!id || !isRecord(properties) || !isRecord(geometry)) continue;

    const time = finiteNumber(properties['time']);
    const coordinates = geometry['coordinates'];
    if (time === undefined || !Array.isArray(coordinates)) continue;

    const lon = finiteNumber(coordinates[0]);
    const lat = finiteNumber(coordinates[1]);
    const depth = finiteNumber(coordinates[2]);
    if (lon === undefined || lat === undefined || depth === undefined) continue;

    const rawMag = properties['mag'];
    const magnitude =
      typeof rawMag === 'number' && Number.isFinite(rawMag) ? rawMag : null;

    records.push({
      id,
      magnitude,
      place: optionalString(properties['place']) ?? null,
      time,
      url: optionalString(properties['url']),
      lat,
      lon,
      depth,
    });
  }

  return records;
}

/* -------------------------------------------------------------------------- */
/* News — ok.surf / Google News                                                */
/* -------------------------------------------------------------------------- */

interface NewsRecord {
  title: string;
  link: string | undefined;
  source: string | undefined;
  og: string | undefined;
}

export function parseNewsFeed(payload: unknown): Record<string, NewsRecord[]> {
  const data = requireRecord(payload, 'news feed');
  const sections: Record<string, NewsRecord[]> = {};

  for (const [section, items] of Object.entries(data)) {
    if (!Array.isArray(items)) continue;

    const records: NewsRecord[] = [];
    for (const item of items) {
      if (!isRecord(item)) continue;

      const title = optionalString(item['title']);
      if (!title) continue;

      records.push({
        title,
        link: optionalString(item['link']),
        source: optionalString(item['source']),
        og: optionalString(item['og']),
      });
    }
    sections[section] = records;
  }

  return sections;
}

/* -------------------------------------------------------------------------- */
/* Space — Where the ISS at?                                                   */
/* -------------------------------------------------------------------------- */

interface IssRecord {
  latitude: number;
  longitude: number;
  altitude: number;
  velocity: number;
  visibility: string;
  footprint: number;
  timestamp: number;
}

export function parseIss(payload: unknown): IssRecord {
  const data = requireRecord(payload, 'ISS');
  const latitude = finiteNumber(data['latitude']);
  const longitude = finiteNumber(data['longitude']);
  const altitude = finiteNumber(data['altitude']);
  const velocity = finiteNumber(data['velocity']);
  const visibility = optionalString(data['visibility']);
  const footprint = finiteNumber(data['footprint']);
  const timestamp = finiteNumber(data['timestamp']);

  if (
    latitude === undefined ||
    longitude === undefined ||
    altitude === undefined ||
    velocity === undefined ||
    visibility === undefined ||
    footprint === undefined ||
    timestamp === undefined
  ) {
    throw new Error('Unexpected ISS response');
  }

  return {
    latitude,
    longitude,
    altitude,
    velocity,
    visibility,
    footprint,
    timestamp,
  };
}

/* -------------------------------------------------------------------------- */
/* Weather — Open-Meteo                                                        */
/* -------------------------------------------------------------------------- */

interface WeatherCurrent {
  time: string;
  temperature: number;
  weatherCode: number;
  windSpeed: number;
  isDay: boolean;
}

export function parseWeather(
  payload: unknown
): Array<WeatherCurrent | null> {
  const rows = Array.isArray(payload)
    ? payload
    : isRecord(payload)
      ? [payload]
      : null;
  if (!rows) throw new Error('Unexpected weather response');

  return rows.map((entry): WeatherCurrent | null => {
    if (!isRecord(entry)) return null;

    const current = entry['current'];
    if (!isRecord(current)) return null;

    const time = optionalString(current['time']);
    const temperature = finiteNumber(current['temperature_2m']);
    const weatherCode = finiteNumber(current['weather_code']);
    const windSpeed = finiteNumber(current['wind_speed_10m']);
    const isDayRaw = current['is_day'];
    if (
      time === undefined ||
      temperature === undefined ||
      weatherCode === undefined ||
      windSpeed === undefined ||
      (isDayRaw !== 0 && isDayRaw !== 1)
    ) {
      return null;
    }

    return {
      time,
      temperature,
      weatherCode,
      windSpeed,
      isDay: isDayRaw === 1,
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Crypto — Binance public market data                                         */
/* -------------------------------------------------------------------------- */

interface BinanceTickerRecord {
  symbol: string;
  lastPrice: number;
  priceChangePercent: number;
  highPrice: number;
  lowPrice: number;
  quoteVolume: number;
}

export function parseBinanceTickers(
  payload: unknown
): BinanceTickerRecord[] {
  if (!Array.isArray(payload)) throw new Error('Unexpected Binance response');

  const records: BinanceTickerRecord[] = [];
  for (const row of payload) {
    if (!isRecord(row)) continue;

    const symbol = optionalString(row['symbol']);
    const lastPrice = numeric(row['lastPrice']);
    const priceChangePercent = numeric(row['priceChangePercent']);
    const highPrice = numeric(row['highPrice']);
    const lowPrice = numeric(row['lowPrice']);
    const quoteVolume = numeric(row['quoteVolume']);
    if (
      !symbol ||
      lastPrice === undefined ||
      priceChangePercent === undefined ||
      highPrice === undefined ||
      lowPrice === undefined ||
      quoteVolume === undefined
    ) {
      continue;
    }

    records.push({
      symbol,
      lastPrice,
      priceChangePercent,
      highPrice,
      lowPrice,
      quoteVolume,
    });
  }

  return records;
}

/* -------------------------------------------------------------------------- */
/* Sports — TheSportsDB                                                        */
/* -------------------------------------------------------------------------- */

interface SportsRecord {
  id: string;
  event: string;
  homeTeam: string | undefined;
  awayTeam: string | undefined;
  league: string | undefined;
  timestamp: string | undefined;
  venue: string | undefined;
  round: string | undefined;
}

export function parseSports(payload: unknown): SportsRecord[] {
  const data = requireRecord(payload, 'TheSportsDB');
  const events = data['events'];
  if (events === undefined || events === null) return [];
  if (!Array.isArray(events)) throw new Error('Unexpected TheSportsDB response');

  const records: SportsRecord[] = [];
  for (const item of events) {
    if (!isRecord(item)) continue;

    const id = optionalString(item['idEvent']);
    const event = optionalString(item['strEvent']);
    if (!id || !event) continue;

    records.push({
      id,
      event,
      homeTeam: optionalString(item['strHomeTeam']),
      awayTeam: optionalString(item['strAwayTeam']),
      league: optionalString(item['strLeague']),
      timestamp: optionalString(item['strTimestamp']),
      venue: optionalString(item['strVenue']),
      round: optionalString(item['intRound']),
    });
  }

  return records;
}
