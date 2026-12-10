const { db } = require("./connection");

const stmtLogCommand = db.prepare(`
  INSERT INTO command_logs (command_name, user_id, guild_id, created_at)
  VALUES (?, ?, ?, ?)
`);

const stmtClearOldLogs = db.prepare("DELETE FROM command_logs WHERE created_at < ?");

const logCommandUsage = (commandName, userId, guildId = null) => {
  try {
    stmtLogCommand.run(
      String(commandName),
      String(userId),
      guildId ? String(guildId) : null,
      Date.now(),
    );
  } catch (_) {}
};

const getCommandStats = (timeframe = "all", registeredCommands = []) => {
  let since = 0;
  const now = Date.now();
  const tf = String(timeframe || "").toLowerCase();

  if (tf === "24h" || tf === "today" || tf === "day") {
    since = now - 24 * 60 * 60 * 1000;
  } else if (tf === "7d" || tf === "week") {
    since = now - 7 * 24 * 60 * 60 * 1000;
  } else if (tf === "30d" || tf === "month") {
    since = now - 30 * 24 * 60 * 60 * 1000;
  }

  const overviewStmt = db.prepare(`
    SELECT
      COUNT(*) AS total_commands,
      COUNT(DISTINCT user_id) AS unique_users,
      COUNT(DISTINCT guild_id) AS unique_guilds
    FROM command_logs
    WHERE created_at >= ?
  `);
  const overview = overviewStmt.get(since) || {
    total_commands: 0,
    unique_users: 0,
    unique_guilds: 0,
  };

  const allCommandsStmt = db.prepare(`
    SELECT command_name, COUNT(*) AS count
    FROM command_logs
    WHERE created_at >= ?
    GROUP BY command_name
    ORDER BY count DESC
  `);
  const loggedRows = allCommandsStmt.all(since) || [];

  // Aggregate by base slash command name (e.g. "/wishlist add" -> "/wishlist") and merge all registered commands (including 0-use & future commands)
  const countsMap = new Map();
  for (const name of registeredCommands) {
    const key = name.startsWith("/") ? name.toLowerCase() : `/${name.toLowerCase()}`;
    countsMap.set(key, 0);
  }
  for (const row of loggedRows) {
    const baseName = String(row.command_name || "").trim().split(/\s+/)[0].toLowerCase();
    if (!baseName) continue;
    countsMap.set(baseName, (countsMap.get(baseName) || 0) + (row.count || 0));
  }

  const allCommands = Array.from(countsMap.entries())
    .map(([command_name, count]) => ({ command_name, count }))
    .sort((a, b) => b.count - a.count || a.command_name.localeCompare(b.command_name));

  const topCommands = allCommands.slice(0, 10);

  const dbTotalsStmt = db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM accounts) AS total_accounts,
      (SELECT COUNT(DISTINCT user_id) FROM accounts) AS total_users,
      (SELECT COUNT(*) FROM accounts WHERE daily_dm = 1) AS auto_dm_accounts,
      (SELECT COUNT(*) FROM wishlists) AS total_wishlists,
      (SELECT COUNT(DISTINCT user_id) FROM wishlists) AS users_with_wishlist
  `);
  const dbTotals = dbTotalsStmt.get() || {
    total_accounts: 0,
    total_users: 0,
    auto_dm_accounts: 0,
    total_wishlists: 0,
    users_with_wishlist: 0,
  };

  return {
    timeframe: tf || "all",
    since,
    overview,
    topCommands,
    allCommands,
    dbTotals,
  };
};

const clearOldCommandLogs = (daysToKeep = 90) => {
  const cutoff = Date.now() - daysToKeep * 24 * 60 * 60 * 1000;
  stmtClearOldLogs.run(cutoff);
};

const getDailyCommandTrend = (days = 7) => {
  const safeDays = Math.max(2, Math.min(30, Number(days) || 7));
  const since = Date.now() - safeDays * 24 * 60 * 60 * 1000;
  const rows = db
    .prepare("SELECT created_at FROM command_logs WHERE created_at >= ?")
    .all(since);

  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const buckets = new Map();
  for (let i = safeDays - 1; i >= 0; i--) {
    const key = fmt.format(new Date(Date.now() - i * 86400 * 1000));
    buckets.set(key, 0);
  }

  for (const row of rows) {
    const key = fmt.format(new Date(row.created_at));
    if (buckets.has(key)) {
      buckets.set(key, buckets.get(key) + 1);
    }
  }

  return Array.from(buckets.entries()).map(([date, count]) => ({
    date,
    label: date.slice(5), // MM-DD
    count,
  }));
};

const IGNORED_COMPONENT_PREFIXES = ["analytics-", "guild_list_", "activity-"];

const COMPONENT_LABELS = {
  "store-switch-btn": "Switch Account (/store)",
  "nightmarket-switch-btn": "Switch Account (/nightmarket)",
  "nightmarket-flip": "Flip Card (/nightmarket)",
  "nightmarket-reveal-all": "Show All (/nightmarket)",
  "balances-switch-btn": "Switch Account (/balances)",
  "wishlist-switch-btn": "Switch Account (/wishlist)",
  "notif-switch-btn": "Switch Account (/notification)",
  "store-video-select": "Watch Video (/store)",
  "store-video-level": "Video Level (/store)",
  "skin-chroma-select": "Switch Chroma (/skin)",
  "skin-video-select": "Watch Video (/skin)",
  "skin-wishlist-btn": "Add Wishlist (/skin)",
  "wishlist-add-btn": "Add Skin Modal (/wishlist)",
  "wishlist-remove": "Remove Skin (/wishlist)",
  "notif-toggle-dailydm": "Toggle Daily DM (/notification)",
  "notif-test-dm": "Send Test DM (/notification)",
  "vp-currency-select": "Switch Currency (/vp-calculator)",
  "store-chance-btn": "Controls (/store-chance)",
  "store-chance-tf": "Timeframe (/store-chance)",
  "store-chance-search": "Search Skin (/store-chance)",
  "nightmarket-chance-btn": "Controls (/nightmarket-chance)",
  "nightmarket-chance-tf": "Timeframe (/nightmarket-chance)",
  "nightmarket-chance-search": "Search Skin (/nightmarket-chance)",
  "settings-btn": "Toggle Setting (/settings)",
  "settings-currency": "Default Currency (/settings)",
  "help-menu": "Category Menu (/help)",
  open_login_modal: "Paste Redirect URL (/login)",
  valorant_login_modal: "Submit Login Modal (/login)",
  feedback_modal: "Submit Feedback (/feedback)",
};

const stmtLogComponent = db.prepare(`
  INSERT INTO component_logs (component_id, component_type, user_id, guild_id, created_at)
  VALUES (?, ?, ?, ?, ?)
