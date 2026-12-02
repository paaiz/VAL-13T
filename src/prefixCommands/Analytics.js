const Command = require("../structures/PrefixCommand");
const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  MessageFlags,
} = require("discord.js");
const { getCommandStats } = require("../structures/database/Database");

const TIMEFRAME_LABELS = {
  "24h": "Last 24 Hours",
  "7d": "Last 7 Days",
  "30d": "Last 30 Days",
  all: "All Time",
};

const TIMEFRAME_ALIASES = {
  "24h": "24h",
  today: "24h",
  day: "24h",
  "7d": "7d",
  week: "7d",
  "30d": "30d",
  month: "30d",
  all: "all",
};

const SECTIONS = [
  { id: "overview", label: "Overview", emoji: "📊", description: "Summary of bot, database & website" },
  { id: "commands", label: "Command Usage", emoji: "⚡", description: "Executions & top slash commands" },
  { id: "database", label: "Valorant Database", emoji: "🎮", description: "Linked accounts, Auto-DM & wishlist" },
  { id: "website", label: "Website Traffic", emoji: "🌐", description: "Pageviews, visitors & install clicks" },
  { id: "runtime", label: "Bot Runtime", emoji: "🖥️", description: "RAM, uptime, ping & server scale" },
];

const getJakartaDateOffset = (daysAgo = 0) => {
  const target = new Date(Date.now() - daysAgo * 86400 * 1000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(target);
};

const fetchWebsiteTraffic = async (timeframe) => {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!redisUrl || !redisToken) return null;

  try {
    const daysMap = { "24h": 1, "7d": 7, "30d": 30 };
    const days = daysMap[timeframe] || null;

    let commands;
    if (!days) {
      commands = [
        ["GET", "val13t:pv:total"],
        ["PFCOUNT", "val13t:uv:total"],
        ["GET", "val13t:clicks:total"],
        ["GET", "val13t:clicks:type:click_user_install"],
        ["GET", "val13t:clicks:type:click_server_install"],
        ["GET", "val13t:clicks:type:click_universal_install"],
      ];
    } else {
      const dates = Array.from({ length: days }, (_, i) => getJakartaDateOffset(i));
      const pvKeys = dates.map((d) => `val13t:pv:${d}`);
      const uvKeys = dates.map((d) => `val13t:uv:${d}`);
      const clickKeys = dates.map((d) => `val13t:clicks:${d}`);
      commands = [
        ["MGET", ...pvKeys],
        ["PFCOUNT", ...uvKeys],
        ["MGET", ...clickKeys],
        ["GET", "val13t:clicks:type:click_user_install"],
        ["GET", "val13t:clicks:type:click_server_install"],
        ["GET", "val13t:clicks:type:click_universal_install"],
      ];
    }

    const res = await fetch(`${redisUrl.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data) || data.length < 3) return null;

    const sumResult = (val) => {
      if (Array.isArray(val)) {
        return val.reduce((acc, item) => acc + (parseInt(item, 10) || 0), 0);
      }
      return parseInt(val, 10) || 0;
    };

    return {
      pageviews: sumResult(data[0]?.result),
      uniqueVisitors: parseInt(data[1]?.result, 10) || 0,
      installClicks: sumResult(data[2]?.result),
      userInstallClicks: parseInt(data[3]?.result, 10) || 0,
      serverInstallClicks: parseInt(data[4]?.result, 10) || 0,
      universalInstallClicks: parseInt(data[5]?.result, 10) || 0,
    };
  } catch {
    return null;
  }
};

class AnalyticsCommand extends Command {
  constructor(...args) {
    super(...args, {
      aliases: ["stats", "stat", "usage", "cmdstats"],
      guildOnly: false,
      ownerOnly: true,
    });
  }

  static async buildAnalyticsContainer(client, section = "overview", timeframe = "all", ownerId = "") {
    const activeTf = TIMEFRAME_ALIASES[timeframe] || "all";
    const activeSection = SECTIONS.some((s) => s.id === section) ? section : "overview";
    const tfLabel = TIMEFRAME_LABELS[activeTf] || "All Time";
    const sectionMeta = SECTIONS.find((s) => s.id === activeSection) || SECTIONS[0];

    const [stats, webStats] = await Promise.all([
      Promise.resolve(getCommandStats(activeTf)),
      activeSection === "overview" || activeSection === "website"
        ? fetchWebsiteTraffic(activeTf)
        : Promise.resolve(null),
    ]);

    const { overview, topCommands, dbTotals } = stats;
    const totalCmds = overview.total_commands || 0;
    const uniqueUsers = overview.unique_users || 0;
    const uniqueGuilds = overview.unique_guilds || 0;

    const totalGuilds = client.guilds.cache.size;
    const totalMembers = client.guilds.cache.reduce((a, g) => a + (g.memberCount || 0), 0);
    const heapUsedMb = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1);
    const rssMb = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
    const uptimeSec = Math.floor(
      (Date.now() - (client.uptime || process.uptime() * 1000)) / 1000,
    );

    let bodyLines = [];

    if (activeSection === "overview") {
      const webSummary = webStats
        ? `• **Website (${tfLabel}):** \`${webStats.pageviews.toLocaleString()}\` views • \`${webStats.uniqueVisitors.toLocaleString()}\` visitors • \`${webStats.installClicks.toLocaleString()}\` install clicks`
        : "• **Website:** *Upstash Redis not configured*";

      bodyLines = [
        `**Bot Scale**`,
        `• **Servers:** \`${totalGuilds.toLocaleString()}\` • **Members:** \`${totalMembers.toLocaleString()}\``,
        `• **Commands (${tfLabel}):** \`${totalCmds.toLocaleString()}\` runs by \`${uniqueUsers.toLocaleString()}\` users`,
        "",
        `**Database & Website**`,
        `• **Linked Accounts:** \`${dbTotals.total_accounts || 0}\` (\`${dbTotals.total_users || 0}\` users) • **Auto-DM:** \`${dbTotals.auto_dm_accounts || 0}\``,
        webSummary,
        "",
        `**Runtime**`,
        `• **Ping:** \`${client.ws.ping}ms\` • **RAM:** \`${heapUsedMb} MB\` • **Uptime:** <t:${uptimeSec}:R>`,
      ];
    } else if (activeSection === "commands") {
      const topList = topCommands.length
        ? topCommands
            .map((c, i) => {
              const pct = totalCmds > 0 ? ((c.count / totalCmds) * 100).toFixed(1) : "0.0";
              return `\`${i + 1}.\` **${c.command_name}** — **${c.count.toLocaleString()}** (\`${pct}%\`)`;
            })
            .join("\n")
        : "*No commands logged in this period yet.*";

      bodyLines = [
        `**Usage Summary (${tfLabel})**`,
        `• **Total Executions:** \`${totalCmds.toLocaleString()}\``,
        `• **Active Users:** \`${uniqueUsers.toLocaleString()}\``,
        `• **Active Servers:** \`${uniqueGuilds.toLocaleString()}\``,
        "",
        `**Top Commands**`,
        topList,
      ];
    } else if (activeSection === "database") {
      bodyLines = [
        `**Valorant SQLite Storage**`,
        `• **Linked Accounts:** \`${dbTotals.total_accounts || 0}\` across \`${dbTotals.total_users || 0}\` Discord users`,
        `• **Daily Store Auto-DM:** \`${dbTotals.auto_dm_accounts || 0}\` accounts enabled`,
        `• **Wishlist Entries:** \`${dbTotals.total_wishlists || 0}\` skins tracked by \`${dbTotals.users_with_wishlist || 0}\` users`,
      ];
    } else if (activeSection === "website") {
      if (webStats) {
        bodyLines = [
          `**Traffic (${tfLabel})**`,
          `• **Pageviews:** \`${webStats.pageviews.toLocaleString()}\``,
          `• **Unique Visitors:** \`${webStats.uniqueVisitors.toLocaleString()}\``,
          `• **Install Button Clicks:** \`${webStats.installClicks.toLocaleString()}\``,
          "",
          `**All-Time Install Click Breakdown**`,
          `• **Add to My Apps:** \`${webStats.userInstallClicks.toLocaleString()}\``,
          `• **Add to Server:** \`${webStats.serverInstallClicks.toLocaleString()}\``,
          `• **Navbar Add to Discord:** \`${webStats.universalInstallClicks.toLocaleString()}\``,
        ];
      } else {
        bodyLines = [
          "*Website traffic is currently unavailable.*",
          "-# Make sure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set in `.env`.",
        ];
      }
    } else if (activeSection === "runtime") {
      bodyLines = [
        `**System & Gateway**`,
        `• **RAM (Heap / RSS):** \`${heapUsedMb} MB\` / \`${rssMb} MB\``,
        `• **WebSocket Ping:** \`${client.ws.ping}ms\``,
        `• **Uptime:** <t:${uptimeSec}:R>`,
        `• **Node.js:** \`${process.version}\``,
        "",
        `**Discord Cache**`,
        `• **Guilds:** \`${totalGuilds.toLocaleString()}\``,
        `• **Total Members:** \`${totalMembers.toLocaleString()}\``,
        `• **Loaded Slash Commands:** \`${client.commands.size}\``,
      ];
    }

    const sectionSelect = new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId(`analytics-section:${ownerId}:${activeTf}`)
        .setPlaceholder("Select analytics section...")
        .addOptions(
          SECTIONS.map((s) => ({
            label: s.label,
            value: s.id,
            description: s.description,
            emoji: s.emoji,
            default: s.id === activeSection,
          })),
        ),
    );

    const timeframeSelect = new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId(`analytics-timeframe:${ownerId}:${activeSection}`)
        .setPlaceholder("Select timeframe...")
        .addOptions(
          Object.entries(TIMEFRAME_LABELS).map(([key, label]) => ({
            label,
            value: key,
            default: key === activeTf,
          })),
        ),
    );

    return new ContainerBuilder()
      .setAccentColor(0xff4655)
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `### ${sectionMeta.emoji} VAL-13T Analytics — ${sectionMeta.label} (${tfLabel})`,
        ),
      )
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(bodyLines.join("\n")))
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )
      .addActionRowComponents(sectionSelect)
      .addActionRowComponents(timeframeSelect)
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `-# VAL-13T Analytics • Updated <t:${Math.floor(Date.now() / 1000)}:R>`,
        ),
      );
  }

  async run(message, args) {
    const rawTimeframe = (args[0] || "all").toLowerCase();
    const activeTf = TIMEFRAME_ALIASES[rawTimeframe] || "all";

    const container = await AnalyticsCommand.buildAnalyticsContainer(
      this.client,
      "overview",
      activeTf,
      message.author.id,
    );

    return message.reply({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}

module.exports = AnalyticsCommand;
