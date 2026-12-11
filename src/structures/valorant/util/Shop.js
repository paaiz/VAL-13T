const axios = require("axios").default;
const fs = require("fs");
const path = require("path");

const skinTier = require("../../../assets/json/tier.json");
const {
  RIOT_AUTH_URL,
  RIOT_SWITCH_AUTH_URL,
  getUser,
  reauthorizeUser,
  checkAccountStatus,
  getRiotVersionData,
  getShard,
} = require("../Valorant");
const {
  getAccountByPuuid,
  getFallbackAccounts,
  updateAccountSession,
  recordStoreAppearance,
  recordNightmarketAppearance,
} = require("../../database/Database");
const { loadWeaponSkins, getCachedSkins } = require("./Cache");
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const buildReloginComponents = (errMessage = "") => {
  const msg = String(errMessage || "").toLowerCase();
  const isAuthError =
    msg.includes("not logged in") ||
    msg.includes("session has expired") ||
    msg.includes("bad_claims") ||
    msg.includes("re-authenticate");

  if (!isAuthError) return [];

  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel("Link Account").setURL(RIOT_AUTH_URL),
      new ButtonBuilder()
        .setStyle(ButtonStyle.Link)
        .setLabel("Add Account")
        .setURL(RIOT_SWITCH_AUTH_URL),
      new ButtonBuilder()
        .setStyle(ButtonStyle.Primary)
        .setCustomId("open_login_modal")
        .setLabel("Paste Redirect URL"),
    ),
  ];
};

const VP_UUID = "85ad13f7-3d1b-5128-9eb2-7cd8ee0b5741";
const RP_UUID = "e59aa87c-4cbf-517a-5983-6e81511be9b7";
const KC_UUID = "85ca954a-41f2-ce94-9b45-8ca3dd39a00d";

const SKIN_TYPE_ID = "e7c63390-eda7-46e0-bb7a-a6abdacd2433";

const ITEM_TYPES = {
  "3f296c07-64c3-494c-923b-fe692a4fa1bd": "Player Card",
  "dd3bf334-87f3-40bd-b043-682a57a8dc3a": "Gun Buddy",
  "d5f120f8-ff8c-4aac-92ea-f2b5acbe9475": "Spray",
  "de7caa6b-adf7-4588-bbd1-143831e786c6": "Player Title",
};

class ValorantShopError extends Error {
  data;

  constructor(message, data) {
    super(message);
    this.data = data;
  }
}

/**
 * Ensures the user has a valid, up-to-date X-Riot-ClientVersion header.
 */
