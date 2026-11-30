import request from 'supertest';
import app from '../src/app.js';
import pool from '../src/config/db.js';

const email = 'profile_test@sweety.com';
let authToken;

beforeAll(async () => {
  await pool.query('DELETE FROM users WHERE email = $1', [email]);
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Profile Test User', email, password: 'Password123!' })
    .expect(201);
  authToken = response.body.token;
});

afterAll(async () => {
  await pool.query('DELETE FROM users WHERE email = $1', [email]);
  await pool.end();
});

describe('Health profile', () => {
  test('returns an empty profile for a new account', async () => {
    const response = await request(app)
      .get('/api/profile')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    expect(response.body.name).toBe('Profile Test User');
    expect(response.body.blood_group).toBeNull();
  });

  test('saves health details to the signed-in user profile', async () => {
    const profile = {
      name: 'Updated Profile User',
      date_of_birth: '1990-04-12',
      gender: 'Prefer not to say',
      blood_group: 'O+',
      height_cm: 168,
      weight_kg: 64.5,
      diabetes_type: 'Type 2',
      diagnosis_date: '2022-06-01',
      medications: 'Medication A',
      allergies: 'None known',
      care_notes: 'Discuss readings at next appointment.',
    };

    const response = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${authToken}`)
      .send(profile)
      .expect(200);

    expect(response.body).toMatchObject(profile);

    const saved = await request(app)
      .get('/api/profile')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);
    expect(saved.body.blood_group).toBe('O+');
    expect(saved.body.care_notes).toBe(profile.care_notes);
  });

  test('rejects invalid blood groups and unauthenticated access', async () => {
    await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ name: 'Profile Test User', blood_group: 'C+' })
      .expect(400);

    await request(app)
      .get('/api/profile')
      .expect(401);
  });
});
