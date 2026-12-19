import { useMemo, useState } from "react";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import Button from "../ui/Button";

import { useAnalyticsData } from "../../hooks/useAnalyticsData";

import { TIME_OPTIONS, DATA_OPTIONS } from "../../consts/analyticsData";

import {
  aggregateAnalyticsData,
  formatAnalyticsRange,
} from "../../utils/analyticsUtils";

import type {
  AnalyticsDataType,
  AnalyticsDatasets,
  AnalyticsTimeType,
} from "../../types/analytics.types";

const EMPTY_DATASETS: AnalyticsDatasets = {
  matches: [],
  sessions: [],
  requesters: [],
  volunteers: [],
  events: [],
};

export default function UnifiedAnalyticsBarChart() {
  const [timeType, setTimeType] = useState<AnalyticsTimeType>("days");
  const [dataType, setDataType] = useState<AnalyticsDataType>("matches");
  const [timeOffset, setTimeOffset] = useState(0);
  const analytics = useAnalyticsData();
  const data = analytics.status === "success" ? analytics.data : EMPTY_DATASETS;
  const chartData = useMemo(
    () => aggregateAnalyticsData(data, dataType, timeType, timeOffset),
    [data, dataType, timeType, timeOffset],
  );

  if (analytics.status === "loading") {
    return <p className="text-center text-orange-700">טוען נתונים...</p>;
  }

  if (analytics.status === "error") {
    return (
      <div className="space-y-4 text-center">
        <p role="alert" className="text-red-600">
          שגיאה בטעינת הנתונים
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => void analytics.reload()}
        >
          נסה שוב
        </Button>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col space-y-4">
      <section
        aria-labelledby="analytics-heading"
        className="rounded-lg bg-white p-6 shadow"
      >
        <h3
          id="analytics-heading"
          className="mb-4 font-semibold text-orange-700"
        >
          סטטיסטיקה
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          {TIME_OPTIONS.map((option) => (
            <Button
              key={option.value}
              type="button"
              variant="unstyled"
              aria-pressed={timeType === option.value}
              onClick={() => {
                setTimeType(option.value);
                setTimeOffset(0);
              }}
              className={`rounded px-3 py-1 ${
                timeType === option.value
                  ? "bg-orange-500 text-white"
                  : "bg-orange-100 text-orange-800"
              }`}
            >
              {option.label}
            </Button>
          ))}
          <span className="mx-2" aria-hidden="true" />
          {DATA_OPTIONS.map((option) => (
            <Button
              key={option.value}
              type="button"
              variant="unstyled"
              aria-pressed={dataType === option.value}
              onClick={() => setDataType(option.value)}
              className={`rounded px-3 py-1 ${
                dataType === option.value
                  ? "bg-orange-500 text-white"
                  : "bg-orange-100 text-orange-800"
              }`}
            >
              {option.label}
            </Button>
          ))}
        </div>

        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis
              allowDecimals={false}
              tickMargin={10}
              axisLine={false}
              tickLine={false}
              tick={{
                fontSize: 12,
                textAnchor: "end",
                dominantBaseline: "middle",
              }}
              width={40}
            />
            <Tooltip />
            <Bar dataKey="count" fill="#f97316" name="כמות" />
          </BarChart>
        </ResponsiveContainer>

        <div className="mt-4 flex items-center justify-between">
          <Button
            type="button"
            variant="unstyled"
            onClick={() => setTimeOffset((offset) => offset + 1)}
            className="min-w-[90px] rounded border border-orange-300 bg-white px-4 py-2 text-base text-orange-700 transition-all duration-150 hover:bg-orange-700 hover:text-white sm:px-6 sm:py-3 sm:text-lg"
          >
            הבא
          </Button>
          <span className="text-sm font-semibold text-orange-700">
            {formatAnalyticsRange(timeType, timeOffset)}
          </span>
          <Button
            type="button"
            variant="unstyled"
            onClick={() => setTimeOffset((offset) => offset - 1)}
            className="min-w-[90px] rounded border border-orange-300 bg-white px-4 py-2 text-base text-orange-700 transition-all duration-150 hover:bg-orange-700 hover:text-white sm:px-6 sm:py-3 sm:text-lg"
          >
            הקודם
          </Button>
        </div>
      </section>
    </div>
  );
}