const ensureClientHeaders = async (id, user) => {
  const versionData = await getRiotVersionData();
  if (
    versionData?.riotClientVersion &&
    user.headers["X-Riot-ClientVersion"] !== versionData.riotClientVersion
  ) {
    user.headers["X-Riot-ClientVersion"] = versionData.riotClientVersion;
    updateAccountSession(id, user.puuid, { headers: user.headers });
  } else if (!user.headers["X-Riot-ClientVersion"]) {
    user.headers["X-Riot-ClientVersion"] = "release-10.00-shipping-0-0000000";
  }

  return {
    "X-Riot-ClientPlatform": user.headers["X-Riot-ClientPlatform"],
    "X-Riot-ClientVersion": user.headers["X-Riot-ClientVersion"],
    "X-Riot-Entitlements-JWT": user.headers["X-Riot-Entitlements-JWT"],
    Authorization: user.headers["Authorization"],
    "Content-Type": "application/json",
  };
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Helper to execute an authenticated Riot PD request with proactive 5-min buffer refresh,
 * automatic retry on 400/401/BAD_CLAIMS, and exponential backoff on transient 502/503/504/network errors.
 */
const requestWithReauth = async (id, requestFn, puuid = null) => {
  let user = puuid ? getAccountByPuuid(id, puuid) : getUser(id);
  if (!user) {
    throw new ValorantShopError("You are not logged in! Please run `/login` first.");
  }

  const status = checkAccountStatus(user);
  if (status.needsProactiveRefresh && status.canAutoRefresh) {
    const refreshed = await reauthorizeUser(id, { puuid: user.puuid });
    if (refreshed) {
      user = refreshed;
    }
  }

  const maxTransientRetries = 3;
  let attempt = 0;
  let reauthAttempted = false;

  while (true) {
    try {
      const headers = await ensureClientHeaders(id, user);
      return await requestFn(user, headers);
    } catch (err) {
      const httpStatus = err.response?.status;
      const errorCode = err.response?.data?.errorCode;
      const isTransient =
        httpStatus === 502 ||
        httpStatus === 503 ||
        httpStatus === 504 ||
        err.code === "ECONNRESET" ||
        err.code === "ETIMEDOUT" ||
        err.code === "ECONNABORTED";

      // If it's a transient Riot gateway/server error and we have retries left, wait and retry
      if (isTransient && attempt < maxTransientRetries) {
        attempt++;
        const backoffMs = attempt * 3000; // 3s, 6s, 9s
        await wait(backoffMs);
        continue;
      }

      // If token expired / bad claims, try to reauth once
      if (
        !reauthAttempted &&
        (errorCode === "BAD_CLAIMS" || httpStatus === 400 || httpStatus === 401)
      ) {
        reauthAttempted = true;
        const refreshedUser = await reauthorizeUser(id, { force: true, puuid: user.puuid });
        if (refreshedUser) {
          user = refreshedUser;
          continue;
        }
        throw new ValorantShopError("Your login session has expired. Please run `/login` again!");
      }

      if (httpStatus === 503) {
        throw new ValorantShopError(
          "Valorant services are currently unavailable. Please try again later!",
        );
      }

      throw new ValorantShopError(
        `An error occurred while communicating with Valorant servers (${errorCode || httpStatus || err.message}).`,
        err.response?.data,
      );
    }
  }
};

/**
 * Retrieves the balances of a user with the given ID.
 */
const getBalances = async (id) => {
  const req = await requestWithReauth(id, (user, headers) =>
    axios.get(`https://pd.${getShard(user.region)}.a.pvp.net/store/v1/wallet/${user.puuid}`, {
      headers,
    }),
  );

  const user = getUser(id);
  return {
    vp: req.data.Balances[VP_UUID] ?? 0,
    rp: req.data.Balances[RP_UUID] ?? 0,
    kc: req.data.Balances[KC_UUID] ?? 0,
    username: user.username,
  };
};

/**
 * Retrieves the daily store for a user using Storefront v3 (POST).
 */
const getDailyStore = async (id, puuid = null) => {
  let resolvedPuuid = puuid;
  const response = await requestWithReauth(
    id,
    (user, headers) => {
      resolvedPuuid = user.puuid;
      return axios.post(
        `https://pd.${getShard(user.region)}.a.pvp.net/store/v3/storefront/${user.puuid}`,
        {},
        { headers },
      );
    },
    puuid,
  );

  recordStorePrices(response.data);

  const panel = response.data["SkinsPanelLayout"];
  const skinIds = panel["SingleItemOffers"];
  const storeOffers = panel["SingleItemStoreOffers"] || [];
  const storeDuration = panel["SingleItemOffersRemainingDurationInSeconds"];

  const convertedStoreDuration = Math.floor(Date.now() / 1000) + storeDuration;

  let skinsData = readSkinsFile();
  const missingSkin = skinIds.some(
    (uuid) => !skinsData[uuid] || skinsData[uuid].video === undefined,
  );
  if (missingSkin) {
    const refreshed = await loadWeaponSkins();
    if (refreshed) skinsData = refreshed;
  }

  const skins = {};
  let number = 1;

  for (const skinUuid of skinIds) {
    const offerObj = storeOffers.find((o) => o.OfferID === skinUuid);
    const directPrice = offerObj?.Cost?.[VP_UUID];
    const skinInfo = skinsData[skinUuid] || {
      uuid: skinUuid,
      name: "Unknown Skin",
      icon: "https://media.valorant-api.com/weaponskins/4d786f93-4227-f3b9-71c3-76821d33737c/displayicon.png",
      tier: "12683d76-48d7-84a3-4e09-6985794f0445",
      video: null,
      videos: [],
    };

    skins[`skin_${number++}`] = {
      uuid: skinUuid,
      name: skinInfo.name,
      image: skinInfo.icon,
      tierImage: getTierIMG(skinInfo.tier),
      video: skinInfo.video || null,
      videos: skinInfo.videos || [],
      price:
        directPrice !== undefined ? Promise.resolve(directPrice) : getWeaponPrice(id, skinUuid),
    };
  }

  try {
    if (resolvedPuuid) {
      recordStoreAppearance(resolvedPuuid, Object.values(skins));
    }
  } catch (_) {}

  return { ...skins, convertedStoreDuration };
};

let cachedFeaturedBundlePayload = null;
let cachedFeaturedBundleFetchedAt = 0;
const FEATURED_BUNDLE_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

const getValidCachedFeaturedBundle = () => {
  if (!cachedFeaturedBundlePayload) return null;
  if (Date.now() - cachedFeaturedBundleFetchedAt > FEATURED_BUNDLE_CACHE_TTL_MS) {
    return null;
  }
  const rawBundles = cachedFeaturedBundlePayload?.Bundles?.length
    ? cachedFeaturedBundlePayload.Bundles
    : cachedFeaturedBundlePayload?.Bundle
      ? [cachedFeaturedBundlePayload.Bundle]
      : [];
  if (!rawBundles.length) return null;

  const elapsedSec = Math.floor((Date.now() - cachedFeaturedBundleFetchedAt) / 1000);
  const allStillActive = rawBundles.every(
    (b) => (b.DurationRemainingInSeconds || 0) - elapsedSec > 60,
  );
  if (!allStillActive) return null;

  return {
    payload: cachedFeaturedBundlePayload,
    elapsedSec,
  };
};

/**
 * Retrieves active Featured Bundles using Storefront v3 (POST).
 * Works without requiring the caller to be logged in by using cached bundle data
 * or falling back to any active session in the database.
 */
const getFeaturedBundles = async (id, fallbackUsername = "Valorant Player") => {
  const callerUser = id ? getUser(id) : null;
  const displayUsername = callerUser?.username || fallbackUsername;

  let featured = null;
  let elapsedSec = 0;

  const cached = getValidCachedFeaturedBundle();
  if (cached) {
    featured = cached.payload;
    elapsedSec = cached.elapsedSec;
  } else {
    let response = null;

    if (callerUser) {
      response = await requestWithReauth(id, (user, headers) =>
        axios.post(
          `https://pd.${getShard(user.region)}.a.pvp.net/store/v3/storefront/${user.puuid}`,
          {},
          { headers },
        ),
      ).catch(() => null);
    }

    if (!response) {
      const candidates = getFallbackAccounts();
      for (const acc of candidates) {
        if (callerUser && acc.userId === callerUser.userId && acc.puuid === callerUser.puuid) {
          continue;
        }
        response = await requestWithReauth(
          acc.userId,
          (user, headers) =>
            axios.post(
              `https://pd.${getShard(user.region)}.a.pvp.net/store/v3/storefront/${user.puuid}`,
              {},
              { headers },
            ),
          acc.puuid,
        ).catch(() => null);

        if (response?.data?.FeaturedBundle) break;
      }
    }

    if (!response?.data) {
      throw new ValorantShopError(
        "Could not fetch Featured Bundles from Valorant servers right now. Please try again later!",
      );
    }

    recordStorePrices(response.data);
    featured = response.data["FeaturedBundle"];
  }

  const rawBundles = featured?.Bundles?.length
    ? featured.Bundles
    : featured?.Bundle
      ? [featured.Bundle]
      : [];

  if (!rawBundles.length) {
    throw new ValorantShopError("No active Featured Bundles were found right now!");
  }

  let skinsData = readSkinsFile();

  const bundles = [];
  for (const b of rawBundles) {
    const bundleUuid = b.DataAssetID;
    const remainingSec = Math.max(0, (b.DurationRemainingInSeconds || 0) - elapsedSec);
    const expiresAt = Math.floor(Date.now() / 1000) + remainingSec;
    const rawItems = Array.isArray(b.Items) ? b.Items : [];

    const basePrice =
      b.TotalBaseCost?.[VP_UUID] ?? rawItems.reduce((sum, item) => sum + (item.BasePrice || 0), 0);

    const price =
      b.TotalDiscountedCost?.[VP_UUID] ??
      b.TotalBaseCost?.[VP_UUID] ??
      rawItems.reduce((sum, item) => sum + (item.DiscountedPrice ?? item.BasePrice ?? 0), 0);

    const missingSkin = rawItems.some(
      (entry) =>
        entry.Item?.ItemTypeID === SKIN_TYPE_ID &&
        (!skinsData[entry.Item?.ItemID] || skinsData[entry.Item?.ItemID].video === undefined),
    );
    if (missingSkin) {
      const refreshed = await loadWeaponSkins();
      if (refreshed) skinsData = refreshed;
    }

    const resolvedItems = await Promise.all(
      rawItems.map(async (entry) => {
        const itemTypeId = entry.Item?.ItemTypeID;
        const itemId = entry.Item?.ItemID;
        const itemBasePrice = entry.BasePrice ?? 0;
        const itemDiscountedPrice = entry.DiscountedPrice ?? itemBasePrice;

        if (itemTypeId === SKIN_TYPE_ID) {
          const skinInfo = skinsData[itemId];
          const skinIcon =
            skinInfo?.icon ||
            "https://media.valorant-api.com/weaponskins/4d786f93-4227-f3b9-71c3-76821d33737c/displayicon.png";
          return {
            isWeapon: true,
            type: "Weapon Skin",
            name: skinInfo?.name || "Weapon Skin",
            icon: skinIcon,
            previewUrl: skinIcon,
            bannerUrl: null,
            video: skinInfo?.video || null,
            videos: skinInfo?.videos || [],
            basePrice: itemBasePrice,
            discountedPrice: itemDiscountedPrice,
          };
        }

        const detail = await resolveAccessoryItem(itemTypeId, itemId);
        return {
          isWeapon: false,
          type: detail.type,
          name: detail.name,
          icon: detail.icon,
          previewUrl: detail.previewUrl,
          bannerUrl: detail.bannerUrl,
          basePrice: itemBasePrice,
          discountedPrice: itemDiscountedPrice,
        };
      }),
    );

    let name = "Featured Bundle";
    let image = null;
    try {
      const apiRes = await axios.get(`https://valorant-api.com/v1/bundles/${bundleUuid}`);
      if (apiRes.data?.data) {
        name = apiRes.data.data.displayName || name;
        image = apiRes.data.data.displayIcon || apiRes.data.data.displayIcon2 || null;
      }
    } catch (_) {}

    // Smart fallback when Riot releases a brand-new / special bundle before valorant-api.com indexes its UUID
    if (name === "Featured Bundle") {
      const weaponNames = resolvedItems
        .filter((item) => item.isWeapon && item.name && item.name !== "Weapon Skin")
        .map((item) => item.name.trim());
      if (weaponNames.length >= 2) {
        const firstWords = weaponNames[0].split(/\s+/);
        let commonPrefix = [];
        for (let i = 0; i < firstWords.length - 1; i++) {
          const word = firstWords[i];
          if (weaponNames.every((n) => n.split(/\s+/)[i]?.toLowerCase() === word.toLowerCase())) {
            commonPrefix.push(word);
          } else {
            break;
          }
        }
        if (commonPrefix.length > 0) {
          name = `${commonPrefix.join(" ")} Bundle`;
        }
      }
    }

    if (!image) {
      const cardWithBanner = resolvedItems.find((item) => item.bannerUrl);
      const firstKnownWeapon = resolvedItems.find(
        (item) => item.isWeapon && item.name !== "Weapon Skin" && item.previewUrl,
      );
      image = cardWithBanner?.bannerUrl || firstKnownWeapon?.previewUrl || null;
    }

    bundles.push({
      uuid: bundleUuid,
      name,
      image,
      price,
      basePrice,
      expiresAt,
      items: resolvedItems,
    });
  }

  return { username: displayUsername, bundles };
};

/**
 * Resolves accessory item details (name & icon) from valorant-api.com.
 */
const resolveAccessoryItem = async (itemTypeId, itemId) => {
  const typeName = ITEM_TYPES[itemTypeId] || "Accessory";
  try {
    if (typeName === "Player Card") {
      const res = await axios.get(`https://valorant-api.com/v1/playercards/${itemId}`);
      return {
        type: typeName,
        name: res.data.data.displayName,
        icon: res.data.data.displayIcon || res.data.data.smallArt,
        previewUrl: res.data.data.largeArt || res.data.data.displayIcon,
        bannerUrl: res.data.data.wideArt || null,
      };
    }
    if (typeName === "Gun Buddy") {
      const res = await axios.get(`https://valorant-api.com/v1/buddies/levels/${itemId}`);
      return {
        type: typeName,
        name: res.data.data.displayName,
        icon: res.data.data.displayIcon,
        previewUrl: res.data.data.displayIcon,
        bannerUrl: null,
      };
    }
    if (typeName === "Spray") {
      const res = await axios
        .get(`https://valorant-api.com/v1/sprays/${itemId}`)
        .catch(() => axios.get(`https://valorant-api.com/v1/sprays/levels/${itemId}`));
      const fullPreview =
        res.data.data.animationGif ||
        res.data.data.fullTransparentIcon ||
        res.data.data.animationPng ||
        res.data.data.displayIcon;
      return {
        type: typeName,
        name: res.data.data.displayName,
        icon: res.data.data.displayIcon || fullPreview,
        previewUrl: fullPreview,
        bannerUrl: null,
      };
    }
    if (typeName === "Player Title") {
      const res = await axios.get(`https://valorant-api.com/v1/playertitles/${itemId}`);
      return {
        type: typeName,
        name: res.data.data.titleText || res.data.data.displayName,
        icon: null,
        previewUrl: null,
        bannerUrl: null,
      };
    }
  } catch (_) {}

  return {
    type: typeName,
    name: `${typeName} (${itemId.slice(0, 8)})`,
    icon: null,
    previewUrl: null,
    bannerUrl: null,
  };
};

/**
 * Retrieves weekly Accessory Store offers (Kingdom Credits) using Storefront v3 (POST).
 */
const getAccessoryStore = async (id) => {
  const response = await requestWithReauth(id, (user, headers) =>
    axios.post(
      `https://pd.${getShard(user.region)}.a.pvp.net/store/v3/storefront/${user.puuid}`,
      {},
      { headers },
    ),
  );

  const accessoryData = response.data["AccessoryStore"];
  if (!accessoryData || !Array.isArray(accessoryData["AccessoryStoreOffers"])) {
    throw new ValorantShopError("Accessory Store is currently unavailable!");
  }

  const offers = accessoryData["AccessoryStoreOffers"];
  const duration = accessoryData["AccessoryStoreRemainingDurationInSeconds"] || 0;
  const expiresAt = Math.floor(Date.now() / 1000) + duration;

  const items = [];
  for (const entry of offers) {
    const offer = entry.Offer;
    const reward = offer?.Rewards?.[0];
    const costKC = offer?.Cost?.[KC_UUID] ?? 0;

    if (reward) {
      const detail = await resolveAccessoryItem(reward.ItemTypeID, reward.ItemID);
      items.push({
        ...detail,
        costKC,
      });
    }
  }

  const user = getUser(id);
  return {
    username: user.username,
    expiresAt,
    items,
  };
};

/**
 * Retrieves the night market data for a given user using Storefront v3 (POST).
 */
const getNightmarket = async (id) => {
  const response = await requestWithReauth(id, (user, headers) =>
    axios.post(
      `https://pd.${getShard(user.region)}.a.pvp.net/store/v3/storefront/${user.puuid}`,
      {},
      { headers },
    ),
  );

  recordStorePrices(response.data);

  if (typeof response.data["BonusStore"] === "undefined" || !response.data["BonusStore"]) {
    throw new ValorantShopError("There is currently no Night Market available!");
  }

  const skinOffers = response.data["BonusStore"]["BonusStoreOffers"];
  const nightmarketDuration = response.data["BonusStore"]["BonusStoreRemainingDurationInSeconds"];
  const convertedNightmarketDuration = Math.floor(Date.now() / 1000) + nightmarketDuration;

  let skinsData = readSkinsFile();
  const missingSkin = skinOffers.some((data) => !skinsData[data.Offer.OfferID]);
  if (missingSkin) {
    const refreshed = await loadWeaponSkins();
    if (refreshed) skinsData = refreshed;
  }

  const skins = {};
  let number = 1;

  const trackedNightmarketSkins = [];

  for (const data of skinOffers) {
    const weaponsData = data["Offer"];
    const offerId = weaponsData["OfferID"];
    const skinInfo = skinsData[offerId] || {
      uuid: offerId,
      name: "Unknown Skin",
      icon: "https://media.valorant-api.com/weaponskins/4d786f93-4227-f3b9-71c3-76821d33737c/displayicon.png",
      tier: "12683d76-48d7-84a3-4e09-6985794f0445",
      video: null,
      videos: [],
    };
    const tierMeta = skinTier.data.find((t) => t.uuid === skinInfo.tier);

    trackedNightmarketSkins.push({
      uuid: offerId,
      name: skinInfo.name,
      discountPercent: data["DiscountPercent"],
    });

    skins[`skin_${number++}`] = {
      uuid: offerId,
      name: skinInfo.name,
      image: skinInfo.icon,
      tier: getTierIMG(skinInfo.tier),
      tierUuid: skinInfo.tier,
      tierName: tierMeta?.devName || "Select",
      tierColor: tierMeta?.highlightColor ? `#${tierMeta.highlightColor.slice(0, 6)}` : "#5a9fe2",
      isSeen: Boolean(data["IsSeen"]),
      video: skinInfo.video || null,
      videos: skinInfo.videos || [],
      normalPrice: weaponsData["Cost"][VP_UUID],
      discountPercent: data["DiscountPercent"],
      discountPrice: data["DiscountCosts"][VP_UUID].valueOf(),
    };
  }

  try {
    const activeUser = getUser(id);
    if (activeUser?.puuid && trackedNightmarketSkins.length > 0) {
      recordNightmarketAppearance(
        activeUser.puuid,
        convertedNightmarketDuration,
        trackedNightmarketSkins,
      );
    }
  } catch (_) {}

  return { ...skins, convertedNightmarketDuration };
};

const PRICES_CACHE_PATH = path.resolve(__dirname, "../../../../data/prices.json");
let pricesCache = null; // { fetchedAt: number, offers: { [offerId]: vp } }

const loadPricesFromDisk = () => {
  if (pricesCache) return pricesCache;
  try {
    if (fs.existsSync(PRICES_CACHE_PATH)) {
      pricesCache = JSON.parse(fs.readFileSync(PRICES_CACHE_PATH, "utf-8"));
    }
  } catch (_) {}
  if (!pricesCache || typeof pricesCache.offers !== "object") {
    pricesCache = { fetchedAt: 0, offers: {} };
  }
  return pricesCache;
};

const recordStorePrices = (storefrontData) => {
  if (!storefrontData || typeof storefrontData !== "object") return;
  if (storefrontData.FeaturedBundle) {
    cachedFeaturedBundlePayload = storefrontData.FeaturedBundle;
    cachedFeaturedBundleFetchedAt = Date.now();
  }
  const cache = loadPricesFromDisk();
  let changed = false;

  const addOffer = (offer) => {
    const vp = offer?.Cost?.[VP_UUID];
    if (offer?.OfferID && vp !== undefined && cache.offers[offer.OfferID] !== vp) {
      cache.offers[offer.OfferID] = vp;
      changed = true;
    }
  };

  storefrontData.SkinsPanelLayout?.SingleItemStoreOffers?.forEach(addOffer);

  const rawBundles = storefrontData.FeaturedBundle?.Bundles?.length
    ? storefrontData.FeaturedBundle.Bundles
    : storefrontData.FeaturedBundle?.Bundle
      ? [storefrontData.FeaturedBundle.Bundle]
      : [];
  for (const bundle of rawBundles) {
    bundle.ItemOffers?.forEach((io) => addOffer(io?.Offer));
    for (const item of bundle.Items || []) {
      const itemId = item.Item?.ItemID;
      if (itemId && item.BasePrice && cache.offers[itemId] !== item.BasePrice) {
        cache.offers[itemId] = item.BasePrice;
        changed = true;
      }
    }
  }

  storefrontData.BonusStore?.BonusStoreOffers?.forEach((bo) => addOffer(bo?.Offer));

  if (changed) {
    cache.fetchedAt = Date.now();
    try {
      fs.writeFileSync(PRICES_CACHE_PATH, JSON.stringify(cache), "utf-8");
    } catch (_) {}
  }
};

const getOfferPrices = async () => {
  return loadPricesFromDisk();
};

const getWeaponPrice = async (_id, skinId) => {
  const prices = loadPricesFromDisk();
  if (prices.offers[skinId] !== undefined) return prices.offers[skinId];
  const skinsData = readSkinsFile();
  return skinsData[skinId]?.price ?? 0;
};

const readSkinsFile = () => {
  return getCachedSkins();
};

const getTierIMG = (tierId) => {
  const found = skinTier["data"].find((id) => id.uuid === tierId);
  return found ? found.displayIcon : skinTier["data"][0].displayIcon;
};

module.exports = {
  getDailyStore,
  getFeaturedBundles,
  getAccessoryStore,
  getNightmarket,
  getBalances,
  getOfferPrices,
  getTierIMG,
  buildReloginComponents,
  ValorantShopError,
};
