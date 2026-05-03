import React, { useState, useEffect, useCallback, useRef } from 'react';
import Clock from './components/Clock';
import Card from './components/Card';
import SettingsModal from './components/SettingsModal';
import {
  WeatherData, TubeStatus, BusArrival, NewsItem, CalendarEvent,
  AppState, UserSettings, CommuteEstimate,
} from './types';
import {
  WMO_MAP, TFL_VICTORIA_ENDPOINT, TFL_BUS_ENDPOINT,
  TFL_JOURNEY_BASE, POSTCODES_IO, BBC_RSS_JSON,
} from './constants';

const tubePillClass = (severity: number) => {
  if (severity === 10) return 'tube-pill-green';
  if (severity >= 6)   return 'tube-pill-amber';
  return 'tube-pill-red';
};

const timeAgo = (dateStr: string): string => {
  const mins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
  if (mins < 60)   return `${mins}m ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)}h ago`;
  return `${Math.floor(mins / 1440)}d ago`;
};

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

const dayLabel = (d: Date, index: number): string => {
  if (index === 0) return 'Today';
  if (index === 1) return 'Tomorrow';
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};

const App: React.FC = () => {
  const [settings, setSettings] = useState<UserSettings | null>(() => {
    const saved = localStorage.getItem('commuter_settings');
    return saved ? JSON.parse(saved) : null;
  });
  const [showSettings, setShowSettings] = useState(false);
  const geoRef = useRef<{ lat: number; lng: number } | null>(null);

  const [state, setState] = useState<AppState>({
    weather: null, tube: null, bus: [], commuteMe: null, commutePartner: null,
    news: [], isDaytime: false, loading: true, syncSuccess: true, error: null,
    lastUpdated: new Date(),
  });

  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);

  const fetchCommute = async (from: string, to: string): Promise<CommuteEstimate> => {
    try {
      const res = await fetch(
        `${TFL_JOURNEY_BASE}/${encodeURIComponent(from)}/to/${encodeURIComponent(to)}` +
        `?mode=tube,bus,walking&walkingSpeed=Fast`,
      );
      const data = await res.json();
      return { duration: data.journeys?.[0]?.duration ?? null };
    } catch {
      return { duration: null };
    }
  };

  const fetchData = useCallback(async () => {
    if (!settings) return;
    try {
      if (!geoRef.current) {
        try {
          const r = await fetch(`${POSTCODES_IO}/${settings.homePostcode}`);
          const d = await r.json();
          geoRef.current = { lat: d.result.latitude, lng: d.result.longitude };
        } catch {
          geoRef.current = { lat: 51.5074, lng: -0.1278 };
        }
      }
      const { lat, lng } = geoRef.current;

      const wRes = await fetch(
        `https://api.open-meteo.com/v1/forecast` +
        `?latitude=${lat}&longitude=${lng}` +
        `&current=temperature_2m,weather_code` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset` +
        `&timezone=Europe%2FLondon`,
      );
      const w = await wRes.json();
      const now = new Date();
      const sr = new Date(w.daily.sunrise[0]);
      const ss = new Date(w.daily.sunset[0]);
      const isDay = now >= sr && now < ss;

      const weather: WeatherData = {
        sunrise: sr, sunset: ss,
        current: { temp: w.current.temperature_2m, weatherCode: w.current.weather_code },
        daily: w.daily.time.slice(1, 8).map((d: string, i: number) => ({
          date: new Date(d).toLocaleDateString('en-GB', { weekday: 'short' }),
          maxTemp:     w.daily.temperature_2m_max[i + 1],
          minTemp:     w.daily.temperature_2m_min[i + 1],
          weatherCode: w.daily.weather_code[i + 1],
        })),
      };

      const [tRes, bRes] = await Promise.all([
        fetch(TFL_VICTORIA_ENDPOINT),
        fetch(TFL_BUS_ENDPOINT),
      ]);
      const tj = await tRes.json();
      const bj = await bRes.json();

      const tube: TubeStatus = {
        status:   tj[0].lineStatuses[0].statusSeverityDescription,
        severity: tj[0].lineStatuses[0].statusSeverity,
        line: 'Victoria',
      };
      const bus: BusArrival[] = bj
        .filter((a: any) => a.lineName === '123')
        .sort((a: any, b: any) => a.timeToStation - b.timeToStation)
        .slice(0, 2)
        .map((a: any) => ({
          lineName: a.lineName,
          destination: a.destinationName,
          timeToStation: Math.floor(a.timeToStation / 60),
        }));

      const [commuteMe, commutePartner] = await Promise.all([
        fetchCommute(settings.homePostcode, settings.workPostcodeMe),
        fetchCommute(settings.homePostcode, settings.dest2Postcode),
      ]);

      const nRes = await fetch(BBC_RSS_JSON);
      const nd = await nRes.json();
      const news: NewsItem[] = (nd.items || []).slice(0, 6).map((i: any) => ({
        title: i.title,
        pubDate: i.pubDate,
      }));

      setState({
        weather, tube, bus, commuteMe, commutePartner, news,
        isDaytime: isDay, loading: false, syncSuccess: true, error: null,
        lastUpdated: new Date(),
      });
      document.documentElement.className = isDay ? 'theme-light' : '';
    } catch (e) {
      console.error(e);
      setState(prev => ({ ...prev, loading: false, syncSuccess: false }));
    }
  }, [settings]);

  const fetchCalendar = useCallback(async () => {
    try {
      const res = await fetch('/api/calendar');
      if (!res.ok) return;
      const data = await res.json();
      setCalendarEvents(data);
    } catch {
      // silently fail — calendar is supplementary
    }
  }, []);

  useEffect(() => { geoRef.current = null; }, [settings?.homePostcode]);

  useEffect(() => {
    if (settings) {
      fetchData();
      const id = setInterval(fetchData, 60000);
      return () => clearInterval(id);
    } else {
      setShowSettings(true);
    }
  }, [fetchData, settings]);

  useEffect(() => {
    if (!settings) return;
    fetchCalendar();
    const id = setInterval(fetchCalendar, 10 * 60 * 1000);
    return () => clearInterval(id);
  }, [fetchCalendar, settings]);

  const { weather, tube, bus, commuteMe, commutePartner, news } = state;

  // Build 7-day slots for the calendar
  const calendarDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    d.setHours(0, 0, 0, 0);
    return d;
  });

  const eventsForDay = (day: Date) => {
    const next = new Date(day);
    next.setDate(day.getDate() + 1);
    return calendarEvents.filter(e => {
      const start = new Date(e.start);
      return start >= day && start < next;
    });
  };

  return (
    <div className="main-grid">
      {showSettings && (
        <SettingsModal
          onSave={s => {
            localStorage.setItem('commuter_settings', JSON.stringify(s));
            setSettings(s);
            setShowSettings(false);
          }}
          onClose={() => setShowSettings(false)}
          initialSettings={settings}
        />
      )}

      {/* Header */}
      <header className="flex items-center justify-between px-1">
        <Clock />
        <div className="flex items-center gap-5">
          <button className="settings-btn" onClick={() => setShowSettings(true)} aria-label="Settings">
            <span className="material-symbols-outlined" style={{ fontSize: '1.3rem' }}>settings</span>
          </button>
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-2">
              <span className="card-label text-secondary">Sync</span>
              <span className={`sync-dot ${state.syncSuccess ? 'sync-ok' : 'sync-err'}`} />
            </div>
            <span className="card-label text-secondary" style={{ opacity: 0.5 }}>
              {state.lastUpdated.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
      </header>

      {/* Row 2 — Weather + Commute */}
      <div className="grid gap-4 min-h-0" style={{ gridTemplateColumns: '1fr 300px' }}>
        <Card title="7-Day Forecast" icon="thermostat">
          {weather ? (
            <div className="flex h-full items-center gap-8">
              <div className="flex flex-col items-center justify-center shrink-0 pr-8 h-full" style={{ borderRight: '1px solid var(--border)' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '5.5rem', lineHeight: 1 }}>
                  {WMO_MAP[weather.current.weatherCode]?.icon ?? 'cloud'}
                </span>
                <span style={{ fontSize: '4rem', fontWeight: 700, lineHeight: 1, marginTop: '10px' }}>
                  {Math.round(weather.current.temp)}°
                </span>
                <span className="card-label text-secondary" style={{ marginTop: '8px', letterSpacing: '0.14em' }}>
                  {WMO_MAP[weather.current.weatherCode]?.text ?? ''}
                </span>
              </div>
              <div className="flex-1 grid grid-cols-7 h-full" style={{ gap: '2px' }}>
                {weather.daily.map((d, i) => (
                  <div key={i} className="flex flex-col items-center justify-center gap-2">
                    <span className="card-label text-secondary">{d.date.toUpperCase()}</span>
                    <span className="material-symbols-outlined" style={{ fontSize: '2rem' }}>
                      {WMO_MAP[d.weatherCode]?.icon ?? 'cloud'}
                    </span>
                    <span style={{ fontSize: '1.35rem', fontWeight: 700 }}>{Math.round(d.maxTemp)}°</span>
                    <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--muted)', opacity: 0.6 }}>{Math.round(d.minTemp)}°</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center h-full">
              <span className="text-secondary text-sm">Loading…</span>
            </div>
          )}
        </Card>

        <Card title="Commute" icon="near_me">
          <div className="flex flex-col justify-center h-full">
            {[
              { label: 'Skyports', data: commuteMe },
              { label: settings?.dest2Name || 'Office', data: commutePartner },
            ].map((c, i) => (
              <div
                key={i}
                className="flex justify-between items-center py-3"
                style={{ borderBottom: i === 0 ? '1px solid var(--border)' : 'none' }}
              >
                <span className="text-secondary" style={{ fontSize: '0.95rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>{c.label}</span>
                <span style={{
                  fontSize: '2.2rem', fontWeight: 700, lineHeight: 1,
                  color: c.data?.duration && c.data.duration > 60 ? '#f59e0b' : 'var(--text)',
                }}>
                  {c.data?.duration != null ? `${c.data.duration}m` : '—'}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Row 3 — Transport (merged) + Calendar */}
      <div className="grid gap-4 min-h-0" style={{ gridTemplateColumns: '272px 1fr' }}>

        {/* Combined transport card */}
        <Card title="Transport" icon="commute">
          <div className="flex flex-col h-full gap-3">
            {/* Victoria Line */}
            <div
              className="flex items-center justify-between pb-3"
              style={{ borderBottom: '1px solid var(--border)' }}
            >
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary" style={{ fontSize: '0.9rem' }}>subway</span>
                <span className="card-label text-secondary">Victoria Line</span>
              </div>
              {tube ? (
                <span
                  className={`px-3 py-1 rounded-md font-semibold ${tubePillClass(tube.severity)}`}
                  style={{ fontSize: '0.72rem' }}
                >
                  {tube.status}
                </span>
              ) : (
                <span className="text-secondary" style={{ fontSize: '0.8rem' }}>—</span>
              )}
            </div>

            {/* Bus arrivals */}
            <div className="flex flex-col justify-center flex-1 gap-3">
              {bus.map((b, i) => (
                <div
                  key={i}
                  className="bus-row"
                  style={{
                    paddingBottom: i < bus.length - 1 ? '12px' : 0,
                    borderBottom: i < bus.length - 1 ? '1px solid var(--border)' : 'none',
                  }}
                >
                  <span className="bus-badge">123</span>
                  <span className="card-label text-secondary">{b.destination.toUpperCase()}</span>
                  <span style={{
                    fontSize: '2rem', fontWeight: 700, lineHeight: 1, textAlign: 'right',
                    color: b.timeToStation === 0 ? '#4ade80' : 'var(--text)',
                  }}>
                    {b.timeToStation === 0 ? 'DUE' : `${b.timeToStation}m`}
                  </span>
                </div>
              ))}
              {bus.length === 0 && (
                <span className="text-secondary" style={{ fontSize: '0.85rem' }}>No arrivals</span>
              )}
            </div>
          </div>
        </Card>

        {/* Calendar */}
        <Card title="This Week" icon="calendar_today">
          <div className="flex flex-col justify-between h-full">
            {calendarDays.map((day, i) => {
              const events = eventsForDay(day);
              return (
                <div
                  key={i}
                  className="flex items-center gap-3"
                  style={{
                    paddingTop: '3px',
                    paddingBottom: '3px',
                    borderBottom: i < 6 ? '1px solid var(--border)' : 'none',
                  }}
                >
                  <span
                    className="card-label shrink-0"
                    style={{
                      width: '76px',
                      color: i === 0 ? 'var(--text)' : 'var(--muted)',
                      fontWeight: i === 0 ? 700 : 600,
                    }}
                  >
                    {dayLabel(day, i)}
                  </span>
                  <div className="flex-1 flex items-center gap-3 overflow-hidden min-w-0">
                    {events.length > 0 ? (
                      events.slice(0, 3).map((e, j) => (
                        <React.Fragment key={j}>
                          {j > 0 && (
                            <span className="text-secondary" style={{ fontSize: '0.55rem', flexShrink: 0 }}>·</span>
                          )}
                          <span style={{ display: 'flex', alignItems: 'baseline', gap: '5px', minWidth: 0, overflow: 'hidden' }}>
                            <span className="text-secondary card-label" style={{ flexShrink: 0 }}>
                              {e.allDay ? 'all day' : fmtTime(e.start)}
                            </span>
                            <span style={{
                              fontSize: '0.78rem', fontWeight: 500,
                              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            }}>
                              {e.title}
                            </span>
                          </span>
                        </React.Fragment>
                      ))
                    ) : (
                      <span className="text-secondary" style={{ fontSize: '0.68rem', opacity: 0.35 }}>—</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Row 4 — News */}
      <div className="dashboard-card px-5 py-4 min-h-0">
        <div className="flex h-full gap-5 overflow-hidden">
          <div className="flex items-center shrink-0">
            <span className="card-label text-secondary" style={{ letterSpacing: '0.28em' }}>UK News</span>
          </div>
          <div style={{ width: '1px', background: 'var(--border)', flexShrink: 0 }} />
          <div className="flex-1 flex flex-col justify-around overflow-hidden">
            {news.length > 0 ? news.map((item, i) => (
              <div
                key={i}
                className="flex items-baseline justify-between gap-4"
                style={{
                  paddingBottom: i < news.length - 1 ? '5px' : 0,
                  borderBottom: i < news.length - 1 ? '1px solid var(--border)' : 'none',
                  marginBottom: i < news.length - 1 ? '5px' : 0,
                }}
              >
                <span style={{ fontSize: '0.8rem', fontWeight: 500, lineHeight: 1.35 }}>{item.title}</span>
                <span className="card-label text-secondary" style={{ flexShrink: 0 }}>{timeAgo(item.pubDate)}</span>
              </div>
            )) : (
              <span className="text-secondary" style={{ fontSize: '0.85rem' }}>Loading news…</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
