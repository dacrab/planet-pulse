import { describe, expect, it } from 'vitest';
import {
  parseBinanceTickers,
  parseEarthquakes,
  parseIss,
  parseNewsFeed,
  parseSports,
  parseWeather,
} from '../src/data/parsers';

describe('parseEarthquakes', () => {
  it('keeps valid features and skips malformed ones', () => {
    const records = parseEarthquakes({
      features: [
        {
          id: 'q1',
          properties: {
            mag: 4.2,
            place: 'Somewhere',
            time: 1000,
            url: 'https://example.test/q1',
          },
          geometry: { coordinates: [10, 20, 5] },
        },
        {
          id: 'q2',
          properties: { mag: null, place: null, time: 2000 },
          geometry: { coordinates: [-10, -20, 30] },
        },
        null,
        { id: 'missing-properties' },
        {
          id: 'missing-time',
          properties: { mag: 3, place: 'X' },
          geometry: { coordinates: [0, 0, 0] },
        },
        {
          id: 'bad-coordinates',
          properties: { mag: 3, place: 'X', time: 3000 },
          geometry: { coordinates: [0, 'nope', 0] },
        },
      ],
    });

    expect(records).toHaveLength(2);
    expect(records[0]).toEqual({
      id: 'q1',
      magnitude: 4.2,
      place: 'Somewhere',
      time: 1000,
      url: 'https://example.test/q1',
      lat: 20,
      lon: 10,
      depth: 5,
    });
    expect(records[1]?.magnitude).toBeNull();
    expect(records[1]?.place).toBeNull();
    expect(records[1]?.url).toBeUndefined();
  });

  it('rejects a non-USGS payload', () => {
    expect(() => parseEarthquakes(null)).toThrow('Unexpected USGS response');
    expect(() => parseEarthquakes({ features: 'nope' })).toThrow(
      'Unexpected USGS response'
    );
  });
});

describe('parseNewsFeed', () => {
  it('validates sections and items', () => {
    const sections = parseNewsFeed({
      World: [
        {
          title: 'First',
          link: 'https://example.test/1',
          source: 'BBC',
          og: 'https://example.test/img.png',
        },
        { title: '' },
        null,
        { title: 'Second' },
      ],
      Sports: 'not an array',
      Tech: [{ title: 'Third', source: 42 }],
    });

    expect(Object.keys(sections)).toEqual(['World', 'Tech']);
    expect(sections['World']).toHaveLength(2);
    expect(sections['World']?.[0]).toEqual({
      title: 'First',
      link: 'https://example.test/1',
      source: 'BBC',
      og: 'https://example.test/img.png',
    });
    expect(sections['World']?.[1]).toEqual({
      title: 'Second',
      link: undefined,
      source: undefined,
      og: undefined,
    });
    expect(sections['Tech']?.[0]?.source).toBeUndefined();
  });

  it('rejects a non-object payload', () => {
    expect(() => parseNewsFeed([])).toThrow('Unexpected news feed response');
  });
});

describe('parseIss', () => {
  const valid = {
    latitude: 1.5,
    longitude: -2.5,
    altitude: 420,
    velocity: 27600,
    visibility: 'daylight',
    footprint: 4500,
    timestamp: 1700000000,
  };

  it('parses a valid ISS response', () => {
    expect(parseIss(valid)).toEqual(valid);
  });

  it('rejects malformed responses', () => {
    expect(() => parseIss({ ...valid, altitude: 'high' })).toThrow(
      'Unexpected ISS response'
    );
    expect(() => parseIss({ ...valid, visibility: 3 })).toThrow(
      'Unexpected ISS response'
    );
    expect(() => parseIss('nope')).toThrow('Unexpected ISS response');
  });
});

