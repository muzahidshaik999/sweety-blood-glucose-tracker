import pool from '../config/db.js';
import { getDailyRange, getMonthToDateRange, getPreviousMonthRange, formatDateRange, getLocalDateString, isValidDateString } from '../utils/dateUtils.js';

function calculateStats(values) {
  if (values.length === 0) {
    return { count: 0, highest: null, lowest: null, average: null };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const highest = sorted[sorted.length - 1];
  const lowest = sorted[0];
  const average = Math.round((values.reduce((sum, v) => sum + v, 0) / values.length) * 10) / 10;

  return { count: values.length, highest, lowest, average };
}

export const getReports = async (req, res) => {
  try {
    const userId = req.user.id;
    const date = req.query.date || getLocalDateString();
    if (!isValidDateString(date)) {
      return res.status(400).json({ error: 'Please provide a valid report date in YYYY-MM-DD format.' });
    }

    // Get all three date ranges
    const dailyRange = getDailyRange(date);
    const mtdRange = getMonthToDateRange(date);
    const monthlyRange = getPreviousMonthRange(date);

    // Fetch readings for all three ranges in a single query
    const query = `
      SELECT reading_date, time_slot, value
      FROM readings
      WHERE user_id = $1
        AND reading_date >= $2
        AND reading_date <= $3
      ORDER BY reading_date, time_slot
    `;

    // Execute three parallel queries
    const [dailyResult, mtdResult, monthlyResult] = await Promise.all([
      pool.query(query, [userId, dailyRange.start, dailyRange.end]),
      pool.query(query, [userId, mtdRange.start, mtdRange.end]),
      pool.query(query, [userId, monthlyRange.start, monthlyRange.end])
    ]);

    const dailyValues = dailyResult.rows.map(r => r.value);
    const mtdValues = mtdResult.rows.map(r => r.value);
    const monthlyValues = monthlyResult.rows.map(r => r.value);

    const dailyStats = calculateStats(dailyValues);
    const mtdStats = calculateStats(mtdValues);
    const monthlyStats = calculateStats(monthlyValues);

    // Format daily readings with time slot order
    const timeSlotOrder = {
      'Morning (fasting)': 1,
      'After breakfast': 2,
      'After lunch': 3,
      'After dinner': 4
    };

    const dailyReadings = dailyResult.rows
      .sort((a, b) => timeSlotOrder[a.time_slot] - timeSlotOrder[b.time_slot])
      .map(r => ({
        time_slot: r.time_slot,
        value: r.value
      }));

    res.json({
      selectedDate: date,
      daily: {
        ...dailyStats,
        dateRange: formatDateRange(dailyRange.start, dailyRange.end),
        readings: dailyReadings
      },
      monthToDate: {
        ...mtdStats,
        dateRange: formatDateRange(mtdRange.start, mtdRange.end)
      },
      monthly: {
        ...monthlyStats,
        dateRange: formatDateRange(monthlyRange.start, monthlyRange.end)
      }
    });
  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
