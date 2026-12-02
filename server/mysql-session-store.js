const session = require("express-session");

class MySQLSessionStore extends session.Store {
  constructor(pool) {
    super();
    this.pool = pool;
    this.expiryCleanup = setInterval(() => {
      this.pool.execute("DELETE FROM sessions WHERE expires <= ?", [Math.floor(Date.now() / 1000)])
        .catch(error => console.error("Expired session cleanup failed:", error.message));
    }, 15 * 60 * 1000);
    this.expiryCleanup.unref();
  }

  expiryFor(sess) {
    if (sess.cookie && sess.cookie.expires) {
      return Math.floor(new Date(sess.cookie.expires).getTime() / 1000);
    }
    return Math.floor(Date.now() / 1000) + 24 * 60 * 60;
  }

  get(sessionId, callback) {
    this.pool.execute("SELECT expires, data FROM sessions WHERE session_id = ? LIMIT 1", [sessionId])
      .then(async ([rows]) => {
        const row = rows[0];
        if (!row) return callback(null, null);
        if (row.expires <= Math.floor(Date.now() / 1000)) {
          await this.destroy(sessionId, error => {
            if (error) console.error("Expired session removal failed:", error.message);
          });
          return callback(null, null);
        }
        callback(null, JSON.parse(row.data));
      })
      .catch(callback);
  }

  set(sessionId, sess, callback = () => {}) {
    const expires = this.expiryFor(sess);
    let data;
    try {
      data = JSON.stringify(sess);
    } catch (error) {
      callback(error);
      return;
    }
    this.pool.execute(
      `INSERT INTO sessions (session_id, expires, data) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE expires = VALUES(expires), data = VALUES(data)`,
      [sessionId, expires, data]
    ).then(() => callback()).catch(callback);
  }

  destroy(sessionId, callback = () => {}) {
    this.pool.execute("DELETE FROM sessions WHERE session_id = ?", [sessionId])
      .then(() => callback())
      .catch(callback);
  }

  touch(sessionId, sess, callback = () => {}) {
    this.pool.execute(
      "UPDATE sessions SET expires = ? WHERE session_id = ?",
      [this.expiryFor(sess), sessionId]
    ).then(() => callback()).catch(callback);
  }

  close() {
    clearInterval(this.expiryCleanup);
  }
}

module.exports = MySQLSessionStore;
