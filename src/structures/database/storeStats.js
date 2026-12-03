const crypto = require("crypto");
const { db } = require("./connection");

const getStoreRotationDate = (timestampMs = Date.now()) => {
  // Align store rotation day with the 07:00 WIB (00:00 UTC) Riot daily store reset
  const shifted = new Date(timestampMs - 7 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(shifted);
};

const hashAccountId = (puuid) => {
  return crypto
    .createHash("sha256")
    .update(`val13t-store:${String(puuid || "unknown")}`)
    .digest("hex")
    .slice(0, 16);
};

const getTimeframeCutoff = (timeframe) => {
  const now = Date.now();
  if (timeframe === "today") {
    return { mode: "date", scanDate: getStoreRotationDate(now) };
  }
  if (timeframe === "7d") {
    return { mode: "since", sinceMs: now - 7 * 24 * 60 * 60 * 1000 };
  }
  if (timeframe === "30d") {
    return { mode: "since", sinceMs: now - 30 * 24 * 60 * 60 * 1000 };
  }
  return { mode: "all" };
};

const recordStoreAppearance = (puuid, skinEntries = []) => {
  if (!puuid || !Array.isArray(skinEntries) || skinEntries.length === 0) return false;

  const now = Date.now();
  const scanDate = getStoreRotationDate(now);
  const accountHash = hashAccountId(puuid);

  const insertScan = db.prepare(
    `INSERT OR IGNORE INTO store_scans (scan_date, account_hash, scanned_at) VALUES (?, ?, ?)`,
  );
  const scanRes = insertScan.run(scanDate, accountHash, now);

  // Deduplicated: only record the 4 skins once per account per daily rotation
  if (!scanRes.changes) return false;

  const insertAppearance = db.prepare(
    `INSERT OR IGNORE INTO store_appearances (scan_date, account_hash, skin_uuid, skin_name, scanned_at)
     VALUES (?, ?, ?, ?, ?)`,
  );

  for (const skin of skinEntries) {
    if (!skin?.uuid || !skin?.name || skin.name === "Unknown Skin") continue;
    insertAppearance.run(scanDate, accountHash, skin.uuid, skin.name, now);
  }

  return true;
};

const getStoreMetaTimestamps = () => {
  const row = db
    .prepare(`SELECT MIN(scanned_at) AS tracking_since, MAX(scanned_at) AS last_updated FROM store_scans`)
    .get();
  return {
    trackingSince: row?.tracking_since ? Number(row.tracking_since) : null,
    lastUpdated: row?.last_updated ? Number(row.last_updated) : null,
  };
};

const getStoreChanceStats = ({ timeframe = "all", sort = "desc", page = 1, perPage = 10 } = {}) => {
  const cutoff = getTimeframeCutoff(timeframe);
  const orderDir = sort === "asc" ? "ASC" : "DESC";
  const safePerPage = Math.max(1, Math.min(15, Number(perPage) || 10));

  let totalScans = 0;
  let allRows = [];

  if (cutoff.mode === "date") {
    totalScans =
      db.prepare(`SELECT COUNT(*) AS cnt FROM store_scans WHERE scan_date = ?`).get(cutoff.scanDate)
        ?.cnt || 0;
    allRows = db
      .prepare(
        `SELECT skin_uuid, MAX(skin_name) AS skin_name, COUNT(*) AS appearances, MAX(scanned_at) AS last_seen
         FROM store_appearances
         WHERE scan_date = ?
         GROUP BY skin_uuid
         ORDER BY appearances ${orderDir}, skin_name ASC`,
      )
      .all(cutoff.scanDate);
  } else if (cutoff.mode === "since") {
    totalScans =
      db.prepare(`SELECT COUNT(*) AS cnt FROM store_scans WHERE scanned_at >= ?`).get(cutoff.sinceMs)
        ?.cnt || 0;
    allRows = db
      .prepare(
        `SELECT skin_uuid, MAX(skin_name) AS skin_name, COUNT(*) AS appearances, MAX(scanned_at) AS last_seen
         FROM store_appearances
         WHERE scanned_at >= ?
         GROUP BY skin_uuid
         ORDER BY appearances ${orderDir}, skin_name ASC`,
      )
      .all(cutoff.sinceMs);
  } else {
    totalScans = db.prepare(`SELECT COUNT(*) AS cnt FROM store_scans`).get()?.cnt || 0;
    allRows = db
      .prepare(
        `SELECT skin_uuid, MAX(skin_name) AS skin_name, COUNT(*) AS appearances, MAX(scanned_at) AS last_seen
         FROM store_appearances
         GROUP BY skin_uuid
         ORDER BY appearances ${orderDir}, skin_name ASC`,
      )
      .all();
  }

  const uniqueSkins = allRows.length;
  const totalPages = Math.max(1, Math.ceil(uniqueSkins / safePerPage));
  const safePage = Math.max(1, Math.min(totalPages, Number(page) || 1));

  // Competition ranking (tied counts share the same rank: 1, 2, 2, 4)
  let prevCount = null;
  let prevRank = 0;
  const ranked = allRows.map((r, idx) => {
    const count = Number(r.appearances) || 0;
    const rank = prevCount !== null && count === prevCount ? prevRank : idx + 1;
    prevCount = count;
    prevRank = rank;
    const chance = totalScans > 0 ? (count / totalScans) * 100 : 0;
    return {
      uuid: r.skin_uuid,
      name: r.skin_name,
      count,
      chance,
      rank,
      lastSeen: r.last_seen ? Number(r.last_seen) : null,
    };
  });

  const start = (safePage - 1) * safePerPage;
  const skins = ranked.slice(start, start + safePerPage);
  const { trackingSince, lastUpdated } = getStoreMetaTimestamps();

  return {
    totalScans: Number(totalScans),
    uniqueSkins,
    page: safePage,
    totalPages,
    trackingSince,
    lastUpdated,
    skins,
  };
};

const getSkinStoreChance = (skinUuid, timeframe = "all") => {
  const cutoff = getTimeframeCutoff(timeframe);
  let totalScans = 0;
  let allGrouped = [];

  if (cutoff.mode === "date") {
    totalScans =
      db.prepare(`SELECT COUNT(*) AS cnt FROM store_scans WHERE scan_date = ?`).get(cutoff.scanDate)
        ?.cnt || 0;
    allGrouped = db
      .prepare(
        `SELECT skin_uuid, COUNT(*) AS appearances, MAX(scanned_at) AS last_seen
         FROM store_appearances
         WHERE scan_date = ?
         GROUP BY skin_uuid
         ORDER BY appearances DESC`,
      )
      .all(cutoff.scanDate);
  } else if (cutoff.mode === "since") {
    totalScans =
      db.prepare(`SELECT COUNT(*) AS cnt FROM store_scans WHERE scanned_at >= ?`).get(cutoff.sinceMs)
        ?.cnt || 0;
    allGrouped = db
      .prepare(
        `SELECT skin_uuid, COUNT(*) AS appearances, MAX(scanned_at) AS last_seen
         FROM store_appearances
         WHERE scanned_at >= ?
         GROUP BY skin_uuid
         ORDER BY appearances DESC`,
      )
      .all(cutoff.sinceMs);
  } else {
    totalScans = db.prepare(`SELECT COUNT(*) AS cnt FROM store_scans`).get()?.cnt || 0;
    allGrouped = db
      .prepare(
        `SELECT skin_uuid, COUNT(*) AS appearances, MAX(scanned_at) AS last_seen
         FROM store_appearances
         GROUP BY skin_uuid
         ORDER BY appearances DESC`,
      )
      .all();
  }

  const { trackingSince, lastUpdated } = getStoreMetaTimestamps();
  const idx = allGrouped.findIndex((r) => r.skin_uuid === skinUuid);
  const found = idx >= 0 ? allGrouped[idx] : null;
  const count = found ? Number(found.appearances) : 0;
  const chance = totalScans > 0 ? (count / totalScans) * 100 : 0;

  return {
    totalScans: Number(totalScans),
    uniqueSkins: allGrouped.length,
    count,
    chance,
    rank: idx >= 0 ? idx + 1 : null,
    lastSeen: found?.last_seen ? Number(found.last_seen) : null,
    trackingSince,
    lastUpdated,
  };
};

module.exports = {
  recordStoreAppearance,
  getStoreChanceStats,
  getSkinStoreChance,
};
