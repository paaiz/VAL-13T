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

module.exports = {
  logCommandUsage,
  getCommandStats,
  getDailyCommandTrend,
  clearOldCommandLogs,
};
