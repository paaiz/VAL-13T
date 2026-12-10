const { db } = require("./connection");
const { getSystemSetting, setSystemSetting } = require("./settings");

const MIN_ACTIVITY_DURATION_SEC = 15;
const MAX_ACTIVITY_DURATION_SEC = 3600;
const MAX_BOT_ACTIVITIES = 20;

const VALID_ACTIVITY_TYPES = {
  playing: "Playing",
  listening: "Listening",
  watching: "Watching",
  competing: "Competing",
  custom: "Custom",
};

const DEFAULT_ACTIVITIES = [
  { type: "Listening", text: "/help | /store", durationSec: 60 },
  { type: "Watching", text: "{servers} Servers & {users} Users", durationSec: 60 },
];

const normalizeActivityType = (raw) => {
  const key = String(raw || "").trim().toLowerCase();
  return VALID_ACTIVITY_TYPES[key] || null;
};

const clampDurationSec = (raw) => {
  const num = Number.parseInt(raw, 10);
  if (!Number.isFinite(num)) return 60;
  return Math.max(MIN_ACTIVITY_DURATION_SEC, Math.min(MAX_ACTIVITY_DURATION_SEC, num));
};

const ensureDefaultActivitiesSeeded = () => {
  const seeded = getSystemSetting("presence_seeded");
  const count = db.prepare("SELECT COUNT(*) AS cnt FROM bot_activities").get()?.cnt || 0;
  if (!seeded && count === 0) {
    const stmt = db.prepare(
      `INSERT INTO bot_activities (type, text, duration_sec, created_at) VALUES (?, ?, ?, ?)`,
    );
    const now = Date.now();
    for (const act of DEFAULT_ACTIVITIES) {
      stmt.run(act.type, act.text, act.durationSec, now);
    }
    setSystemSetting("presence_seeded", "1");
  }
};

const getBotActivities = () => {
  ensureDefaultActivitiesSeeded();
  return db
    .prepare(
      `SELECT id, type, text, duration_sec AS durationSec, created_at AS createdAt
       FROM bot_activities
       ORDER BY id ASC`,
    )
    .all()
    .map((row) => ({
      id: Number(row.id),
      type: row.type,
      text: row.text,
      durationSec: Number(row.durationSec) || 60,
      createdAt: Number(row.createdAt) || 0,
    }));
};

const addBotActivity = ({ type, text, durationSec = 60 }) => {
  ensureDefaultActivitiesSeeded();
  const normalizedType = normalizeActivityType(type);
  if (!normalizedType) {
    throw new Error("Invalid type! Use: `Playing`, `Listening`, `Watching`, `Competing`, or `Custom`.");
  }

  const cleanText = String(text || "").trim().slice(0, 120);
  if (!cleanText) {
    throw new Error("Activity text cannot be empty.");
  }

  const currentCount = db.prepare("SELECT COUNT(*) AS cnt FROM bot_activities").get()?.cnt || 0;
  if (currentCount >= MAX_BOT_ACTIVITIES) {
    throw new Error(`Maximum of ${MAX_BOT_ACTIVITIES} activities reached. Delete one first.`);
  }

  const clampedDuration = clampDurationSec(durationSec);
  const now = Date.now();
  const res = db
    .prepare(
      `INSERT INTO bot_activities (type, text, duration_sec, created_at) VALUES (?, ?, ?, ?)`,
    )
    .run(normalizedType, cleanText, clampedDuration, now);

  setSystemSetting("presence_seeded", "1");

  return {
    id: Number(res.lastInsertRowid),
    type: normalizedType,
    text: cleanText,
    durationSec: clampedDuration,
    createdAt: now,
  };
};

const removeBotActivity = (id) => {
  const numId = Number.parseInt(id, 10);
  if (!Number.isInteger(numId)) return false;
  const res = db.prepare(`DELETE FROM bot_activities WHERE id = ?`).run(numId);
  return res.changes > 0;
};

const updateBotActivityDuration = (id, durationSec) => {
  const numId = Number.parseInt(id, 10);
  if (!Number.isInteger(numId)) return null;
  const clampedDuration = clampDurationSec(durationSec);
  const res = db
    .prepare(`UPDATE bot_activities SET duration_sec = ? WHERE id = ?`)
    .run(clampedDuration, numId);
  if (!res.changes) return null;
  return { id: numId, durationSec: clampedDuration };
};

const getBotActivityById = (id) => {
  const numId = Number.parseInt(id, 10);
  if (!Number.isInteger(numId)) return null;
  const row = db
    .prepare(
      `SELECT id, type, text, duration_sec AS durationSec, created_at AS createdAt
       FROM bot_activities
       WHERE id = ?`,
    )
    .get(numId);
  if (!row) return null;
  return {
    id: Number(row.id),
    type: row.type,
    text: row.text,
    durationSec: Number(row.durationSec) || 60,
    createdAt: Number(row.createdAt) || 0,
  };
};

const updateBotActivity = (id, { type, text, durationSec }) => {
  const numId = Number.parseInt(id, 10);
  if (!Number.isInteger(numId)) {
    throw new Error("Invalid activity ID.");
  }

  const normalizedType = normalizeActivityType(type);
  if (!normalizedType) {
    throw new Error("Invalid type! Use: `Playing`, `Listening`, `Watching`, `Competing`, or `Custom`.");
  }

  const cleanText = String(text || "").trim().slice(0, 120);
  if (!cleanText) {
    throw new Error("Activity text cannot be empty.");
  }

  const clampedDuration = clampDurationSec(durationSec);
  const res = db
    .prepare(`UPDATE bot_activities SET type = ?, text = ?, duration_sec = ? WHERE id = ?`)
    .run(normalizedType, cleanText, clampedDuration, numId);

  if (!res.changes) {
    throw new Error(`Activity #${numId} was not found.`);
  }

  return {
    id: numId,
    type: normalizedType,
    text: cleanText,
    durationSec: clampedDuration,
  };
};

const resetBotActivities = () => {
  db.prepare(`DELETE FROM bot_activities`).run();
  const stmt = db.prepare(
    `INSERT INTO bot_activities (type, text, duration_sec, created_at) VALUES (?, ?, ?, ?)`,
  );
  const now = Date.now();
  for (const act of DEFAULT_ACTIVITIES) {
    stmt.run(act.type, act.text, act.durationSec, now);
  }
  setSystemSetting("presence_seeded", "1");
  return getBotActivities();
};

module.exports = {
  MIN_ACTIVITY_DURATION_SEC,
  MAX_ACTIVITY_DURATION_SEC,
  MAX_BOT_ACTIVITIES,
  VALID_ACTIVITY_TYPES,
  normalizeActivityType,
  getBotActivities,
  getBotActivityById,
  addBotActivity,
  updateBotActivity,
  removeBotActivity,
  updateBotActivityDuration,
  resetBotActivities,
};
