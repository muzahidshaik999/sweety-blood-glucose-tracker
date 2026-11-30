import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

export default function MonthlyChart({ readings, selectedDate }) {
  // If no readings, show empty state
  if (!readings || readings.length === 0) {
    return (
      <div className="dashboard-panel reports-monthly-chart p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Trend</h3>
        <div className="h-80 flex items-center justify-center">
          <div className="text-center">
            <svg
              className="mx-auto h-12 w-12 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
            <p className="mt-2 text-gray-600">No data available for chart.</p>
            <p className="text-sm text-gray-500">Add readings to see your glucose trends.</p>
          </div>
        </div>
      </div>
    );
  }

  // Process readings for chart data
  // Group by date and time slot
  // Get the month range from selected date
  const date = new Date(`${selectedDate.slice(0, 10)}T12:00:00`);
  const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
  const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);

  // Filter readings for the selected month
  const monthReadings = readings.filter(r => {
    const readingDate = new Date(`${r.reading_date.slice(0, 10)}T12:00:00`);
    return readingDate >= monthStart && readingDate <= monthEnd;
  });

  if (monthReadings.length === 0) {
    return (
      <div className="dashboard-panel reports-monthly-chart p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Trend</h3>
        <div className="h-80 flex items-center justify-center">
          <p className="text-gray-600">No readings in this month.</p>
        </div>
      </div>
    );
  }

  // Group by date
  const groupedByDate = {};
  monthReadings.forEach(r => {
    if (!groupedByDate[r.reading_date]) {
      groupedByDate[r.reading_date] = {};
    }
    groupedByDate[r.reading_date][r.time_slot] = r.value;
  });

  // Create chart data sorted by date
  const chartData = Object.entries(groupedByDate)
      .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateStr, slots]) => {
      const date = new Date(`${dateStr}T12:00:00`);
      return {
        date: dateStr,
        label: date.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }),
        'Morning (fasting)': slots['Morning (fasting)'] || null,
        'After breakfast': slots['After breakfast'] || null,
        'After lunch': slots['After lunch'] || null,
        'After dinner': slots['After dinner'] || null,
      };
    });

  const formatTooltip = (value, name) => {
    return [value ? `${value} mg/dl` : 'No reading', name];
  };

  return (
    <div className="dashboard-panel reports-monthly-chart p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Glucose Trend</h3>
      <p className="text-sm text-gray-500 mb-4">
        {monthStart.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
      </p>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: '#6b7280' }}
              axisLine={{ stroke: '#e5e7eb' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 12, fill: '#6b7280' }}
              axisLine={{ stroke: '#e5e7eb' }}
              tickLine={false}
              domain={[40, 600]}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
              }}
              labelStyle={{ color: '#374151', fontWeight: 600 }}
              formatter={formatTooltip}
            />
            <Legend
              wrapperStyle={{ paddingTop: '10px' }}
              formatter={(value) => (
                <span style={{ fontSize: '12px', color: '#374151' }}>{value}</span>
              )}
            />
            <Line
              type="monotone"
              dataKey="Morning (fasting)"
              name="Morning (fasting)"
              stroke="#ef4444"
              strokeWidth={2}
              dot={{ r: 4, strokeWidth: 2 }}
              activeDot={{ r: 6, strokeWidth: 2 }}
              connectNulls={false}
            />
            <Line
              type="monotone"
              dataKey="After breakfast"
              name="After breakfast"
              stroke="#f97316"
              strokeWidth={2}
              dot={{ r: 4, strokeWidth: 2 }}
              activeDot={{ r: 6, strokeWidth: 2 }}
              connectNulls={false}
            />
            <Line
              type="monotone"
              dataKey="After lunch"
              name="After lunch"
              stroke="#eab308"
              strokeWidth={2}
              dot={{ r: 4, strokeWidth: 2 }}
              activeDot={{ r: 6, strokeWidth: 2 }}
              connectNulls={false}
            />
            <Line
              type="monotone"
              dataKey="After dinner"
              name="After dinner"
              stroke="#22c55e"
              strokeWidth={2}
              dot={{ r: 4, strokeWidth: 2 }}
              activeDot={{ r: 6, strokeWidth: 2 }}
              connectNulls={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Legend helper */}
      <div className="flex flex-wrap gap-4 mt-4 text-sm">
        <LegendItem color="#ef4444" label="Morning (fasting)" />
        <LegendItem color="#f97316" label="After breakfast" />
        <LegendItem color="#eab308" label="After lunch" />
        <LegendItem color="#22c55e" label="After dinner" />
      </div>
    </div>
  );
}

function LegendItem({ color, label }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
      <span className="text-gray-600">{label}</span>
    </div>
  );
}
