import request from 'supertest';
import app from '../src/app.js';
import pool from '../src/config/db.js';
import bcrypt from 'bcryptjs';

let authToken;
let userId;

beforeAll(async () => {
  // Create test user
  await pool.query('DELETE FROM users WHERE email = $1', ['reports_test@sweety.com']);
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const result = await pool.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
    ['Reports Test User', 'reports_test@sweety.com', passwordHash]
  );
  userId = result.rows[0].id;

  // Login to get token
  const loginResponse = await request(app)
    .post('/api/auth/login')
    .send({
      email: 'reports_test@sweety.com',
      password: 'Password123!'
    });
  authToken = loginResponse.body.token;
});

afterAll(async () => {
  await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);
  await pool.query('DELETE FROM users WHERE email = $1', ['reports_test@sweety.com']);
  await pool.end();
});

describe('Reports', () => {
  const selectedDate = '2026-10-15'; // A Thursday in October 2026

  beforeAll(async () => {
    // Clear existing readings for this user
    await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);

    // Insert test readings for different date ranges

    // Daily readings (selected date: 2026-10-15)
    await pool.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, value) VALUES
       ($1, '2026-10-15', 'Morning (fasting)', 85),
       ($1, '2026-10-15', 'After breakfast', 140),
       ($1, '2026-10-15', 'After lunch', 155),
       ($1, '2026-10-15', 'After dinner', 130)`,
      [userId]
    );

    // Month-to-date readings (Oct 1-15, 2026) - additional days
    await pool.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, value) VALUES
       ($1, '2026-10-01', 'Morning (fasting)', 90),
       ($1, '2026-10-01', 'After breakfast', 130),
       ($1, '2026-10-05', 'Morning (fasting)', 95),
       ($1, '2026-10-10', 'After lunch', 160),
       ($1, '2026-10-12', 'Morning (fasting)', 88),
       ($1, '2026-10-12', 'After dinner', 145)`,
      [userId]
    );

    // Previous month readings (September 2026)
    await pool.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, value) VALUES
       ($1, '2026-09-01', 'Morning (fasting)', 80),
       ($1, '2026-09-15', 'After breakfast', 135),
       ($1, '2026-09-30', 'After dinner', 150)`,
      [userId]
    );
  });

  test('GET /api/reports - should return all three reports for selected date', async () => {
    const response = await request(app)
      .get(`/api/reports?date=${selectedDate}`)
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    expect(response.body).toHaveProperty('selectedDate', selectedDate);
    expect(response.body).toHaveProperty('daily');
    expect(response.body).toHaveProperty('monthToDate');
    expect(response.body).toHaveProperty('monthly');
  });

  test('GET /api/reports - daily report should have correct stats', async () => {
    const response = await request(app)
      .get(`/api/reports?date=${selectedDate}`)
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    const daily = response.body.daily;
    // Values: 85, 140, 155, 130
    // Highest: 155, Lowest: 85, Average: (85+140+155+130)/4 = 127.5
    expect(daily.count).toBe(4);
    expect(daily.highest).toBe(155);
    expect(daily.lowest).toBe(85);
    expect(daily.average).toBe(127.5);
    expect(daily.readings).toHaveLength(4);
  });

  test('GET /api/reports - daily readings should be ordered by time slot', async () => {
    const response = await request(app)
      .get(`/api/reports?date=${selectedDate}`)
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    const readings = response.body.daily.readings;
    expect(readings[0].time_slot).toBe('Morning (fasting)');
    expect(readings[1].time_slot).toBe('After breakfast');
    expect(readings[2].time_slot).toBe('After lunch');
    expect(readings[3].time_slot).toBe('After dinner');
  });

  test('GET /api/reports - month-to-date report should have correct stats', async () => {
    const response = await request(app)
      .get(`/api/reports?date=${selectedDate}`)
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    const mtd = response.body.monthToDate;
    // Values from Oct 1-15: 90, 130, 95, 160, 88, 145, plus daily 85, 140, 155, 130 = 10 values
    // Sorted: 85, 88, 90, 95, 130, 130, 140, 145, 155, 160
    // Highest: 160, Lowest: 85, Average: (85+88+90+95+130+130+140+145+155+160)/10 = 121.8
    expect(mtd.count).toBe(10);
    expect(mtd.highest).toBe(160);
    expect(mtd.lowest).toBe(85);
    expect(mtd.average).toBe(121.8);
  });

  test('GET /api/reports - monthly report should have correct stats', async () => {
    const response = await request(app)
      .get(`/api/reports?date=${selectedDate}`)
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    const monthly = response.body.monthly;
    // Values from September 2026: 80, 135, 150
    // Highest: 150, Lowest: 80, Average: (80+135+150)/3 = 121.666... -> 121.7
    expect(monthly.count).toBe(3);
    expect(monthly.highest).toBe(150);
    expect(monthly.lowest).toBe(80);
    expect(monthly.average).toBe(121.7);
  });

  test('GET /api/reports - should return empty state for user with no readings', async () => {
    // Create another user with no readings
    const passwordHash = await bcrypt.hash('Password123!', 10);
    const result = await pool.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
      ['Empty User', 'empty@sweety.com', passwordHash]
    );
    const emptyUserId = result.rows[0].id;

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'empty@sweety.com',
        password: 'Password123!'
      });
    const emptyToken = loginResponse.body.token;

    const response = await request(app)
      .get(`/api/reports?date=${selectedDate}`)
      .set('Authorization', `Bearer ${emptyToken}`)
      .expect(200);

    expect(response.body.daily.count).toBe(0);
    expect(response.body.daily.highest).toBeNull();
    expect(response.body.daily.lowest).toBeNull();
    expect(response.body.daily.average).toBeNull();
    expect(response.body.daily.readings).toHaveLength(0);

    expect(response.body.monthToDate.count).toBe(0);
    expect(response.body.monthly.count).toBe(0);

    // Cleanup
    await pool.query('DELETE FROM users WHERE id = $1', [emptyUserId]);
  });

  test('GET /api/reports - should require authentication', async () => {
    const response = await request(app)
      .get(`/api/reports?date=${selectedDate}`)
      .expect(401);

    expect(response.body.error).toBe('Access token required');
  });
});