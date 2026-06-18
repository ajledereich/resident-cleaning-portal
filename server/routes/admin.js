const express    = require('express');
const router     = express.Router();
const jwt        = require('jsonwebtoken');
const multer     = require('multer');
const { parse }  = require('csv-parse/sync');
const { getPool, sql } = require('../db');
const requireAdmin = require('../middleware/requireAdmin');

const JWT_SECRET   = process.env.JWT_SECRET    || 'change-this-secret-in-production';
const ADMIN_USER   = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASS   = process.env.ADMIN_PASSWORD || 'changeme';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// ── POST /api/admin/login ─────────────────────────────────────
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (username !== ADMIN_USER || password !== ADMIN_PASS) {
    return res.status(401).json({ error: 'Invalid admin credentials.' });
  }
  const token = jwt.sign({ isAdmin: true, username }, JWT_SECRET, { expiresIn: '8h' });
  res.json({ token });
});

// ── GET /api/admin/buildings ──────────────────────────────────
router.get('/buildings', requireAdmin, async (_req, res) => {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT b.BuildingId, b.BuildingCode, b.BuildingName, b.Address, b.City, b.StateCode, b.ZipCode, b.IsActive,
           COUNT(u.UnitId) AS UnitCount
    FROM cleaning.Buildings b
    LEFT JOIN cleaning.Units u ON u.BuildingId = b.BuildingId
    GROUP BY b.BuildingId, b.BuildingCode, b.BuildingName, b.Address, b.City, b.StateCode, b.ZipCode, b.IsActive
    ORDER BY b.BuildingName
  `);
  res.json(result.recordset);
});

// ── POST /api/admin/buildings ─────────────────────────────────
router.post('/buildings', requireAdmin, async (req, res) => {
  const { buildingCode, buildingName, address, city, stateCode, zipCode } = req.body;
  if (!buildingCode || !buildingName || !address || !city || !stateCode || !zipCode) {
    return res.status(400).json({ error: 'All building fields are required.' });
  }
  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('BuildingCode', sql.NVarChar(20),  buildingCode.toUpperCase())
      .input('BuildingName', sql.NVarChar(120), buildingName)
      .input('Address',      sql.NVarChar(250), address)
      .input('City',         sql.NVarChar(80),  city)
      .input('StateCode',    sql.Char(2),        stateCode.toUpperCase())
      .input('ZipCode',      sql.Char(10),       zipCode)
      .query(`
        INSERT INTO cleaning.Buildings (BuildingCode, BuildingName, Address, City, StateCode, ZipCode)
        OUTPUT INSERTED.*
        VALUES (@BuildingCode, @BuildingName, @Address, @City, @StateCode, @ZipCode)
      `);
    res.status(201).json(result.recordset[0]);
  } catch (err) {
    if (err.number === 2627) return res.status(409).json({ error: 'Building code already exists.' });
    console.error('Create building error:', err);
    res.status(500).json({ error: 'Could not create building.' });
  }
});

// ── GET /api/admin/residents ──────────────────────────────────
router.get('/residents', requireAdmin, async (req, res) => {
  const { buildingId } = req.query;
  const pool = await getPool();
  const request = pool.request();
  if (buildingId) request.input('BuildingId', sql.Int, parseInt(buildingId));
  const result = await request.query(`
    SELECT r.ResidentId, r.FirstName, r.LastName, r.Email, r.Phone,
           r.LeaseStart, r.LeaseEnd, r.IsActive,
           CASE WHEN r.PasswordHash IS NOT NULL THEN 1 ELSE 0 END AS IsActivated,
           u.UnitNumber, b.BuildingName, b.BuildingCode
    FROM cleaning.Residents r
    JOIN cleaning.Units     u ON u.UnitId     = r.UnitId
    JOIN cleaning.Buildings b ON b.BuildingId = u.BuildingId
    ${buildingId ? 'WHERE b.BuildingId = @BuildingId' : ''}
    ORDER BY b.BuildingName, u.UnitNumber, r.LastName
  `);
  res.json(result.recordset);
});

// ── POST /api/admin/residents/upload ─────────────────────────
// CSV columns: FirstName, LastName, Email, Phone, UnitNumber, BuildingCode, LeaseStart, LeaseEnd
router.post('/residents/upload', requireAdmin, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

  let rows;
  try {
    rows = parse(req.file.buffer.toString('utf8'), {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
  } catch {
    return res.status(400).json({ error: 'Invalid CSV format.' });
  }

  const required = ['FirstName', 'LastName', 'Email', 'UnitNumber', 'BuildingCode', 'LeaseStart'];
  const missing  = required.filter(c => !Object.keys(rows[0] || {}).includes(c));
  if (missing.length) {
    return res.status(400).json({ error: `Missing columns: ${missing.join(', ')}` });
  }

  const results = { inserted: 0, skipped: 0, errors: [] };
  const pool = await getPool();

  for (const row of rows) {
    try {
      // Look up unit
      const unitResult = await pool.request()
        .input('UnitNumber',   sql.NVarChar(20), row.UnitNumber)
        .input('BuildingCode', sql.NVarChar(20),  row.BuildingCode.toUpperCase())
        .query(`
          SELECT u.UnitId FROM cleaning.Units u
          JOIN cleaning.Buildings b ON b.BuildingId = u.BuildingId
          WHERE u.UnitNumber = @UnitNumber AND b.BuildingCode = @BuildingCode AND u.IsActive = 1
        `);

      if (unitResult.recordset.length === 0) {
        results.errors.push(`Row ${results.inserted + results.skipped + 1}: Unit ${row.UnitNumber} in building ${row.BuildingCode} not found.`);
        results.skipped++;
        continue;
      }

      // Check for duplicate email
      const dupCheck = await pool.request()
        .input('Email', sql.NVarChar(200), row.Email)
        .query('SELECT ResidentId FROM cleaning.Residents WHERE Email = @Email');

      if (dupCheck.recordset.length > 0) {
        results.skipped++;
        results.errors.push(`Row ${results.inserted + results.skipped}: ${row.Email} already exists — skipped.`);
        continue;
      }

      await pool.request()
        .input('UnitId',     sql.Int,          unitResult.recordset[0].UnitId)
        .input('FirstName',  sql.NVarChar(80),  row.FirstName)
        .input('LastName',   sql.NVarChar(80),  row.LastName)
        .input('Email',      sql.NVarChar(200), row.Email)
        .input('Phone',      sql.NVarChar(30),  row.Phone || null)
        .input('LeaseStart', sql.Date,          row.LeaseStart)
        .input('LeaseEnd',   sql.Date,          row.LeaseEnd || null)
        .query(`
          INSERT INTO cleaning.Residents (UnitId, FirstName, LastName, Email, Phone, LeaseStart, LeaseEnd)
          VALUES (@UnitId, @FirstName, @LastName, @Email, @Phone, @LeaseStart, @LeaseEnd)
        `);

      results.inserted++;
    } catch (err) {
      results.errors.push(`Row error: ${err.message}`);
      results.skipped++;
    }
  }

  res.json(results);
});

// ── POST /api/admin/residents ─────────────────────────────────
router.post('/residents', requireAdmin, async (req, res) => {
  const { firstName, lastName, email, phone, unitNumber, buildingCode, leaseStart, leaseEnd } = req.body;
  if (!firstName || !lastName || !email || !unitNumber || !buildingCode || !leaseStart) {
    return res.status(400).json({ error: 'All required fields must be provided.' });
  }
  try {
    const pool = await getPool();
    const unitResult = await pool.request()
      .input('UnitNumber',   sql.NVarChar(20), unitNumber)
      .input('BuildingCode', sql.NVarChar(20),  buildingCode.toUpperCase())
      .query(`
        SELECT u.UnitId FROM cleaning.Units u
        JOIN cleaning.Buildings b ON b.BuildingId = u.BuildingId
        WHERE u.UnitNumber = @UnitNumber AND b.BuildingCode = @BuildingCode AND u.IsActive = 1
      `);

    if (unitResult.recordset.length === 0) {
      return res.status(404).json({ error: 'Unit not found for that building.' });
    }

    const result = await pool.request()
      .input('UnitId',     sql.Int,          unitResult.recordset[0].UnitId)
      .input('FirstName',  sql.NVarChar(80),  firstName)
      .input('LastName',   sql.NVarChar(80),  lastName)
      .input('Email',      sql.NVarChar(200), email)
      .input('Phone',      sql.NVarChar(30),  phone || null)
      .input('LeaseStart', sql.Date,          leaseStart)
      .input('LeaseEnd',   sql.Date,          leaseEnd || null)
      .query(`
        INSERT INTO cleaning.Residents (UnitId, FirstName, LastName, Email, Phone, LeaseStart, LeaseEnd)
        OUTPUT INSERTED.ResidentId
        VALUES (@UnitId, @FirstName, @LastName, @Email, @Phone, @LeaseStart, @LeaseEnd)
      `);

    res.status(201).json({ residentId: result.recordset[0].ResidentId });
  } catch (err) {
    if (err.number === 2627) return res.status(409).json({ error: 'A resident with this email already exists.' });
    console.error('Create resident error:', err);
    res.status(500).json({ error: 'Could not create resident.' });
  }
});

// ── PATCH /api/admin/residents/:id/status ────────────────────
router.patch('/residents/:id/status', requireAdmin, async (req, res) => {
  const { isActive } = req.body;
  if (typeof isActive !== 'boolean') {
    return res.status(400).json({ error: 'isActive (boolean) is required.' });
  }
  try {
    const pool = await getPool();
    await pool.request()
      .input('ResidentId', sql.Int, parseInt(req.params.id))
      .input('IsActive',   sql.Bit, isActive ? 1 : 0)
      .query(`
        UPDATE cleaning.Residents
        SET IsActive = @IsActive, UpdatedAt = SYSUTCDATETIME()
        WHERE ResidentId = @ResidentId
      `);
    res.json({ success: true });
  } catch (err) {
    console.error('Toggle resident error:', err);
    res.status(500).json({ error: 'Could not update resident.' });
  }
});

// ── PATCH /api/admin/buildings/:id/status ────────────────────
// Deactivating a building also deactivates all its residents.
router.patch('/buildings/:id/status', requireAdmin, async (req, res) => {
  const { isActive } = req.body;
  if (typeof isActive !== 'boolean') {
    return res.status(400).json({ error: 'isActive (boolean) is required.' });
  }
  try {
    const pool = await getPool();
    const buildingId = parseInt(req.params.id);

    await pool.request()
      .input('BuildingId', sql.Int, buildingId)
      .input('IsActive',   sql.Bit, isActive ? 1 : 0)
      .query(`
        UPDATE cleaning.Buildings
        SET IsActive = @IsActive
        WHERE BuildingId = @BuildingId
      `);

    // Cascade to all residents in this building when deactivating
    if (!isActive) {
      await pool.request()
        .input('BuildingId', sql.Int, buildingId)
        .query(`
          UPDATE cleaning.Residents
          SET IsActive = 0, UpdatedAt = SYSUTCDATETIME()
          WHERE UnitId IN (
            SELECT UnitId FROM cleaning.Units WHERE BuildingId = @BuildingId
          )
        `);
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Toggle building error:', err);
    res.status(500).json({ error: 'Could not update building.' });
  }
});

module.exports = router;
