const { ActivityType } = require("discord.js");
const { getBotActivities } = require("./database/Database");

const ACTIVITY_TYPE_MAP = {
  Playing: ActivityType.Playing,
  Listening: ActivityType.Listening,
  Watching: ActivityType.Watching,
  Competing: ActivityType.Competing,
  Custom: ActivityType.Custom,
};

let rotationTimer = null;
let currentIndex = 0;
let activeActivityId = null;

const resolveActivityText = (client, template) => {
  const guildCount = client.guilds.cache.size;
  const userCount = client.guilds.cache.reduce((sum, g) => sum + (g.memberCount || 0), 0);
  return String(template || "")
    .replace(/\{servers\}/gi, String(guildCount))
    .replace(/\{users\}/gi, String(userCount));
};

const clearTimer = () => {
  if (rotationTimer) {
    clearTimeout(rotationTimer);
    rotationTimer = null;
  }
};

const tick = (client) => {
  clearTimer();
  if (!client?.user) return;

  const activities = getBotActivities();
  if (!activities.length) {
    activeActivityId = null;
    client.user.setPresence({ status: "online", activities: [] });
    return;
  }

  if (currentIndex >= activities.length) {
    currentIndex = 0;
  }

  const entry = activities[currentIndex];
  const resolvedName = resolveActivityText(client, entry.text);
  const discordType = ACTIVITY_TYPE_MAP[entry.type] ?? ActivityType.Playing;

  const activityPayload =
    discordType === ActivityType.Custom
      ? { name: resolvedName, state: resolvedName, type: ActivityType.Custom }
      : { name: resolvedName, type: discordType };

  client.user.setPresence({
    status: "online",
    activities: [activityPayload],
  });

  activeActivityId = entry.id;
  currentIndex = (currentIndex + 1) % activities.length;

  const delayMs = Math.max(15, Number(entry.durationSec) || 60) * 1000;
  rotationTimer = setTimeout(() => tick(client), delayMs);
};

const start = (client) => {
  currentIndex = 0;
  tick(client);
};

const reload = (client) => {
  currentIndex = 0;
  tick(client);
};

const getActiveActivityId = () => activeActivityId;

module.exports = {
  start,
  reload,
  getActiveActivityId,
  resolveActivityText,
};
