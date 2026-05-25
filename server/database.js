const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'simulation.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp TEXT NOT NULL,
      supersaturation REAL NOT NULL,
      particle_composition TEXT NOT NULL,
      is_insoluble INTEGER NOT NULL DEFAULT 0,
      total_particles REAL NOT NULL,
      activated_particles REAL NOT NULL,
      activation_fraction REAL NOT NULL,
      critical_diameter_50 REAL,
      critical_supersaturation_50 REAL,
      critical_diameter_90 REAL,
      critical_supersaturation_90 REAL,
      mode_summary_json TEXT NOT NULL,
      bins_json TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS simulation_params (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      snapshot_id INTEGER,
      median_diameter REAL,
      sigma REAL,
      total_number INTEGER,
      composition TEXT,
      supersaturation REAL,
      FOREIGN KEY (snapshot_id) REFERENCES snapshots(id)
    )
  `);
});

function runQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

function getQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function allQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

module.exports = {
  runQuery,
  getQuery,
  allQuery
};
