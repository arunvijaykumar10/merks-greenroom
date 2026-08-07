import _ from 'lodash';
import dayjs, { type Dayjs } from 'dayjs';

interface HolidayInfo {
  date: string;
  localName: string;
  name: string;
  countryCode: string;
  fixed: boolean;
  global: boolean;
  counties: string[] | null;
  launchYear: number | null;
  types: string[];
}

const NAGER_DATE_API = 'https://date.nager.at/api/v3';

const holidayCache = new Map<string, HolidayInfo[]>();

const fetchHolidays = async (year: number, countryCode: string = 'US'): Promise<HolidayInfo[]> => {
  const cacheKey = `${year}-${countryCode}`;

  if (holidayCache.has(cacheKey)) {
    return holidayCache.get(cacheKey)!;
  }

  try {
    const response = await fetch(`${NAGER_DATE_API}/PublicHolidays/${year}/${countryCode}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch holidays: ${response.status}`);
    }

    const holidays: HolidayInfo[] = await response.json();
    holidayCache.set(cacheKey, holidays);
    return holidays;
  } catch (error) {
    console.warn('Failed to fetch holiday data:', error);
    return [];
  }
};

export const isHoliday = async (
  date: Dayjs | Date | string,
  countryCode: string = 'US'
): Promise<boolean> => {
  const dateObj = dayjs(date);
  const year = dateObj.year();
  const dateString = dateObj.format('YYYY-MM-DD');

  try {
    const holidays = await fetchHolidays(year, countryCode);
    return _.some(holidays, (holiday) => holiday.date === dateString);
  } catch {
    return false;
  }
};

export const getHolidayInfo = async (
  date: Dayjs | Date | string,
  countryCode: string = 'US'
): Promise<HolidayInfo | null> => {
  const dateObj = dayjs(date);
  const year = dateObj.year();
  const dateString = dateObj.format('YYYY-MM-DD');

  try {
    const holidays = await fetchHolidays(year, countryCode);
    return _.find(holidays, (holiday) => holiday.date === dateString) || null;
  } catch {
    return null;
  }
};

export const validateHolidayDate = async (
  date: Dayjs | Date | string | null | undefined,
  label: string,
  countryCode: string = 'US'
): Promise<string | null> => {
  if (!date) return null;

  const dateObj = dayjs(date);
  if (!dateObj.isValid()) return null;

  try {
    const holidayInfo = await getHolidayInfo(dateObj, countryCode);
    if (holidayInfo) {
      return `${label} cannot be on ${holidayInfo.localName} (${dateObj.format('MM/DD/YYYY')})`;
    }
    return null;
  } catch {
    return null;
  }
};
