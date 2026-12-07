const Command = require("../structures/PrefixCommand");
const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");
const {
  getCommandStats,
  getDailyCommandTrend,
  getComponentStats,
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

    const chartDays = timeframe === "30d" ? 30 : 7;
    const chartDates = Array.from({ length: chartDays }, (_, i) =>
      getJakartaDateOffset(chartDays - 1 - i),
    );

    commands.push(["MGET", ...chartDates.map((d) => `val13t:pv:${d}`)]);
    for (const d of chartDates) {
      commands.push(["PFCOUNT", `val13t:uv:${d}`]);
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
    if (!Array.isArray(data) || data.length < 7 + chartDates.length) return null;

    const sumResult = (val) => {
      if (Array.isArray(val)) {
        return val.reduce((acc, item) => acc + (parseInt(item, 10) || 0), 0);
      }
      return parseInt(val, 10) || 0;
    };

    const pvArr = Array.isArray(data[6]?.result) ? data[6].result : [];

    return {
      pageviews: sumResult(data[0]?.result),
      uniqueVisitors: parseInt(data[1]?.result, 10) || 0,
      installClicks: sumResult(data[2]?.result),
      userInstallClicks: parseInt(data[3]?.result, 10) || 0,
      serverInstallClicks: parseInt(data[4]?.result, 10) || 0,
      universalInstallClicks: parseInt(data[5]?.result, 10) || 0,
      dailySeries: {
        days: chartDays,
        labels: chartDates.map((d) => d.slice(5)),
        pageviews: chartDates.map((_, idx) => parseInt(pvArr[idx], 10) || 0),
        visitors: chartDates.map((_, idx) => parseInt(data[7 + idx]?.result, 10) || 0),
      },
    };
  } catch {
    return null;
  }
};

