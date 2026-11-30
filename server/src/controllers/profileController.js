import pool from '../config/db.js';
import { getLocalDateString, isValidDateString } from '../utils/dateUtils.js';

let profileTableReady;
const ensureProfileTable = () => {
  profileTableReady ??= pool.query(`
    CREATE TABLE IF NOT EXISTS user_profiles (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      date_of_birth DATE,
      gender VARCHAR(40),
      blood_group VARCHAR(10) CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown')),
      height_cm NUMERIC(5,1) CHECK (height_cm IS NULL OR (height_cm >= 40 AND height_cm <= 250)),
      weight_kg NUMERIC(5,1) CHECK (weight_kg IS NULL OR (weight_kg >= 2 AND weight_kg <= 500)),
      diabetes_type VARCHAR(40),
      diagnosis_date DATE,
      medications TEXT,
      allergies TEXT,
      care_notes TEXT,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `).catch((error) => {
    profileTableReady = undefined;
    throw error;
  });
  return profileTableReady;
};

const profileFields = `
  u.id, u.name, u.email,
  p.date_of_birth, p.gender, p.blood_group,
  p.height_cm::double precision AS height_cm,
  p.weight_kg::double precision AS weight_kg,
  p.diabetes_type, p.diagnosis_date,
  p.medications, p.allergies, p.care_notes, p.updated_at
`;

export const getProfile = async (req, res) => {
  try {
    await ensureProfileTable();
    const result = await pool.query(
      `SELECT ${profileFields}
       FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'User not found' });
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get health profile error:', error);
    res.status(500).json({ error: 'Unable to load your profile right now' });
  }
};

export const updateProfile = async (req, res) => {
  const {
    name, date_of_birth, gender, blood_group, height_cm, weight_kg,
    diabetes_type, diagnosis_date, medications, allergies, care_notes,
  } = req.body;

  const allowedBloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];
  const allowedGenders = ['', 'Female', 'Male', 'Non-binary', 'Prefer not to say', 'Other'];
  const allowedDiabetesTypes = ['', 'Type 1', 'Type 2', 'Gestational', 'Prediabetes', 'Other', 'Not diagnosed'];
  const validDate = (value) => !value || (isValidDateString(value) && value <= getLocalDateString());
  const validMeasure = (value, min, max) => value === '' || value === null || value === undefined || (Number.isFinite(Number(value)) && Number(value) >= min && Number(value) <= max);

  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
    return res.status(400).json({ error: 'Please enter a name up to 100 characters.' });
  }
  if (blood_group && !allowedBloodGroups.includes(blood_group)) return res.status(400).json({ error: 'Choose a valid blood group.' });
  if (gender && !allowedGenders.includes(gender)) return res.status(400).json({ error: 'Choose a valid gender option.' });
  if (diabetes_type && !allowedDiabetesTypes.includes(diabetes_type)) return res.status(400).json({ error: 'Choose a valid diabetes type.' });
  if (!validDate(date_of_birth) || !validDate(diagnosis_date)) return res.status(400).json({ error: 'Dates must be valid and cannot be in the future.' });
  if (!validMeasure(height_cm, 40, 250) || !validMeasure(weight_kg, 2, 500)) return res.status(400).json({ error: 'Check that height and weight are within a valid range.' });
  const textFields = [medications, allergies, care_notes];
  if (textFields.some((value) => value != null && (typeof value !== 'string' || value.length > 2000))) {
    return res.status(400).json({ error: 'Health notes must be 2,000 characters or fewer.' });
  }

  const nullable = (value) => value === '' || value === undefined ? null : value;
  try {
    await ensureProfileTable();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('UPDATE users SET name = $1 WHERE id = $2', [name.trim(), req.user.id]);
      await client.query(
        `INSERT INTO user_profiles (
          user_id, date_of_birth, gender, blood_group, height_cm, weight_kg,
          diabetes_type, diagnosis_date, medications, allergies, care_notes, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, CURRENT_TIMESTAMP)
        ON CONFLICT (user_id) DO UPDATE SET
          date_of_birth = EXCLUDED.date_of_birth,
          gender = EXCLUDED.gender,
          blood_group = EXCLUDED.blood_group,
          height_cm = EXCLUDED.height_cm,
          weight_kg = EXCLUDED.weight_kg,
          diabetes_type = EXCLUDED.diabetes_type,
          diagnosis_date = EXCLUDED.diagnosis_date,
          medications = EXCLUDED.medications,
          allergies = EXCLUDED.allergies,
          care_notes = EXCLUDED.care_notes,
          updated_at = CURRENT_TIMESTAMP`,
        [req.user.id, nullable(date_of_birth), nullable(gender), nullable(blood_group), nullable(height_cm), nullable(weight_kg), nullable(diabetes_type), nullable(diagnosis_date), nullable(medications), nullable(allergies), nullable(care_notes)]
      );
      const result = await client.query(
        `SELECT ${profileFields}
         FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id
         WHERE u.id = $1`,
        [req.user.id]
      );
      await client.query('COMMIT');
      res.json(result.rows[0]);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Update health profile error:', error);
    res.status(500).json({ error: 'Unable to save your profile right now' });
  }
};