describe('parseWeather', () => {
  it('preserves row positions and nulls invalid entries', () => {
    const currents = parseWeather([
      {
        current: {
          time: '2026-01-01T12:00',
          temperature_2m: 21.5,
          weather_code: 2,
          wind_speed_10m: 10,
          is_day: 1,
        },
      },
      { current: { time: 'bad' } },
      null,
      {
        current: {
          time: '2026-01-01T12:00',
          temperature_2m: 5,
          weather_code: 61,
          wind_speed_10m: 3,
          is_day: 0,
        },
      },
      {
        current: {
          time: '2026-01-01T12:00',
          temperature_2m: 5,
          weather_code: 61,
          wind_speed_10m: 3,
        },
      },
    ]);

    expect(currents).toHaveLength(5);
    expect(currents[0]).toEqual({
      time: '2026-01-01T12:00',
      temperature: 21.5,
      weatherCode: 2,
      windSpeed: 10,
      isDay: true,
    });
    expect(currents[1]).toBeNull();
    expect(currents[2]).toBeNull();
    expect(currents[3]?.isDay).toBe(false);
    expect(currents[4]).toBeNull();
  });

  it('accepts a single object response', () => {
    const currents = parseWeather({
      current: {
        time: '2026-01-01T12:00',
        temperature_2m: 5,
        weather_code: 61,
        wind_speed_10m: 3,
        is_day: 0,
      },
    });
    expect(currents).toHaveLength(1);
    expect(currents[0]?.temperature).toBe(5);
  });

  it('rejects a non-object payload', () => {
    expect(() => parseWeather('nope')).toThrow(
      'Unexpected weather response'
    );
  });
});

describe('parseBinanceTickers', () => {
  it('converts numeric fields and skips invalid rows', () => {
    const tickers = parseBinanceTickers([
      {
        symbol: 'BTCUSDT',
        lastPrice: '50000',
        priceChangePercent: '-2.5',
        highPrice: '51000',
        lowPrice: '48000',
        quoteVolume: '1000000',
      },
      {
        symbol: 'ETHUSDT',
        lastPrice: 3000,
        priceChangePercent: 1.25,
        highPrice: 3100,
        lowPrice: 2900,
        quoteVolume: 500000,
      },
      { symbol: 'BADUSDT', lastPrice: 'nope' },
      null,
    ]);

    expect(tickers).toHaveLength(2);
    expect(tickers[0]).toEqual({
      symbol: 'BTCUSDT',
      lastPrice: 50000,
      priceChangePercent: -2.5,
      highPrice: 51000,
      lowPrice: 48000,
      quoteVolume: 1000000,
    });
    expect(tickers[1]?.lastPrice).toBe(3000);
  });

  it('rejects a non-array payload', () => {
    expect(() => parseBinanceTickers({})).toThrow(
      'Unexpected Binance response'
    );
  });
});

describe('parseSports', () => {
  it('parses valid events and skips incomplete ones', () => {
    const records = parseSports({
      events: [
        {
          idEvent: '1',
          strEvent: 'A vs B',
          strHomeTeam: 'A',
          strAwayTeam: 'B',
          strLeague: 'League',
          strTimestamp: '2026-01-01T12:00:00',
          strVenue: 'Stadium',
          intRound: '1',
        },
        { idEvent: '2', strEvent: 'C vs D' },
        { idEvent: '3' },
        null,
      ],
    });

    expect(records).toHaveLength(2);
    expect(records[0]).toEqual({
      id: '1',
      event: 'A vs B',
      homeTeam: 'A',
      awayTeam: 'B',
      league: 'League',
      timestamp: '2026-01-01T12:00:00',
      venue: 'Stadium',
      round: '1',
    });
    expect(records[1]?.venue).toBeUndefined();
  });

  it('handles missing events and rejects malformed payloads', () => {
    expect(parseSports({ events: null })).toEqual([]);
    expect(parseSports({})).toEqual([]);
    expect(() => parseSports({ events: 'nope' })).toThrow(
      'Unexpected TheSportsDB response'
    );
    expect(() => parseSports([])).toThrow('Unexpected TheSportsDB response');
  });
});
