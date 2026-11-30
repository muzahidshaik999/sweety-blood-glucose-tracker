import request from 'supertest';
import app from '../src/app.js';
import pool from '../src/config/db.js';
import bcrypt from 'bcryptjs';

let authToken;
let userId;

beforeAll(async () => {
  // Clean up test user
  await pool.query('DELETE FROM users WHERE email = $1', ['test@sweety.com']);
});

afterAll(async () => {
  await pool.query('DELETE FROM users WHERE email = $1', ['test@sweety.com']);
  await pool.end();
});

describe('Authentication', () => {
  test('POST /api/auth/register - should register a new user', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'test@sweety.com',
        password: 'Password123!'
      })
      .expect(201);

    expect(response.body).toHaveProperty('user');
    expect(response.body).toHaveProperty('token');
    expect(response.body.user.email).toBe('test@sweety.com');
    expect(response.body.user.name).toBe('Test User');

    authToken = response.body.token;
    userId = response.body.user.id;
  });

  test('POST /api/auth/register - should reject duplicate email', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User 2',
        email: 'test@sweety.com',
        password: 'Password123!'
      })
      .expect(400);

    expect(response.body.error).toBe('Email already registered');
  });

  test('POST /api/auth/register - should reject short password', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User 3',
        email: 'test3@sweety.com',
        password: '123'
      })
      .expect(400);

    expect(response.body.error).toBe('Password must be at least 6 characters long');
  });

  test('POST /api/auth/login - should login with valid credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@sweety.com',
        password: 'Password123!'
      })
      .expect(200);

    expect(response.body).toHaveProperty('user');
    expect(response.body).toHaveProperty('token');
    authToken = response.body.token;
  });

  test('POST /api/auth/login - should reject invalid password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@sweety.com',
        password: 'WrongPassword'
      })
      .expect(401);

    expect(response.body.error).toBe('Invalid email or password');
  });

  test('POST /api/auth/login - should reject non-existent user', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'nonexistent@sweety.com',
        password: 'Password123!'
      })
      .expect(401);

    expect(response.body.error).toBe('Invalid email or password');
  });

  test('GET /api/auth/profile - should return user profile with valid token', async () => {
    const response = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    expect(response.body.id).toBe(userId);
    expect(response.body.email).toBe('test@sweety.com');
    expect(response.body.name).toBe('Test User');
  });

  test('GET /api/auth/profile - should reject without token', async () => {
    const response = await request(app)
      .get('/api/auth/profile')
      .expect(401);

    expect(response.body.error).toBe('Access token required');
  });
});