import bcrypt from 'bcryptjs';
import pool from '../config/db.js';

const TIME_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner'
];

// Generate realistic glucose values for each time slot
function getRandomValue(slot) {
  const ranges = {
    'Morning (fasting)': [70, 130],
    'After breakfast': [90, 180],
    'After lunch': [90, 180],
    'After dinner': [90, 180]
  };
  const [min, max] = ranges[slot];
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Generate dates for the last 14 days (excluding future dates)
function generatePastDates(days = 14) {
  const dates = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < days; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    dates.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`);
  }
  return dates;
}

async function seedDatabase() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Create demo user
    const email = 'demo@sweety.com';
    const password = 'Password123!';
    const name = 'Demo User';
    const passwordHash = await bcrypt.hash(password, 10);

    const userResult = await client.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
       RETURNING id`,
      [name, email, passwordHash]
    );

    const userId = userResult.rows[0].id;
    console.log(`Demo user created/updated with ID: ${userId}`);
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);

    // Clear existing readings for this user
    await client.query('DELETE FROM readings WHERE user_id = $1', [userId]);

    // Generate sample readings for the past 14 days
    const dates = generatePastDates(14);
    let readingCount = 0;

    for (const date of dates) {
      // Each day has 3-4 readings (randomly)
      const slotsForDay = [...TIME_SLOTS].sort(() => Math.random() - 0.5).slice(0, 3 + Math.floor(Math.random() * 2));

      for (const slot of slotsForDay) {
        const value = getRandomValue(slot);

        await client.query(
          `INSERT INTO readings (user_id, reading_date, time_slot, value)
           VALUES ($1, $2, $3, $4)`,
          [userId, date, slot, value]
        );
        readingCount++;
      }
    }

    await client.query('COMMIT');
    console.log(`Successfully seeded ${readingCount} readings for the past 14 days`);

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error seeding database:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seedDatabase().catch(() => process.exit(1));
