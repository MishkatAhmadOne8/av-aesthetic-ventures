const session = require('express-session');
const { getDb } = require('../database/db');

class SQLiteSessionStore extends session.Store {
  constructor(options = {}) {
    super(options);
    this.ttl = options.ttl || 86400 * 7; // 7 days in seconds
    this.cleanupInterval = setInterval(() => this.cleanup(), 15 * 60 * 1000);
    if (this.cleanupInterval.unref) this.cleanupInterval.unref();
  }

  cleanup() {
    try {
      const db = getDb();
      db.prepare('DELETE FROM sessions WHERE expired < ?').run(Date.now());
    } catch (_) {}
  }

  get(sid, cb) {
    try {
      const db = getDb();
      const row = db.prepare('SELECT sess, expired FROM sessions WHERE sid = ?').get(sid);
      if (!row) return cb(null, null);
      if (row.expired < Date.now()) {
        this.destroy(sid, () => cb(null, null));
        return;
      }
      return cb(null, JSON.parse(row.sess));
    } catch (err) {
      return cb(err);
    }
  }

  set(sid, sess, cb) {
    try {
      const db = getDb();
      const maxAge = sess?.cookie?.maxAge || this.ttl * 1000;
      const expired = Date.now() + maxAge;
      db.prepare(`
        INSERT INTO sessions (sid, sess, expired) VALUES (?, ?, ?)
        ON CONFLICT(sid) DO UPDATE SET sess = excluded.sess, expired = excluded.expired
      `).run(sid, JSON.stringify(sess), expired);
      cb && cb(null);
    } catch (err) {
      cb && cb(err);
    }
  }

  destroy(sid, cb) {
    try {
      const db = getDb();
      db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid);
      cb && cb(null);
    } catch (err) {
      cb && cb(err);
    }
  }

  touch(sid, sess, cb) {
    this.set(sid, sess, cb);
  }
}

module.exports = { SQLiteSessionStore };