`);

const logComponentUsage = (rawCustomId, componentType, userId, guildId = null) => {
  try {
    const baseId = String(rawCustomId || "").split(":")[0].trim();
    if (!baseId) return;
    if (IGNORED_COMPONENT_PREFIXES.some((prefix) => baseId.startsWith(prefix))) return;

    stmtLogComponent.run(
      baseId,
      String(componentType || "button"),
      userId ? String(userId) : null,
      guildId ? String(guildId) : null,
      Date.now(),
    );
  } catch (_) {}
};

const getComponentStats = (timeframe = "all", limit = 10) => {
  let since = 0;
  const now = Date.now();
  const tf = String(timeframe || "").toLowerCase();

  if (tf === "24h" || tf === "today" || tf === "day") {
    since = now - 24 * 60 * 60 * 1000;
  } else if (tf === "7d" || tf === "week") {
    since = now - 7 * 24 * 60 * 60 * 1000;
  } else if (tf === "30d" || tf === "month") {
    since = now - 30 * 24 * 60 * 60 * 1000;
  }

  const totals = db
    .prepare(
      `SELECT COUNT(*) AS total_interactions, COUNT(DISTINCT user_id) AS unique_users
       FROM component_logs
       WHERE created_at >= ?`,
    )
    .get(since) || { total_interactions: 0, unique_users: 0 };

  const typeRows = db
    .prepare(
      `SELECT component_type, COUNT(*) AS count
       FROM component_logs
       WHERE created_at >= ?
       GROUP BY component_type`,
    )
    .all(since);

  const byType = { buttons: 0, selectMenus: 0, modals: 0 };
  for (const r of typeRows) {
    const t = String(r.component_type || "").toLowerCase();
    if (t.includes("select")) byType.selectMenus += Number(r.count) || 0;
    else if (t.includes("modal")) byType.modals += Number(r.count) || 0;
    else byType.buttons += Number(r.count) || 0;
  }

  const rows = db
    .prepare(
      `SELECT component_id, COUNT(*) AS count, COUNT(DISTINCT user_id) AS unique_users
       FROM component_logs
       WHERE created_at >= ?
       GROUP BY component_id
       ORDER BY count DESC
       LIMIT ?`,
    )
    .all(since, Math.max(1, Math.min(20, Number(limit) || 10)));

  const totalInteractions = Number(totals.total_interactions) || 0;
  const topComponents = rows.map((r) => {
    const count = Number(r.count) || 0;
    return {
      id: r.component_id,
      label: COMPONENT_LABELS[r.component_id] || r.component_id,
      count,
      uniqueUsers: Number(r.unique_users) || 0,
      sharePct: totalInteractions > 0 ? ((count / totalInteractions) * 100).toFixed(1) : "0.0",
    };
  });

  let settingsAdoption = {
    totalConfigured: 0,
    privateMode: 0,
    hideRiotId: 0,
    customCurrency: 0,
  };
  try {
    const row = db
      .prepare(
        `SELECT
          COUNT(*) AS total_configured,
          SUM(CASE WHEN private_mode = 1 THEN 1 ELSE 0 END) AS private_mode,
          SUM(CASE WHEN hide_riot_id = 1 THEN 1 ELSE 0 END) AS hide_riot_id,
          SUM(CASE WHEN default_currency IS NOT NULL AND default_currency != 'USD' THEN 1 ELSE 0 END) AS custom_currency
         FROM user_settings`,
      )
      .get();
    if (row) {
      settingsAdoption = {
        totalConfigured: Number(row.total_configured) || 0,
        privateMode: Number(row.private_mode) || 0,
        hideRiotId: Number(row.hide_riot_id) || 0,
        customCurrency: Number(row.custom_currency) || 0,
      };
    }
  } catch (_) {}

  return {
    totalInteractions,
    uniqueUsers: Number(totals.unique_users) || 0,
    byType,
    topComponents,
    settingsAdoption,
  };
};

module.exports = {
  logCommandUsage,
  getCommandStats,
  getDailyCommandTrend,
  clearOldCommandLogs,
  logComponentUsage,
  getComponentStats,
};
