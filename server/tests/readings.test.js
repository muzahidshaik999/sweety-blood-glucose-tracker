import request from 'supertest';
import app from '../src/app.js';
import pool from '../src/config/db.js';
import bcrypt from 'bcryptjs';

let authToken;
let userId;

function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

beforeAll(async () => {
  // Create test user
  await pool.query('DELETE FROM users WHERE email = $1', ['readings_test@sweety.com']);
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const result = await pool.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
    ['Readings Test User', 'readings_test@sweety.com', passwordHash]
  );
  userId = result.rows[0].id;

  // Login to get token
  const loginResponse = await request(app)
    .post('/api/auth/login')
    .send({
      email: 'readings_test@sweety.com',
      password: 'Password123!'
    });
  authToken = loginResponse.body.token;
});

afterAll(async () => {
  await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);
  await pool.query('DELETE FROM users WHERE email = $1', ['readings_test@sweety.com']);
  await pool.end();
});

describe('Readings CRUD', () => {
  const today = localDateKey(new Date());
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = localDateKey(yesterdayDate);

  test('POST /api/readings - should create a reading', async () => {
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        reading_date: today,
        time_slot: 'Morning (fasting)',
        value: 100
      })
      .expect(201);

    expect(response.body).toHaveProperty('id');
    expect(response.body.value).toBe(100);
    expect(response.body.time_slot).toBe('Morning (fasting)');
  });

  test('POST /api/readings - should reject missing value', async () => {
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        reading_date: today,
        time_slot: 'After breakfast'
      })
      .expect(400);

    expect(response.body.error).toBe('Please enter a glucose value.');
  });

  test('POST /api/readings - should reject value below 40', async () => {
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        reading_date: today,
        time_slot: 'After breakfast',
        value: 30
      })
      .expect(400);

    expect(response.body.error).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('POST /api/readings - should reject value above 600', async () => {
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        reading_date: today,
        time_slot: 'After breakfast',
        value: 700
      })
      .expect(400);

    expect(response.body.error).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('POST /api/readings - should reject non-integer value', async () => {
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        reading_date: today,
        time_slot: 'After breakfast',
        value: 100.5
      })
      .expect(400);

    expect(response.body.error).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('POST /api/readings - should reject future date', async () => {
    const tomorrowDate = new Date();
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrow = localDateKey(tomorrowDate);
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        reading_date: tomorrow,
        time_slot: 'After breakfast',
        value: 100
      })
      .expect(400);

    expect(response.body.error).toBe('Date cannot be in the future.');
  });

  test('POST /api/readings - should reject duplicate slot on same day', async () => {
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        reading_date: today,
        time_slot: 'Morning (fasting)',
        value: 110
      })
      .expect(400);

    expect(response.body.error).toBe('You already have an Morning (fasting) reading for this date.');
  });

  test('POST /api/readings - all four slots can be logged once per day', async () => {
    // Fill all four available slots for this date.
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ reading_date: yesterday, time_slot: 'Morning (fasting)', value: 90 });
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ reading_date: yesterday, time_slot: 'After breakfast', value: 120 });
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ reading_date: yesterday, time_slot: 'After lunch', value: 130 });
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ reading_date: yesterday, time_slot: 'After dinner', value: 140 });

    // Once all four slots are filled, the daily limit has priority over the
    // duplicate-slot check for any attempted fifth reading.
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        reading_date: yesterday,
        time_slot: 'After lunch',
        value: 150
      })
      .expect(400);

    expect(response.body.error).toBe('You can add only 4 readings per day.');
  });

  test('GET /api/readings - should return paginated readings', async () => {
    const response = await request(app)
      .get('/api/readings?page=1&limit=10')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    expect(response.body).toHaveProperty('readings');
    expect(response.body).toHaveProperty('pagination');
    expect(Array.isArray(response.body.readings)).toBe(true);
  });

  test('GET /api/readings - should filter by date', async () => {
    const response = await request(app)
      .get(`/api/readings?date=${today}`)
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    expect(response.body.readings.every(r => r.reading_date === today)).toBe(true);
  });
});

describe('Readings Update and Delete', () => {
  let readingId;
  const today = localDateKey(new Date());

  beforeAll(async () => {
    const result = await pool.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, value)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [userId, today, 'After breakfast', 120]
    );
    readingId = result.rows[0].id;
  });

  test('PUT /api/readings/:id - should update a reading', async () => {
    const response = await request(app)
      .put(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        reading_date: today,
        time_slot: 'After breakfast',
        value: 125
      })
      .expect(200);

    expect(response.body.value).toBe(125);
  });

  test('PUT /api/readings/:id - should reject update to duplicate slot', async () => {
    // First create another reading
    const result = await pool.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, value)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [userId, today, 'After lunch', 130]
    );
    const otherReadingId = result.rows[0].id;

    // Try to update other reading to After breakfast (duplicate)
    const response = await request(app)
      .put(`/api/readings/${otherReadingId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        reading_date: today,
        time_slot: 'After breakfast',
        value: 140
      })
      .expect(400);

    expect(response.body.error).toBe('You already have an After breakfast reading for this date.');
  });

  test('DELETE /api/readings/:id - should delete a reading', async () => {
    // Create a reading to delete
    const result = await pool.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, value)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [userId, today, 'After dinner', 150]
    );
    const deleteId = result.rows[0].id;

    const response = await request(app)
      .delete(`/api/readings/${deleteId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    expect(response.body.message).toBe('Reading deleted successfully');
  });

  test('DELETE /api/readings/:id - should return 404 for non-existent reading', async () => {
    const response = await request(app)
      .delete('/api/readings/999999')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(404);

    expect(response.body.error).toBe('Reading not found');
  });
});
