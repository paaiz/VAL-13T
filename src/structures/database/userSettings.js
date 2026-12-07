const { db } = require("./connection");

const DEFAULT_USER_SETTINGS = {
  defaultCurrency: "USD",
  privateMode: false,
  hideRiotId: false,
  updatedAt: null,
};

const getUserSettings = (userId) => {
  if (!userId) return { ...DEFAULT_USER_SETTINGS };
  try {
    const row = db
      .prepare(
        "SELECT default_currency, private_mode, hide_riot_id, updated_at FROM user_settings WHERE user_id = ?",
      )
      .get(String(userId));
    if (!row) return { ...DEFAULT_USER_SETTINGS };
    return {
      defaultCurrency: row.default_currency || "USD",
      privateMode: Boolean(row.private_mode),
      hideRiotId: Boolean(row.hide_riot_id),
      updatedAt: row.updated_at ? Number(row.updated_at) : null,
    };
  } catch (_) {
    return { ...DEFAULT_USER_SETTINGS };
  }
};

const updateUserSettings = (userId, updates = {}) => {
  const current = getUserSettings(userId);
  const next = {
    defaultCurrency: updates.defaultCurrency ?? current.defaultCurrency,
    privateMode:
      typeof updates.privateMode === "boolean" ? updates.privateMode : current.privateMode,
    hideRiotId: typeof updates.hideRiotId === "boolean" ? updates.hideRiotId : current.hideRiotId,
    updatedAt: Date.now(),
  };

  db.prepare(
    `INSERT INTO user_settings (user_id, default_currency, private_mode, hide_riot_id, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       default_currency = excluded.default_currency,
       private_mode = excluded.private_mode,
       hide_riot_id = excluded.hide_riot_id,
       updated_at = excluded.updated_at`,
  ).run(
    String(userId),
    String(next.defaultCurrency || "USD").toUpperCase(),
    next.privateMode ? 1 : 0,
    next.hideRiotId ? 1 : 0,
    next.updatedAt,
  );

  return next;
};

const formatRiotTag = (userId, username) => {
  if (!username) return "[HIDDEN]";
  const settings = getUserSettings(userId);
  return settings.hideRiotId ? "[HIDDEN]" : username;
};

module.exports = {
  getUserSettings,
  updateUserSettings,
  formatRiotTag,
};
