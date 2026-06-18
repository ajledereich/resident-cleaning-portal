const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getPool, sql } = require('../db');

const JWT_SECRET  = process.env.JWT_SECRET  || 'change-this-secret-in-production';
const JWT_EXPIRES = '7d';

// POST /api/auth/register
// Resident must already exist in the DB (pre-loaded by admin).
// They just set their password on first registration.
router.post('/register', async (req, res) => {
  const { email, password, confirmPassword } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ error: 'Passwords do not match.' });
  }

  try {
    const pool = await getPool();

    // Look up pre-loaded resident by email
    const result = await pool.request()
      .input('Email', sql.NVarChar(200), email)
      .query(`
        SELECT r.ResidentId, r.FirstName, r.LastName, r.Email, r.PasswordHash,
               u.UnitNumber, b.BuildingName
        FROM cleaning.Residents r
        JOIN cleaning.Units     u ON u.UnitId     = r.UnitId
        JOIN cleaning.Buildings b ON b.BuildingId = u.BuildingId
        WHERE r.Email = @Email AND r.IsActive = 1
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({
        error: 'No account found for this email. Please contact the leasing office.',
      });
    }

    const resident = result.recordset[0];

    if (resident.PasswordHash) {
      return res.status(409).json({
        error: 'This account is already registered. Please sign in instead.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await pool.request()
      .input('Email',        sql.NVarChar(200), email)
      .input('PasswordHash', sql.NVarChar(255), passwordHash)
      .query(`
        UPDATE cleaning.Residents
        SET PasswordHash = @PasswordHash, UpdatedAt = SYSUTCDATETIME()
        WHERE Email = @Email
      `);

    const token = jwt.sign(
      { residentId: resident.ResidentId, email: resident.Email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES }
    );

    res.status(201).json({
      token,
      resident: {
        residentId:   resident.ResidentId,
        firstName:    resident.FirstName,
        lastName:     resident.LastName,
        email:        resident.Email,
        unitNumber:   resident.UnitNumber,
        buildingName: resident.BuildingName,
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('Email', sql.NVarChar(200), email)
      .query(`
        SELECT r.ResidentId, r.FirstName, r.LastName, r.Email, r.PasswordHash,
               u.UnitNumber, b.BuildingName
        FROM cleaning.Residents r
        JOIN cleaning.Units     u ON u.UnitId     = r.UnitId
        JOIN cleaning.Buildings b ON b.BuildingId = u.BuildingId
        WHERE r.Email = @Email AND r.IsActive = 1
      `);

    if (result.recordset.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const resident = result.recordset[0];

    if (!resident.PasswordHash) {
      return res.status(401).json({
        error: 'Account not activated yet. Please register first.',
      });
    }

    const valid = await bcrypt.compare(password, resident.PasswordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { residentId: resident.ResidentId, email: resident.Email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES }
    );

    res.json({
      token,
      resident: {
        residentId:   resident.ResidentId,
        firstName:    resident.FirstName,
        lastName:     resident.LastName,
        email:        resident.Email,
        unitNumber:   resident.UnitNumber,
        buildingName: resident.BuildingName,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

module.exports = router;
