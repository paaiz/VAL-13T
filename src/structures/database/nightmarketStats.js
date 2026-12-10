const crypto = require("crypto");
const { db } = require("./connection");

const getNightmarketCycleId = (expiresAtSec = null) => {
  // Round end timestamp to the nearest 12 hours, then take UTC YYYY-MM-DD
  // so small clock/latency differences across players map to the exact same Night.Market cycle.
  const targetMs = expiresAtSec ? Number(expiresAtSec) * 1000 : Date.now();
  const roundedMs = Math.round(targetMs / (12 * 60 * 60 * 1000)) * (12 * 60 * 60 * 1000);
  return new Date(roundedMs).toISOString().slice(0, 10);
};

const hashAccountId = (puuid) => {
  return crypto
    .createHash("sha256")
    .update(`val13t-nm:${String(puuid || "unknown")}`)
    .digest("hex")
    .slice(0, 16);
};

const recordNightmarketAppearance = (puuid, expiresAtSec, skinEntries = []) => {
  if (!puuid || !Array.isArray(skinEntries) || skinEntries.length === 0) return false;

  const now = Date.now();
  const cycleId = getNightmarketCycleId(expiresAtSec);
  const accountHash = hashAccountId(puuid);

  const insertScan = db.prepare(
    `INSERT OR IGNORE INTO nightmarket_scans (cycle_id, account_hash, scanned_at) VALUES (?, ?, ?)`,
  );
  const scanRes = insertScan.run(cycleId, accountHash, now);

  // Deduplicated: record each account's 6 Night.Market skins once per Night.Market cycle
  if (!scanRes.changes) return false;

  const insertAppearance = db.prepare(
    `INSERT OR IGNORE INTO nightmarket_appearances (cycle_id, account_hash, skin_uuid, skin_name, discount_percent, scanned_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );

  for (const skin of skinEntries) {
    if (!skin?.uuid || !skin?.name || skin.name === "Unknown Skin") continue;
    const discount = Math.max(0, Math.min(100, Math.round(Number(skin.discountPercent) || 0)));
    insertAppearance.run(cycleId, accountHash, skin.uuid, skin.name, discount, now);
  }

  return true;
};

const getNightmarketMeta = () => {
  const row = db
    .prepare(
      `SELECT MIN(scanned_at) AS tracking_since,
              MAX(scanned_at) AS last_updated,
              MAX(cycle_id) AS latest_cycle,
              COUNT(DISTINCT cycle_id) AS total_cycles
       FROM nightmarket_scans`,
    )
    .get();
  return {
    trackingSince: row?.tracking_since ? Number(row.tracking_since) : null,
    lastUpdated: row?.last_updated ? Number(row.last_updated) : null,
    latestCycle: row?.latest_cycle || null,
    totalCycles: Number(row?.total_cycles) || 0,
  };
};

const getNightmarketChanceStats = ({
  timeframe = "current",
  sort = "desc",
  page = 1,
  perPage = 10,
} = {}) => {
  const orderDir = sort === "asc" ? "ASC" : "DESC";
  const safePerPage = Math.max(1, Math.min(15, Number(perPage) || 10));
  const meta = getNightmarketMeta();

  let totalScans = 0;
  let allRows = [];

  if (timeframe === "current" && meta.latestCycle) {
    totalScans =
      db
        .prepare(`SELECT COUNT(*) AS cnt FROM nightmarket_scans WHERE cycle_id = ?`)
        .get(meta.latestCycle)?.cnt || 0;
    allRows = db
      .prepare(
        `SELECT skin_uuid,
                MAX(skin_name) AS skin_name,
                COUNT(*) AS appearances,
                AVG(discount_percent) AS avg_discount,
                MAX(discount_percent) AS max_discount,
                MAX(scanned_at) AS last_seen
         FROM nightmarket_appearances
         WHERE cycle_id = ?
         GROUP BY skin_uuid
         ORDER BY appearances ${orderDir}, skin_name ASC`,
      )
      .all(meta.latestCycle);
  } else if (timeframe === "all") {
    totalScans = db.prepare(`SELECT COUNT(*) AS cnt FROM nightmarket_scans`).get()?.cnt || 0;
    allRows = db
      .prepare(
        `SELECT skin_uuid,
                MAX(skin_name) AS skin_name,
                COUNT(*) AS appearances,
                AVG(discount_percent) AS avg_discount,
                MAX(discount_percent) AS max_discount,
                MAX(scanned_at) AS last_seen
         FROM nightmarket_appearances
         GROUP BY skin_uuid
         ORDER BY appearances ${orderDir}, skin_name ASC`,
      )
      .all();
  }

  const uniqueSkins = allRows.length;
  const totalPages = Math.max(1, Math.ceil(uniqueSkins / safePerPage));
  const safePage = Math.max(1, Math.min(totalPages, Number(page) || 1));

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
      avgDiscount: r.avg_discount != null ? Number(r.avg_discount) : 0,
      maxDiscount: r.max_discount != null ? Number(r.max_discount) : 0,
      rank,
      lastSeen: r.last_seen ? Number(r.last_seen) : null,
    };
  });

  const start = (safePage - 1) * safePerPage;
  const skins = ranked.slice(start, start + safePerPage);

  return {
    totalScans: Number(totalScans),
    uniqueSkins,
    totalCycles: meta.totalCycles,
    latestCycle: meta.latestCycle,
    page: safePage,
    totalPages,
    trackingSince: meta.trackingSince,
    lastUpdated: meta.lastUpdated,
    skins,
  };
};

const getSkinNightmarketChance = (skinUuid, timeframe = "current") => {
  const meta = getNightmarketMeta();
  let totalScans = 0;
  let allRows = [];

  if (timeframe === "current" && meta.latestCycle) {
    totalScans =
      db
        .prepare(`SELECT COUNT(*) AS cnt FROM nightmarket_scans WHERE cycle_id = ?`)
        .get(meta.latestCycle)?.cnt || 0;
    allRows = db
      .prepare(
        `SELECT skin_uuid,
                COUNT(*) AS appearances,
                AVG(discount_percent) AS avg_discount,
                MAX(discount_percent) AS max_discount,
                MIN(discount_percent) AS min_discount,
                MAX(scanned_at) AS last_seen
         FROM nightmarket_appearances
         WHERE cycle_id = ?
         GROUP BY skin_uuid
         ORDER BY appearances DESC, skin_uuid ASC`,
      )
      .all(meta.latestCycle);
  } else if (timeframe === "all") {
    totalScans = db.prepare(`SELECT COUNT(*) AS cnt FROM nightmarket_scans`).get()?.cnt || 0;
    allRows = db
      .prepare(
        `SELECT skin_uuid,
                COUNT(*) AS appearances,
                AVG(discount_percent) AS avg_discount,
                MAX(discount_percent) AS max_discount,
                MIN(discount_percent) AS min_discount,
                MAX(scanned_at) AS last_seen
         FROM nightmarket_appearances
         GROUP BY skin_uuid
         ORDER BY appearances DESC, skin_uuid ASC`,
      )
      .all();
  }

  let prevCount = null;
  let prevRank = 0;
  let found = null;

  for (let i = 0; i < allRows.length; i++) {
    const row = allRows[i];
    const cnt = Number(row.appearances) || 0;
    const rank = prevCount !== null && cnt === prevCount ? prevRank : i + 1;
    prevCount = cnt;
    prevRank = rank;

    if (row.skin_uuid === skinUuid) {
      found = {
        count: cnt,
        rank,
        avgDiscount: row.avg_discount != null ? Number(row.avg_discount) : null,
        maxDiscount: row.max_discount != null ? Number(row.max_discount) : null,
        minDiscount: row.min_discount != null ? Number(row.min_discount) : null,
        lastSeen: row.last_seen ? Number(row.last_seen) : null,
      };
      break;
    }
  }

  const count = found ? found.count : 0;
  const chance = totalScans > 0 ? (count / totalScans) * 100 : 0;

  return {
    count,
    totalScans: Number(totalScans),
    chance,
    avgDiscount: found ? found.avgDiscount : null,
    maxDiscount: found ? found.maxDiscount : null,
    minDiscount: found ? found.minDiscount : null,
    rank: found ? found.rank : null,
    uniqueSkins: allRows.length,
    lastSeen: found ? found.lastSeen : null,
    trackingSince: meta.trackingSince,
    lastUpdated: meta.lastUpdated,
  };
};

module.exports = {
  getNightmarketCycleId,
  recordNightmarketAppearance,
  getNightmarketMeta,
  getNightmarketChanceStats,
  getSkinNightmarketChance,
};
