const { GlobalFonts, createCanvas, loadImage } = require("@napi-rs/canvas");
const { AttachmentBuilder } = require("discord.js");
const path = require("path");

GlobalFonts.registerFromPath(
  path.resolve(__dirname, "../../../assets/fonts/Latinotype-EstandarRd-Regular.otf"),
  "Latino Type Standard",
);

let cachedNightmarketBackground = null;
const imageCache = new Map();
const MAX_IMAGE_CACHE = 80;

const getNightmarketBackground = async () => {
  if (!cachedNightmarketBackground) {
    cachedNightmarketBackground = await loadImage(
      path.resolve(__dirname, "../../../assets/images/nightmarket_background.png"),
    );
  }
  return cachedNightmarketBackground;
};

const loadImageSafe = async (url) => {
  if (!url) return null;
  if (imageCache.has(url)) return imageCache.get(url);
  try {
    const img = await loadImage(url);
    if (imageCache.size >= MAX_IMAGE_CACHE) {
      const oldestKey = imageCache.keys().next().value;
      imageCache.delete(oldestKey);
    }
    imageCache.set(url, img);
    return img;
  } catch (_) {
    return null;
  }
};

const CARD_SLOTS = [
  {
    key: "skin_1",
    cell: { x: 0, y: 0, w: 542, h: 205 },
    box: { x: 3, y: 3, w: 536, h: 199 },
    weapon: { x: 80, y: 65, w: 392, h: 92 },
    tier: { x: 110, y: 5, w: 44, h: 44 },
    name: { x: 30, y: 190 },
    discountPrice: { x: 446, y: 48 },
    normalPrice: { x: 290, y: 48 },
    discountPercent: { x: 37, y: 40, maxW: 50 },
  },
  {
    key: "skin_2",
    cell: { x: 542, y: 0, w: 543, h: 205 },
    box: { x: 545, y: 3, w: 537, h: 199 },
    weapon: { x: 590, y: 65, w: 392, h: 92 },
    tier: { x: 650, y: 5, w: 44, h: 44 },
    name: { x: 570, y: 190 },
    discountPrice: { x: 988, y: 48 },
    normalPrice: { x: 820, y: 48 },
    discountPercent: { x: 576, y: 40, maxW: 55 },
  },
  {
    key: "skin_3",
    cell: { x: 1085, y: 0, w: 542, h: 205 },
    box: { x: 1088, y: 3, w: 536, h: 199 },
    weapon: { x: 1170, y: 65, w: 392, h: 92 },
    tier: { x: 1200, y: 5, w: 44, h: 44 },
    name: { x: 1115, y: 190 },
    discountPrice: { x: 1525, y: 48 },
    normalPrice: { x: 1370, y: 48 },
    discountPercent: { x: 1115, y: 40, maxW: 55 },
  },
  {
    key: "skin_4",
    cell: { x: 0, y: 205, w: 542, h: 205 },
    box: { x: 3, y: 208, w: 536, h: 199 },
    weapon: { x: 80, y: 280, w: 392, h: 92 },
    tier: { x: 110, y: 207, w: 44, h: 44 },
    name: { x: 30, y: 395 },
    discountPrice: { x: 446, y: 248 },
    normalPrice: { x: 290, y: 248 },
    discountPercent: { x: 37, y: 244, maxW: 55 },
  },
  {
    key: "skin_5",
    cell: { x: 542, y: 205, w: 543, h: 205 },
    box: { x: 545, y: 208, w: 537, h: 199 },
    weapon: { x: 590, y: 280, w: 392, h: 92 },
    tier: { x: 650, y: 207, w: 44, h: 44 },
    name: { x: 570, y: 395 },
    discountPrice: { x: 988, y: 248 },
    normalPrice: { x: 820, y: 248 },
    discountPercent: { x: 576, y: 243, maxW: 55 },
  },
  {
    key: "skin_6",
    cell: { x: 1085, y: 205, w: 542, h: 205 },
    box: { x: 1088, y: 208, w: 536, h: 199 },
    weapon: { x: 1170, y: 280, w: 392, h: 92 },
    tier: { x: 1200, y: 207, w: 44, h: 44 },
    name: { x: 1115, y: 395 },
    discountPrice: { x: 1525, y: 248 },
    normalPrice: { x: 1370, y: 248 },
    discountPercent: { x: 1115, y: 243, maxW: 55 },
  },
];

const drawRoundedRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const TIER_BORDER_COLORS = {
  Select: "#5A9FE2",
  Deluxe: "#009587",
  Premium: "#D1548D",
  Exclusive: "#F5955B",
  Ultra: "#FAD663",
};

const drawSealedCard = (ctx, slot, _cardNumber, skin, tierImg) => {
  const { x, y, w, h } = slot.cell;
  const accent = TIER_BORDER_COLORS[skin.tierName] || skin.tierColor || "#5A9FE2";
  const strokeW = 4;
  const radius = 45;

  ctx.save();

  // Solid #282828 fill matching nightmarket_background.png exactly
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = "#282828";
  ctx.fill();

  // Centered 124x124 official tier icon
  if (tierImg) {
    const iconSize = 124;
    ctx.drawImage(
      tierImg,
      Math.round(x + (w - iconSize) / 2),
      Math.round(y + (h - iconSize) / 2),
      iconSize,
      iconSize,
    );
  }

  // 4px inside tier-colored border matching Figma spec (zero bleed)
  ctx.strokeStyle = accent;
  ctx.lineWidth = strokeW;
  drawRoundedRect(
    ctx,
    x + strokeW / 2,
    y + strokeW / 2,
    w - strokeW,
    h - strokeW,
    radius - strokeW / 2,
  );
  ctx.stroke();

  ctx.restore();
};

const trimString = (text, maxLength = 24) => {
  if (text.length > maxLength) {
    return text.slice(0, maxLength) + "...";
  }
  return text;
};

const genetareNightMarketImage = async (skins, revealedMask = null) => {
  const canvas = createCanvas(1627, 410);
  const ctx = canvas.getContext("2d");

  const background = await getNightmarketBackground();

  const revealFlags =
    Array.isArray(revealedMask) && revealedMask.length === 6
      ? revealedMask
      : [true, true, true, true, true, true];

  const [weaponImgs, tierImgs] = await Promise.all([
    Promise.all(
      CARD_SLOTS.map((slot, idx) =>
        revealFlags[idx] && skins[slot.key] ? loadImageSafe(skins[slot.key].image) : null,
      ),
    ),
    Promise.all(
      CARD_SLOTS.map((slot) => (skins[slot.key] ? loadImageSafe(skins[slot.key].tier) : null)),
    ),
  ]);

  CARD_SLOTS.forEach((slot, idx) => {
    const skin = skins[slot.key];
    if (!skin) return;

    if (!revealFlags[idx]) {
      drawSealedCard(ctx, slot, idx + 1, skin, tierImgs[idx]);
      return;
    }

    // Draw only this slot's slice of nightmarket_background.png so sealed slots stay 100% clean
    ctx.save();
    ctx.beginPath();
    ctx.rect(slot.cell.x, slot.cell.y, slot.cell.w, slot.cell.h);
    ctx.clip();
    ctx.drawImage(background, 0, 0, canvas.width, canvas.height);

    ctx.font = '40px "Latino Type Standard"';
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    if (weaponImgs[idx]) {
      ctx.drawImage(weaponImgs[idx], slot.weapon.x, slot.weapon.y, slot.weapon.w, slot.weapon.h);
    }
    if (tierImgs[idx]) {
      ctx.drawImage(tierImgs[idx], slot.tier.x, slot.tier.y, slot.tier.w, slot.tier.h);
    }

    ctx.fillText(trimString(skin.name), slot.name.x, slot.name.y);
    ctx.fillText(String(skin.discountPrice), slot.discountPrice.x, slot.discountPrice.y);
    ctx.fillText(String(skin.normalPrice), slot.normalPrice.x, slot.normalPrice.y);
    ctx.fillText(
      `${skin.discountPercent}%`,
      slot.discountPercent.x,
      slot.discountPercent.y,
      slot.discountPercent.maxW,
    );
    ctx.restore();
  });

  return new AttachmentBuilder(canvas.toBuffer("image/png"), {
    name: "nightmarket.png",
  });
};

module.exports = { genetareNightMarketImage };
