export type SiteVisitScheduleFilter = 'Today' | 'Upcoming' | 'Past';

export const SITE_VISIT_SCHEDULE_FILTERS: SiteVisitScheduleFilter[] = ['Today', 'Upcoming', 'Past'];

export function getLocalDateStr(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function normalizeVisitDate(dateStr?: string | null): string {
  return (dateStr || '').trim().slice(0, 10);
}

export function parseScheduleQueryParam(param?: string | null): SiteVisitScheduleFilter | null {
  const lower = (param || '').trim().toLowerCase();
  if (lower === 'today') return 'Today';
  if (lower === 'upcoming') return 'Upcoming';
  if (lower === 'past') return 'Past';
  return null;
}

export function getSiteVisitScheduleBucket(
  visitDate: string | undefined | null,
  todayDate: string = getLocalDateStr()
): SiteVisitScheduleFilter {
  const normalized = normalizeVisitDate(visitDate);
  if (!normalized) return 'Past';
  if (normalized === todayDate) return 'Today';
  if (normalized > todayDate) return 'Upcoming';
  return 'Past';
}

export function matchesSiteVisitSchedule(
  visitDate: string | undefined | null,
  targetSchedule: SiteVisitScheduleFilter,
  todayDate: string = getLocalDateStr()
): boolean {
  return getSiteVisitScheduleBucket(visitDate, todayDate) === targetSchedule;
}

export function countSiteVisitSchedules<T extends { date?: string | null }>(
  visits: T[],
  todayDate: string = getLocalDateStr()
): { today: number; upcoming: number; past: number } {
  let today = 0;
  let upcoming = 0;
  let past = 0;
  for (const visit of visits) {
    const bucket = getSiteVisitScheduleBucket(visit.date, todayDate);
    if (bucket === 'Today') today++;
    else if (bucket === 'Upcoming') upcoming++;
    else past++;
  }
  return { today, upcoming, past };
}
