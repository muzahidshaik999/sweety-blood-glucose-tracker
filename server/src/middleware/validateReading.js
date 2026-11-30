import pool from '../config/db.js';
import { getLocalDateString, isValidDateString } from '../utils/dateUtils.js';

const VALID_TIME_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner'
];

export const validateReading = async (req, res, next) => {
  const { reading_date, time_slot, value } = req.body;
  const userId = req.user.id;
  const readingId = req.params.id; // For update operations

  // 1. Date is required and must be a real calendar date.
  if (!isValidDateString(reading_date)) {
    return res.status(400).json({ error: 'Please enter a valid reading date.' });
  }

  // 2. Value is required
  if (value === undefined || value === null || value === '') {
    return res.status(400).json({ error: 'Please enter a glucose value.' });
  }

  // 3. Value must be a whole number between 40 and 600
  const numValue = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(numValue) || numValue < 40 || numValue > 600) {
    return res.status(400).json({ error: 'Value must be between 40 and 600 mg/dl.' });
  }

  // Compare date-only values to avoid UTC/local timezone shifts.
  const today = getLocalDateString();
  if (reading_date > today) {
    return res.status(400).json({ error: 'Date cannot be in the future.' });
  }

  // 4. Time slot must be valid
  if (!VALID_TIME_SLOTS.includes(time_slot)) {
    return res.status(400).json({ error: 'Invalid time slot.' });
  }

  // 5. Enforce the daily limit before checking duplicate slots so a fifth
  // create receives the dedicated maximum-readings message.
  try {
    let countQuery = 'SELECT COUNT(*) FROM readings WHERE user_id = $1 AND reading_date = $2';
    let countParams = [userId, reading_date];
    if (readingId) {
      countQuery += ' AND id != $3';
      countParams.push(readingId);
    }
    const countResult = await pool.query(countQuery, countParams);
    if (parseInt(countResult.rows[0].count, 10) >= 4) {
      return res.status(400).json({ error: 'You can add only 4 readings per day.' });
    }

    // 6. Check for a duplicate slot (excluding the current reading on update).
    let duplicateQuery = 'SELECT id FROM readings WHERE user_id = $1 AND reading_date = $2 AND time_slot = $3';
    let duplicateParams = [userId, reading_date, time_slot];
    if (readingId) {
      duplicateQuery += ' AND id != $4';
      duplicateParams.push(readingId);
    }
    const duplicateResult = await pool.query(duplicateQuery, duplicateParams);
    if (duplicateResult.rows.length > 0) {
      const article = time_slot.startsWith('After ') ? 'an' : 'a';
      return res.status(400).json({ error: `You already have ${article} ${time_slot} reading for this date.` });
    }
  } catch (error) {
    return next(error);
  }

  // Attach parsed value to request for use in controller
  req.body.value = numValue;
  next();
};
