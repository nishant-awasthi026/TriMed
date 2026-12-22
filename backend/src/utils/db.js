const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const config = require('../config/config');

fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });

const db = new Database(config.dbPath);

// tuning, see database README
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

// create tables + indexes if missing
const schema = fs.readFileSync(config.schemaPath, 'utf8');
db.exec(schema);

function closeDb() {
  if (db.open) {
    db.pragma('optimize');
    db.close();
  }
}

process.on('exit', closeDb);
process.on('SIGINT', () => process.exit(0));
process.on('SIGTERM', () => process.exit(0));

module.exports = db;