const buildControlsRow = (ownerId, activeTf, mode = "live") =>
  new ActionRowBuilder().addComponents(
    ...TIMEFRAMES.map((tf) =>
      new ButtonBuilder()
        .setCustomId(`analytics-tf:${ownerId}:${mode}:${tf.id}`)
        .setLabel(tf.short)
        .setStyle(tf.id === activeTf ? ButtonStyle.Primary : ButtonStyle.Secondary)
        .setDisabled(tf.id === activeTf),
    ),
    new ButtonBuilder()
      .setCustomId(`analytics-refresh:${ownerId}:${mode}:${activeTf}`)
      .setLabel("Refresh")
      .setEmoji("🔄")
      .setStyle(ButtonStyle.Success),
  );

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
      if (parsed?.channelId && Array.isArray(parsed?.messageIds) && parsed.messageIds.length === 3) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }

  static saveLiveDashboardConfig(config) {
    setSystemSetting(LIVE_DASHBOARD_KEY, config ? JSON.stringify(config) : "");
  }

  /**
   * Builds all 3 full-size Components V2 cards for the Live Analytics Channel:
   * 1. Overview, Database & Runtime + Daily Command Activity Chart
   * 2. Command Usage + Top Commands Horizontal Bar Chart
   * 3. Website Traffic + Daily Pageviews & Visitors Chart + Control Buttons
   */
  static async buildMultiCardPayloads(client, timeframe = "24h", ownerId = "", isLive = true) {
    const activeTf = TIMEFRAME_ALIASES[timeframe] || "24h";
    const tfMeta = TIMEFRAMES.find((t) => t.id === activeTf) || TIMEFRAMES[0];

    const registeredNames = Array.from(client.commands.keys());

    const [stats, webStats] = await Promise.all([
      Promise.resolve(getCommandStats(activeTf, registeredNames)),
      fetchWebsiteTraffic(activeTf),
    ]);

    const { overview, allCommands, dbTotals } = stats;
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
    const nowSec = Math.floor(Date.now() / 1000);

    // --- CARD 1: Overview, Database & Runtime ---
    const trendDays = activeTf === "30d" ? 30 : 7;
    const trend = getDailyCommandTrend(trendDays);
    const overviewChart = generateLineAreaChart({
      title: `Daily Command Activity (Last ${trendDays} Days)`,
      subtitle: "Asia/Jakarta (WIB) • Slash commands executed per day",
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

    const card1 = new ContainerBuilder()
      .setAccentColor(0xff4655)
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `### 📊 VAL-13T Overview & Runtime`,
            `Live bot scale, Valorant storage summary, and system health for **${tfMeta.label}**.`,
          ].join("\n"),
        ),
      )
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**Bot Scale & Runtime**`,
            `- **Servers:** \`${totalGuilds.toLocaleString()}\` (\`${totalMembers.toLocaleString()}\` members)`,
            `- **Slash Commands:** \`${client.commands.size}\` loaded`,
            `- **Gateway Ping:** \`${client.ws.ping}ms\``,
            `- **Memory (Heap / RSS):** \`${heapUsedMb} MB\` / \`${rssMb} MB\``,
            `- **Uptime:** <t:${uptimeSec}:R>`,
            "",
            `**Valorant Database**`,
            `- **Linked Accounts:** \`${dbTotals.total_accounts || 0}\` (\`${dbTotals.total_users || 0}\` users)`,
            `- **Daily Store Auto-DM:** \`${dbTotals.auto_dm_accounts || 0}\` accounts`,
            `- **Wishlist Items:** \`${dbTotals.total_wishlists || 0}\` (\`${dbTotals.users_with_wishlist || 0}\` users)`,
          ].join("\n"),
        ),
      )
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems(
          new MediaGalleryItemBuilder().setURL("attachment://analytics-chart.png"),
        ),
      );

    // --- CARD 2: Command Usage + Detailed UI Interactions + All Commands Bar Chart ---
    const compStats = getComponentStats(activeTf, 10);
    const totalAllActions = totalCmds + compStats.totalInteractions;
    const uiSharePct =
      totalAllActions > 0 ? ((compStats.totalInteractions / totalAllActions) * 100).toFixed(1) : "0.0";
    const { byType, settingsAdoption } = compStats;

    const card2SummaryLines = [
      "**Activity Overview**",
      `- **Slash Commands:** \`${totalCmds.toLocaleString()}\` (\`${uniqueUsers.toLocaleString()}\` users · \`${uniqueGuilds.toLocaleString()}\` servers)`,
      `- **Interactive UI:** \`${compStats.totalInteractions.toLocaleString()}\` (\`${compStats.uniqueUsers.toLocaleString()}\` users · \`${uiSharePct}%\` of total actions)`,
      `- **UI Breakdown:** \`${byType.buttons.toLocaleString()}\` buttons · \`${byType.selectMenus.toLocaleString()}\` select menus · \`${byType.modals.toLocaleString()}\` modals`,
      `- **Profile Settings:** \`${settingsAdoption.privateMode}\` Private Mode · \`${settingsAdoption.hideRiotId}\` Hide Riot ID · \`${settingsAdoption.customCurrency}\` Custom Currency`,
    ];

    if (compStats.topComponents.length > 0) {
      card2SummaryLines.push("", "**Top Interactive Actions (Detail)**");
      for (const item of compStats.topComponents) {
        card2SummaryLines.push(
          `- **${item.label}:** \`${item.count.toLocaleString()}\` (\`${item.sharePct}%\` · \`${item.uniqueUsers}\` users)`,
        );
      }
    } else {
      card2SummaryLines.push("", "-# No button or menu interactions recorded for this timeframe yet.");
    }

    const commandsChart = generateCommandBarChart(allCommands, totalCmds, tfMeta.label);
    const card2 = new ContainerBuilder()
      .setAccentColor(0xff4655)
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `### ⚡ Command & UI Usage (${tfMeta.label})`,
            `Slash command activity and button/menu interactions recorded during this period.`,
          ].join("\n"),
        ),
      )
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(card2SummaryLines.join("\n")))
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems(
          new MediaGalleryItemBuilder().setURL("attachment://analytics-chart.png"),
        ),
      );

    // --- CARD 3: Website Traffic + Controls ---
    let webChart = null;
    const webLines = webStats
      ? [
          `**Traffic Summary**`,
          `- **Pageviews:** \`${webStats.pageviews.toLocaleString()}\``,
          `- **Unique Visitors:** \`${webStats.uniqueVisitors.toLocaleString()}\``,
          `- **Install Clicks:** \`${webStats.installClicks.toLocaleString()}\``,
          "",
          `**All-Time Button Clicks**`,
          `- **Add to My Apps:** \`${webStats.userInstallClicks.toLocaleString()}\``,
          `- **Add to Server:** \`${webStats.serverInstallClicks.toLocaleString()}\``,
          `- **Navbar Add to Discord:** \`${webStats.universalInstallClicks.toLocaleString()}\``,
        ]
      : [
          `Website traffic is currently unavailable.`,
          `-# Make sure \`UPSTASH_REDIS_REST_URL\` and \`UPSTASH_REDIS_REST_TOKEN\` are set in \`.env\`.`,
        ];

    if (webStats?.dailySeries) {
      webChart = generateLineAreaChart({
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

    const card3 = new ContainerBuilder()
      .setAccentColor(0xff4655)
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `### 🌐 Website Traffic (${tfMeta.label})`,
            `Live visitor metrics and install clicks tracked from **val-13t.vercel.app**.`,
          ].join("\n"),
        ),
      )
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(webLines.join("\n")));

    if (webChart) {
      card3.addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems(
          new MediaGalleryItemBuilder().setURL("attachment://analytics-chart.png"),
        ),
      );
    }

    card3
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )
      .addActionRowComponents(buildControlsRow(ownerId, activeTf, isLive ? "live" : "single"))
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          isLive
            ? `-# 🟢 Live Dashboard • Auto-updates every 5m • Last updated <t:${nowSec}:R>`
            : `-# VAL-13T Analytics • Updated <t:${nowSec}:R>`,
        ),
      );

    return [
      {
        components: [card1],
        files: [overviewChart],
        attachments: [],
        flags: MessageFlags.IsComponentsV2,
      },
      {
        components: [card2],
        files: [commandsChart],
        attachments: [],
        flags: MessageFlags.IsComponentsV2,
      },
      {
        components: [card3],
        files: webChart ? [webChart] : [],
        attachments: [],
        flags: MessageFlags.IsComponentsV2,
      },
    ];
  }

  /**
   * Builds a compact single-card summary for one-off `v-analytics [tf]` usage outside live channels.
   */
  static async buildSingleCardPayload(client, timeframe = "all", ownerId = "") {
    const activeTf = TIMEFRAME_ALIASES[timeframe] || "all";
    const tfMeta = TIMEFRAMES.find((t) => t.id === activeTf) || TIMEFRAMES[3];

    const registeredNames = Array.from(client.commands.keys());

    const [stats, webStats] = await Promise.all([
      Promise.resolve(getCommandStats(activeTf, registeredNames)),
      fetchWebsiteTraffic(activeTf),
    ]);

    const { overview, allCommands, dbTotals } = stats;
    const totalCmds = overview.total_commands || 0;
    const uniqueUsers = overview.unique_users || 0;
    const totalGuilds = client.guilds.cache.size;
    const totalMembers = client.guilds.cache.reduce((a, g) => a + (g.memberCount || 0), 0);
    const heapUsedMb = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1);
    const uptimeSec = Math.floor(
      (Date.now() - (client.uptime || process.uptime() * 1000)) / 1000,
    );

    const webLines = webStats
      ? [
          `- **Website Pageviews:** \`${webStats.pageviews.toLocaleString()}\``,
          `- **Unique Visitors:** \`${webStats.uniqueVisitors.toLocaleString()}\``,
          `- **Install Clicks:** \`${webStats.installClicks.toLocaleString()}\``,
        ]
      : [`- **Website:** *Upstash Redis not configured*`];

    const chart = generateCommandBarChart(allCommands, totalCmds, tfMeta.label);

    const container = new ContainerBuilder()
      .setAccentColor(0xff4655)
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `### 📊 VAL-13T Analytics (${tfMeta.label})`,
            `Overview of bot usage, database storage, and website traffic.`,
          ].join("\n"),
        ),
      )
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**Bot & Commands**`,
            `- **Servers:** \`${totalGuilds.toLocaleString()}\` (\`${totalMembers.toLocaleString()}\` members)`,
            `- **Command Executions:** \`${totalCmds.toLocaleString()}\` (\`${uniqueUsers.toLocaleString()}\` active users)`,
            `- **Runtime:** \`${client.ws.ping}ms\` ping • \`${heapUsedMb} MB\` RAM • Uptime <t:${uptimeSec}:R>`,
            "",
            `**Database & Website**`,
            `- **Linked Accounts:** \`${dbTotals.total_accounts || 0}\` • **Auto-DM:** \`${dbTotals.auto_dm_accounts || 0}\` • **Wishlists:** \`${dbTotals.total_wishlists || 0}\``,
            ...webLines,
          ].join("\n"),
        ),
      )
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems(
          new MediaGalleryItemBuilder().setURL("attachment://analytics-chart.png"),
        ),
      )
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )
      .addActionRowComponents(buildControlsRow(ownerId, activeTf, "single"))
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `-# Tip: Use \`v-analytics setup #channel\` for the 3-card live dashboard • Updated <t:${Math.floor(Date.now() / 1000)}:R>`,
        ),
      );

    return {
      components: [container],
      files: [chart],
      attachments: [],
      flags: MessageFlags.IsComponentsV2,
    };
  }

  static async refreshLiveDashboard(client, overrideTimeframe = null) {
    const live = AnalyticsCommand.getLiveDashboardConfig();
    if (!live) return false;

    const activeTf = overrideTimeframe ? TIMEFRAME_ALIASES[overrideTimeframe] || live.timeframe : live.timeframe || "24h";
    if (overrideTimeframe && activeTf !== live.timeframe) {
      AnalyticsCommand.saveLiveDashboardConfig({ ...live, timeframe: activeTf });
    }

    try {
      const channel = await client.channels.fetch(live.channelId).catch(() => null);
      if (!channel || !channel.isTextBased()) {
        client.logger.warn("[ANALYTICS-LIVE] Configured channel not found. Disabling live dashboard.");
        AnalyticsCommand.saveLiveDashboardConfig(null);
        return false;
      }

      const payloads = await AnalyticsCommand.buildMultiCardPayloads(
        client,
        activeTf,
        live.ownerId || "",
        true,
      );

      for (let i = 0; i < 3; i++) {
        const msg = await channel.messages.fetch(live.messageIds[i]).catch(() => null);
        if (!msg) {
          client.logger.warn("[ANALYTICS-LIVE] A dashboard card was deleted. Disabling live dashboard.");
          AnalyticsCommand.saveLiveDashboardConfig(null);
          return false;
        }
        await msg.edit(payloads[i]);
      }

      return true;
    } catch (err) {
      if (err?.code === 10008 || err?.code === 10003) {
        AnalyticsCommand.saveLiveDashboardConfig(null);
      } else {
        client.logger.err(`[ANALYTICS-LIVE] Failed to refresh dashboard: ${err.message}`);
      }
      return false;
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

      const payloads = await AnalyticsCommand.buildMultiCardPayloads(
        this.client,
        "24h",
        message.author.id,
        true,
      );

      const messageIds = [];
      for (const payload of payloads) {
        const sent = await targetChannel.send({
          components: payload.components,
          files: payload.files,
          flags: payload.flags,
        });
        messageIds.push(sent.id);
      }

      AnalyticsCommand.saveLiveDashboardConfig({
        channelId: targetChannel.id,
        messageIds,
        timeframe: "24h",
        ownerId: message.author.id,
      });

      if (targetChannel.id !== message.channel.id) {
        return message.reply({
          content: `3-Card Live Analytics Dashboard is now active in ${targetChannel} and will auto-update every **5 minutes**!`,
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
    const payload = await AnalyticsCommand.buildSingleCardPayload(
      this.client,
      activeTf,
      message.author.id,
    );

    return message.reply({
      components: payload.components,
      files: payload.files,
      flags: payload.flags,
    });
  }
}

module.exports = AnalyticsCommand;
