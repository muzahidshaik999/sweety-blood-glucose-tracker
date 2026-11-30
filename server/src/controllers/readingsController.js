import pool from '../config/db.js';
import { isValidDateString } from '../utils/dateUtils.js';

export const createReading = async (req, res) => {
  try {
    const { reading_date, time_slot, value } = req.body;
    const userId = req.user.id;

    const result = await pool.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, reading_date, time_slot, value, created_at, updated_at`,
      [userId, reading_date, time_slot, value]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create reading error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getReadings = async (req, res) => {
  try {
    const userId = req.user.id;
    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    const limit = req.query.limit === undefined ? 20 : Number(req.query.limit);
    if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({ error: 'Page must be at least 1 and limit must be between 1 and 100.' });
    }
    const offset = (page - 1) * limit;
    const date = req.query.date; // Optional date filter
    if (date !== undefined && !isValidDateString(date)) {
      return res.status(400).json({ error: 'Please provide a valid date in YYYY-MM-DD format.' });
    }

    let query = `
      SELECT id, user_id, reading_date, time_slot, value, created_at, updated_at
      FROM readings
      WHERE user_id = $1
    `;
    let params = [userId];
    let paramIndex = 2;

    if (date) {
      query += ` AND reading_date = $${paramIndex}`;
      params.push(date);
      paramIndex++;
    }

    query += ` ORDER BY reading_date DESC,
      CASE time_slot
        WHEN 'Morning (fasting)' THEN 1
        WHEN 'After breakfast' THEN 2
        WHEN 'After lunch' THEN 3
        WHEN 'After dinner' THEN 4
      END
    `;

    // Get total count for pagination
    let countQuery = `SELECT COUNT(*) FROM readings WHERE user_id = $1`;
    let countParams = [userId];
    if (date) {
      countQuery += ` AND reading_date = $2`;
      countParams.push(date);
    }

    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const [readingsResult, countResult] = await Promise.all([
      pool.query(query, params),
      pool.query(countQuery, countParams)
    ]);

    const total = parseInt(countResult.rows[0].count, 10);
    const totalPages = Math.ceil(total / limit);

    res.json({
      readings: readingsResult.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get readings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateReading = async (req, res) => {
  try {
    const { id } = req.params;
    const { reading_date, time_slot, value } = req.body;
    const userId = req.user.id;

    const result = await pool.query(
      `UPDATE readings
       SET reading_date = $1, time_slot = $2, value = $3
       WHERE id = $4 AND user_id = $5
       RETURNING id, user_id, reading_date, time_slot, value, created_at, updated_at`,
      [reading_date, time_slot, value, id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update reading error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteReading = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const result = await pool.query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found' });
    }

    res.json({ message: 'Reading deleted successfully' });
  } catch (error) {
    console.error('Delete reading error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
