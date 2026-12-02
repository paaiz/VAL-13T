const Command = require("../structures/PrefixCommand");
const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");
const {
  getCommandStats,
  getDailyCommandTrend,
  getSystemSetting,
  setSystemSetting,
} = require("../structures/database/Database");
const {
  generateCommandBarChart,
  generateLineAreaChart,
} = require("../structures/valorant/util/AnalyticsCharts");

const LIVE_DASHBOARD_KEY = "analytics_live_dashboard";

const TIMEFRAMES = [
  { id: "24h", short: "24h", label: "Last 24 Hours" },
  { id: "7d", short: "7d", label: "Last 7 Days" },
  { id: "30d", short: "30d", label: "Last 30 Days" },
  { id: "all", short: "All", label: "All Time" },
];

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
  { id: "overview", label: "Overview", emoji: "📊", description: "Summary & daily activity chart" },
  { id: "commands", label: "Command Usage", emoji: "⚡", description: "Top commands bar chart & stats" },
  { id: "database", label: "Valorant Database", emoji: "🎮", description: "Linked accounts, Auto-DM & wishlist" },
  { id: "website", label: "Website Traffic", emoji: "🌐", description: "Pageviews & visitors trend chart" },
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

const fetchWebsiteTraffic = async (timeframe, includeDailySeries = false) => {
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

    // Optional daily series for Website Traffic chart (7d by default, 30d when 30d selected)
    const chartDays = timeframe === "30d" ? 30 : 7;
    const chartDates = includeDailySeries
      ? Array.from({ length: chartDays }, (_, i) => getJakartaDateOffset(chartDays - 1 - i))
      : [];

    if (includeDailySeries) {
      commands.push(["MGET", ...chartDates.map((d) => `val13t:pv:${d}`)]);
      for (const d of chartDates) {
        commands.push(["PFCOUNT", `val13t:uv:${d}`]);
      }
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

    let dailySeries = null;
    if (includeDailySeries && data.length >= 7 + chartDates.length) {
      const pvArr = Array.isArray(data[6]?.result) ? data[6].result : [];
      dailySeries = {
        days: chartDays,
        labels: chartDates.map((d) => d.slice(5)),
        pageviews: chartDates.map((_, idx) => parseInt(pvArr[idx], 10) || 0),
        visitors: chartDates.map((_, idx) => parseInt(data[7 + idx]?.result, 10) || 0),
      };
    }

    return {
      pageviews: sumResult(data[0]?.result),
      uniqueVisitors: parseInt(data[1]?.result, 10) || 0,
      installClicks: sumResult(data[2]?.result),
      userInstallClicks: parseInt(data[3]?.result, 10) || 0,
      serverInstallClicks: parseInt(data[4]?.result, 10) || 0,
      universalInstallClicks: parseInt(data[5]?.result, 10) || 0,
      dailySeries,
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

  static getLiveDashboardConfig() {
    try {
      const raw = getSystemSetting(LIVE_DASHBOARD_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed?.channelId && parsed?.messageId ? parsed : null;
    } catch {
      return null;
    }
  }

  static saveLiveDashboardConfig(config) {
    setSystemSetting(LIVE_DASHBOARD_KEY, config ? JSON.stringify(config) : "");
  }

  static syncLiveDashboardState(messageId, section, timeframe) {
    const live = AnalyticsCommand.getLiveDashboardConfig();
    if (live && live.messageId === messageId) {
      AnalyticsCommand.saveLiveDashboardConfig({
        ...live,
        section,
        timeframe,
      });
    }
  }

  static async buildAnalyticsPayload(
    client,
    section = "overview",
    timeframe = "all",
    ownerId = "",
    isLive = false,
  ) {
    const activeTf = TIMEFRAME_ALIASES[timeframe] || "all";
    const activeSection = SECTIONS.some((s) => s.id === section) ? section : "overview";
    const tfMeta = TIMEFRAMES.find((t) => t.id === activeTf) || TIMEFRAMES[3];
    const sectionMeta = SECTIONS.find((s) => s.id === activeSection) || SECTIONS[0];

    const [stats, webStats] = await Promise.all([
      Promise.resolve(getCommandStats(activeTf)),
      activeSection === "overview" || activeSection === "website"
        ? fetchWebsiteTraffic(activeTf, activeSection === "website")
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
    let chartAttachment = null;

    if (activeSection === "overview") {
      const webSummary = webStats
        ? `• **Website (${tfMeta.label}):** \`${webStats.pageviews.toLocaleString()}\` views • \`${webStats.uniqueVisitors.toLocaleString()}\` visitors • \`${webStats.installClicks.toLocaleString()}\` install clicks`
        : "• **Website:** *Upstash Redis not configured*";

      bodyLines = [
        `**Bot Scale**`,
        `• **Servers:** \`${totalGuilds.toLocaleString()}\` • **Members:** \`${totalMembers.toLocaleString()}\``,
        `• **Commands (${tfMeta.label}):** \`${totalCmds.toLocaleString()}\` runs by \`${uniqueUsers.toLocaleString()}\` users`,
        "",
        `**Database & Website**`,
        `• **Linked Accounts:** \`${dbTotals.total_accounts || 0}\` (\`${dbTotals.total_users || 0}\` users) • **Auto-DM:** \`${dbTotals.auto_dm_accounts || 0}\``,
        webSummary,
        "",
        `**Runtime**`,
        `• **Ping:** \`${client.ws.ping}ms\` • **RAM:** \`${heapUsedMb} MB\` • **Uptime:** <t:${uptimeSec}:R>`,
      ];

      const trendDays = activeTf === "30d" ? 30 : 7;
      const trend = getDailyCommandTrend(trendDays);
      chartAttachment = generateLineAreaChart({
        title: `Daily Command Activity (Last ${trendDays} Days)`,
        subtitle: "Asia/Jakarta (WIB) • Total slash commands executed per day",
        labels: trend.map((d) => d.label),
        series: [
          {
            name: "Commands",
            color: "#ff4655",
            fill: "rgba(255, 70, 85, 0.30)",
            values: trend.map((d) => d.count),
          },
        ],
      });
    } else if (activeSection === "commands") {
      bodyLines = [
        `**Usage Summary (${tfMeta.label})**`,
        `• **Total Executions:** \`${totalCmds.toLocaleString()}\` • **Active Users:** \`${uniqueUsers.toLocaleString()}\` • **Active Servers:** \`${uniqueGuilds.toLocaleString()}\``,
      ];

      chartAttachment = generateCommandBarChart(topCommands, totalCmds, tfMeta.label);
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
          `**Traffic (${tfMeta.label})**`,
          `• **Pageviews:** \`${webStats.pageviews.toLocaleString()}\` • **Unique Visitors:** \`${webStats.uniqueVisitors.toLocaleString()}\` • **Install Clicks:** \`${webStats.installClicks.toLocaleString()}\``,
          "",
          `**All-Time Install Click Breakdown**`,
          `• **Add to My Apps:** \`${webStats.userInstallClicks.toLocaleString()}\` • **Add to Server:** \`${webStats.serverInstallClicks.toLocaleString()}\` • **Navbar CTA:** \`${webStats.universalInstallClicks.toLocaleString()}\``,
        ];

        if (webStats.dailySeries) {
          chartAttachment = generateLineAreaChart({
            title: `Website Traffic (Last ${webStats.dailySeries.days} Days)`,
            subtitle: "val-13t.vercel.app • Daily pageviews & unique visitors",
            labels: webStats.dailySeries.labels,
            series: [
              {
                name: "Pageviews",
                color: "#ff4655",
                fill: "rgba(255, 70, 85, 0.28)",
                values: webStats.dailySeries.pageviews,
              },
              {
                name: "Visitors",
                color: "#23a55a",
                fill: "rgba(35, 165, 90, 0.22)",
                values: webStats.dailySeries.visitors,
              },
            ],
          });
        }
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

    const controlsRow = new ActionRowBuilder().addComponents(
      ...TIMEFRAMES.map((tf) =>
        new ButtonBuilder()
          .setCustomId(`analytics-tf:${ownerId}:${activeSection}:${tf.id}`)
          .setLabel(tf.short)
          .setStyle(tf.id === activeTf ? ButtonStyle.Primary : ButtonStyle.Secondary)
          .setDisabled(tf.id === activeTf),
      ),
      new ButtonBuilder()
        .setCustomId(`analytics-refresh:${ownerId}:${activeSection}:${activeTf}`)
        .setLabel("Refresh")
        .setEmoji("🔄")
        .setStyle(ButtonStyle.Success),
    );

    const footerNote = isLive
      ? `-# 🟢 Live Dashboard • Auto-updates every 5m • Last updated <t:${Math.floor(Date.now() / 1000)}:R>`
      : `-# VAL-13T Analytics • Updated <t:${Math.floor(Date.now() / 1000)}:R>`;

    const container = new ContainerBuilder()
      .setAccentColor(0xff4655)
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `### ${sectionMeta.emoji} VAL-13T Analytics — ${sectionMeta.label} (${tfMeta.label})`,
        ),
      )
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(bodyLines.join("\n")));

    if (chartAttachment) {
      container.addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems(
          new MediaGalleryItemBuilder().setURL("attachment://analytics-chart.png"),
        ),
      );
    }

    container
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )
      .addActionRowComponents(sectionSelect)
      .addActionRowComponents(controlsRow)
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(footerNote));

    return {
      components: [container],
      files: chartAttachment ? [chartAttachment] : [],
      attachments: [],
      flags: MessageFlags.IsComponentsV2,
    };
  }

  static async refreshLiveDashboard(client) {
    const live = AnalyticsCommand.getLiveDashboardConfig();
    if (!live) return;

    try {
      const channel = await client.channels.fetch(live.channelId).catch(() => null);
      if (!channel || !channel.isTextBased()) {
        client.logger.warn("[ANALYTICS-LIVE] Configured channel not found. Disabling live dashboard.");
        AnalyticsCommand.saveLiveDashboardConfig(null);
        return;
      }

      const msg = await channel.messages.fetch(live.messageId).catch(() => null);
      if (!msg) {
        client.logger.warn("[ANALYTICS-LIVE] Dashboard message was deleted. Disabling live dashboard.");
        AnalyticsCommand.saveLiveDashboardConfig(null);
        return;
      }

      const payload = await AnalyticsCommand.buildAnalyticsPayload(
        client,
        live.section || "overview",
        live.timeframe || "24h",
        live.ownerId || "",
        true,
      );

      await msg.edit(payload);
    } catch (err) {
      if (err?.code === 10008 || err?.code === 10003) {
        AnalyticsCommand.saveLiveDashboardConfig(null);
      } else {
        client.logger.err(`[ANALYTICS-LIVE] Failed to refresh dashboard: ${err.message}`);
      }
    }
  }

  async run(message, args) {
    const sub = (args[0] || "").toLowerCase();

    if (sub === "setup" || sub === "live") {
      const targetChannel =
        message.mentions.channels.first() ||
        (args[1] ? await this.client.channels.fetch(args[1].replace(/[<#>]/g, "")).catch(() => null) : null) ||
        message.channel;

      if (!targetChannel || !targetChannel.isTextBased()) {
        return message.reply({ content: "Please specify a valid text channel!" });
      }

      const initialPayload = await AnalyticsCommand.buildAnalyticsPayload(
        this.client,
        "overview",
        "24h",
        message.author.id,
        true,
      );

      const sent = await targetChannel.send({
        components: initialPayload.components,
        files: initialPayload.files,
        flags: initialPayload.flags,
      });

      AnalyticsCommand.saveLiveDashboardConfig({
        channelId: targetChannel.id,
        messageId: sent.id,
        section: "overview",
        timeframe: "24h",
        ownerId: message.author.id,
      });

      if (targetChannel.id !== message.channel.id) {
        return message.reply({
          content: `Live Analytics Dashboard is now active in ${targetChannel} and will auto-update every **5 minutes**!`,
        });
      }
      return;
    }

    if (sub === "stop" || sub === "disable" || sub === "off") {
      const live = AnalyticsCommand.getLiveDashboardConfig();
      if (!live) {
        return message.reply({ content: "No live analytics dashboard is currently active." });
      }
      AnalyticsCommand.saveLiveDashboardConfig(null);
      return message.reply({
        content: `Live Analytics Dashboard auto-updates have been **stopped** (was in <#${live.channelId}>).`,
      });
    }

    const activeTf = TIMEFRAME_ALIASES[sub] || "all";
    const payload = await AnalyticsCommand.buildAnalyticsPayload(
      this.client,
      "overview",
      activeTf,
      message.author.id,
      false,
    );

    return message.reply({
      components: payload.components,
      files: payload.files,
      flags: payload.flags,
    });
  }
}

module.exports = AnalyticsCommand;
