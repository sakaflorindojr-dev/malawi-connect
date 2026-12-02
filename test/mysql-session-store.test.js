const assert = require("node:assert/strict");
const test = require("node:test");
const MySQLSessionStore = require("../server/mysql-session-store");

function callbackResult(action) {
  return new Promise((resolve, reject) => {
    action((error, result) => error ? reject(error) : resolve(result));
  });
}

test("session store persists, loads, touches, and removes MySQL sessions", async () => {
  const calls = [];
  const pool = {
    execute: async (sql, params) => {
      calls.push({ sql, params });
      if (sql.startsWith("SELECT")) {
        return [[{ expires: Math.floor(Date.now() / 1000) + 3600, data: '{"user":{"id":4}}' }]];
      }
      return [{ affectedRows: 1 }];
    }
  };
  const store = new MySQLSessionStore(pool);
  store.close();
  const expires = new Date(Date.now() + 60 * 60 * 1000);
  const sess = { cookie: { expires }, user: { id: 4 } };

  await callbackResult(callback => store.set("session-id", sess, callback));
  assert.deepEqual(await callbackResult(callback => store.get("session-id", callback)), { user: { id: 4 } });
  await callbackResult(callback => store.touch("session-id", sess, callback));
  await callbackResult(callback => store.destroy("session-id", callback));

  assert.match(calls[0].sql, /INSERT INTO sessions/);
  assert.match(calls[1].sql, /SELECT expires, data FROM sessions/);
  assert.match(calls[2].sql, /UPDATE sessions SET expires/);
  assert.match(calls[3].sql, /DELETE FROM sessions/);
});

test("session store reports corrupted session data", async () => {
  const store = new MySQLSessionStore({
    execute: async () => [[{ expires: Math.floor(Date.now() / 1000) + 3600, data: "not-json" }]]
  });
  store.close();
  await assert.rejects(callbackResult(callback => store.get("session-id", callback)), SyntaxError);
});
