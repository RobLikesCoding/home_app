import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createDAVClient } from 'tsdav';
import ical from 'node-ical';

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const { APPLE_ID, APPLE_APP_PASSWORD, APPLE_CALENDAR_NAME } = process.env;

  if (!APPLE_ID || !APPLE_APP_PASSWORD) {
    return res.status(500).json({
      error: 'APPLE_ID and APPLE_APP_PASSWORD environment variables are not set.',
    });
  }

  try {
    const client = await createDAVClient({
      serverUrl: 'https://caldav.icloud.com',
      credentials: { username: APPLE_ID, password: APPLE_APP_PASSWORD },
      authMethod: 'Basic',
      defaultAccountType: 'caldav',
    });

    const allCalendars = await client.fetchCalendars();
    const calendars = APPLE_CALENDAR_NAME
      ? allCalendars.filter(c =>
          c.displayName?.toLowerCase() === APPLE_CALENDAR_NAME.toLowerCase()
        )
      : allCalendars;

    const now = new Date();
    const weekLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const allEvents: { title: string; start: string; end: string; allDay: boolean }[] = [];

    await Promise.all(
      calendars.map(async (cal) => {
        try {
          const objects = await client.fetchCalendarObjects({
            calendar: cal,
            timeRange: { start: now.toISOString(), end: weekLater.toISOString() },
          });

          for (const obj of objects) {
            if (!obj.data) continue;
            try {
              const parsed = ical.sync.parseICS(obj.data);
              for (const key in parsed) {
                const event = parsed[key];
                if (event.type !== 'VEVENT' || !event.start || !event.summary) continue;

                const start = event.start as Date;
                const end = (event.end ?? event.start) as Date;

                if (start > weekLater || end < now) continue;

                allEvents.push({
                  title: String(event.summary),
                  start: start.toISOString(),
                  end: end.toISOString(),
                  allDay: event.datetype === 'date',
                });
              }
            } catch {
              // skip unparseable objects
            }
          }
        } catch {
          // skip inaccessible calendars
        }
      }),
    );

    allEvents.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=60');
    return res.json(allEvents);
  } catch (e) {
    console.error('Calendar error:', e);
    return res.status(500).json({ error: 'Failed to fetch calendar data.' });
  }
}
