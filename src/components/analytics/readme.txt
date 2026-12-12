Analytics components:

- AnalyticsTab.tsx exports the admin analytics tab.
- UnifiedAnalyticsBarChart.tsx renders the chart and its controls.
- useAnalyticsData.ts loads analytics collections from Firestore in parallel.
- analyticsUtils.ts parses dates and aggregates chart points.
- analyticsUtils.test.ts covers date parsing and chart aggregation.

Run `npm test -- --run src/components/analytics` for the analytics utility tests.
