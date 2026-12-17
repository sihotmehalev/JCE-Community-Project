import { Timestamp } from "firebase/firestore";
import type {
  AnalyticsChartPoint,
  AnalyticsDataType,
  AnalyticsDatasets,
  AnalyticsRecord,
  AnalyticsTimeType,
} from "../types/analytics.types";

const getDate = (value: unknown): Date | null => {
  if (value instanceof Timestamp) return value.toDate();

  if (value instanceof Date) return value;

  if (typeof value === "string" || typeof value === "number")
    return new Date(value);

  return null;
};

export function parseAnalyticsDate(value: unknown): Date | null {
  const date = getDate(value);

  if (!date) return null;

  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatAnalyticsDate(
  date: Date,
  type: AnalyticsTimeType,
): string {
  if (type === "days") {
    return date.toLocaleDateString("he-IL", {
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
    });
  }
  if (type === "weeks") {
    const firstDay = new Date(date);
    firstDay.setDate(firstDay.getDate() - firstDay.getDay());
    return firstDay.toLocaleDateString("he-IL", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    });
  }
  if (type === "months") {
    return date.toLocaleDateString("he-IL", {
      month: "short",
      year: "2-digit",
    });
  }
  return date.getFullYear().toString();
}

export function getAnalyticsWeekNumber(date: Date): number {
  const utcDate = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  const dayNumber = utcDate.getUTCDay() || 7;
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - dayNumber);
  const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
  return Math.ceil(
    ((utcDate.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
  );
}

function getBucketDates(
  type: Exclude<AnalyticsTimeType, "years">,
  now: Date,
  timeOffset: number,
): Date[] {
  const baseDate = new Date(now);
  let count: number;
  let offset: number;

  if (type === "days") {
    count = 7;
    offset = timeOffset * 7;
  } else if (type === "weeks") {
    count = 4;
    offset = timeOffset * 4 * 7;
  } else {
    count = 12;
    offset = 0;
  }

  if (type === "months") {
    baseDate.setMonth(baseDate.getMonth() + timeOffset * 12);
  } else {
    baseDate.setDate(baseDate.getDate() + offset);
  }

  return Array.from({ length: count }, (_, index) => {
    const date = new Date(baseDate);
    if (type === "days") {
      date.setDate(baseDate.getDate() - (count - index - 1));
    } else if (type === "weeks") {
      date.setDate(baseDate.getDate() - (count - index - 1) * 7);
    } else {
      date.setMonth(baseDate.getMonth() - (count - index - 1));
    }
    return date;
  });
}

function matchesBucket(
  recordDate: Date,
  bucketDate: Date,
  type: AnalyticsTimeType,
): boolean {
  if (type === "days") {
    return (
      recordDate.getFullYear() === bucketDate.getFullYear() &&
      recordDate.getMonth() === bucketDate.getMonth() &&
      recordDate.getDate() === bucketDate.getDate()
    );
  }
  if (type === "weeks") {
    return (
      recordDate.getFullYear() === bucketDate.getFullYear() &&
      getAnalyticsWeekNumber(recordDate) === getAnalyticsWeekNumber(bucketDate)
    );
  }
  if (type === "months") {
    return (
      recordDate.getFullYear() === bucketDate.getFullYear() &&
      recordDate.getMonth() === bucketDate.getMonth()
    );
  }
  return recordDate.getFullYear() === bucketDate.getFullYear();
}

function getSelectedRecords(
  data: AnalyticsDatasets,
  type: Exclude<AnalyticsDataType, "interested">,
): AnalyticsRecord[] {
  if (type === "users") return [...data.requesters, ...data.volunteers];
  return data[type];
}

function countInterestedUsers(record: AnalyticsRecord): number {
  return Array.isArray(record.interestedUsers)
    ? record.interestedUsers.length
    : 0;
}

export function aggregateAnalyticsData(
  data: AnalyticsDatasets,
  dataType: AnalyticsDataType,
  timeType: AnalyticsTimeType,
  timeOffset: number,
  now = new Date(),
): AnalyticsChartPoint[] {
  const records =
    dataType === "interested"
      ? data.events
      : getSelectedRecords(data, dataType);

  if (records.length === 0) return [];

  if (timeType === "years") {
    const firstYear = Math.min(
      ...records.map((record) => record.date.getFullYear()),
    );
    const lastYear = now.getFullYear();
    return Array.from(
      { length: Math.max(0, lastYear - firstYear + 1) },
      (_, index) => {
        const year = firstYear + index;
        const count = records.reduce((total, record) => {
          if (record.date.getFullYear() !== year) return total;
          return (
            total +
            (dataType === "interested" ? countInterestedUsers(record) : 1)
          );
        }, 0);
        return { label: year.toString(), count };
      },
    );
  }

  const bucketDates = getBucketDates(timeType, now, timeOffset);
  return bucketDates.map((date) => {
    const count = records.reduce((total, record) => {
      if (!matchesBucket(record.date, date, timeType)) return total;
      return (
        total + (dataType === "interested" ? countInterestedUsers(record) : 1)
      );
    }, 0);
    return { label: formatAnalyticsDate(date, timeType), count };
  });
}

export function formatAnalyticsRange(
  type: AnalyticsTimeType,
  timeOffset: number,
): string {
  const range = {
    days: "שבוע נוכחי",
    weeks: "4 שבועות",
    months: "12 חודשים",
    years: "שנים",
  }[type];
  const direction =
    timeOffset > 0
      ? ` (${timeOffset} קדימה)`
      : timeOffset < 0
        ? ` (${Math.abs(timeOffset)} אחורה)`
        : "";
  return `${range}${direction}`;
}
