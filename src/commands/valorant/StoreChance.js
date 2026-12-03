const Command = require("../../structures/Command");
const {
  ApplicationCommandOptionType,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  SectionBuilder,
  ThumbnailBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  MessageFlags,
} = require("discord.js");
const { getStoreChanceStats, getSkinStoreChance } = require("../../structures/database/Database");
const { generateStoreChanceBarChart } = require("../../structures/valorant/util/AnalyticsCharts");
const {
  searchSkins,
  getSkinIndex,
  loadWeaponSkins,
} = require("../../structures/valorant/util/Cache");

const VALORANT_EMOJI = "<:valorant_logo:965476928930852864>";
const PER_PAGE = 10;

const TIMEFRAMES = [
  { id: "today", short: "Today", label: "Today", prefix: "Today's" },
  { id: "7d", short: "7d", label: "Last 7 Days", prefix: "7-Day" },
  { id: "30d", short: "30d", label: "Last 30 Days", prefix: "30-Day" },
  { id: "all", short: "All", label: "All Time", prefix: "All-Time" },
];

const getTfMeta = (tfId) => TIMEFRAMES.find((t) => t.id === tfId) || TIMEFRAMES[3];

const findSkinByUuid = async (uuid) => {
  let skinIndex = getSkinIndex();
  if (!Array.isArray(skinIndex) || !skinIndex.length) {
    await loadWeaponSkins();
    skinIndex = getSkinIndex();
  }
  if (!Array.isArray(skinIndex)) return null;
  return skinIndex.find((s) => s.uuid === uuid || s.skinUuid === uuid) || null;
};

const buildFooterText = (trackingSince, lastUpdated, pageInfo = "") => {
  const prefix = pageInfo ? `${pageInfo} • ` : "";
  if (!trackingSince || !lastUpdated) {
    return `-# ${prefix}VAL-13T • Tracking starts automatically as players run /store or receive daily DMs`;
  }
  const sinceSec = Math.floor(trackingSince / 1000);
  const updatedSec = Math.floor(lastUpdated / 1000);
  return `-# ${prefix}Tracking since <t:${sinceSec}:D> • Last updated <t:${updatedSec}:R>`;
};

const buildTimeframeSelectRow = (currentTfId, contextValue) => {
  const tf = getTfMeta(currentTfId);
  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId("store-chance-tf")
      .setPlaceholder(`Timeframe: ${tf.label}`)
      .addOptions(
        TIMEFRAMES.map((t) => ({
          label: t.label,
          value: `${contextValue}:${t.id}`,
          description: `View store chance data for ${t.label.toLowerCase()}`,
          default: t.id === tf.id,
        })),
      ),
  );
};

const buildLeaderboardPayload = async ({ timeframe = "all", mode = "desc", page = 1 } = {}) => {
  const tf = getTfMeta(timeframe);
  const safeMode = mode === "asc" ? "asc" : "desc";
  const nextMode = safeMode === "desc" ? "asc" : "desc";
  const stats = getStoreChanceStats({
    timeframe: tf.id,
    sort: safeMode,
    page,
    perPage: PER_PAGE,
  });

  const container = new ContainerBuilder().setAccentColor(0xff4655);

  const modeTitle = safeMode === "asc" ? "Lowest Chance Store Skins" : "Best Chance Store Skins";
  const fullTitle = `${tf.prefix} ${modeTitle}`;
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `### ${fullTitle}`,
        stats.totalScans > 0
          ? `Based on **${stats.totalScans.toLocaleString("en-US")}** different daily stores (**${stats.uniqueSkins.toLocaleString("en-US")}** tracked skins)`
          : "No store scans recorded for this timeframe yet. Check back after players run `/store`!",
      ].join("\n"),
    ),
  );

  const files = [];
  if (stats.skins.length > 0) {
    const chartAttachment = generateStoreChanceBarChart(stats.skins, stats.totalScans, {
      title: fullTitle,
      mode: safeMode,
      page: stats.page,
      totalPages: stats.totalPages,
    });
    files.push(chartAttachment);

    container.addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(
        new MediaGalleryItemBuilder().setURL("attachment://store-chance.png"),
      ),
    );
  }

  const tfSelectRow = buildTimeframeSelectRow(tf.id, `lb:${safeMode}`);
  const prevPage = Math.max(1, stats.page - 1);
  const nextPage = Math.min(stats.totalPages, stats.page + 1);

  const controlRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`store-chance-btn:prev:${tf.id}:${safeMode}:${prevPage}`)
      .setLabel("◀")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(stats.page <= 1),
    new ButtonBuilder()
      .setCustomId(`store-chance-btn:mode:${tf.id}:${nextMode}:1`)
      .setLabel(safeMode === "desc" ? "View Lowest Chance" : "View Best Chance")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(`store-chance-btn:search:${tf.id}:${safeMode}:${stats.page}`)
      .setLabel("Search Skin")
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId(`store-chance-btn:next:${tf.id}:${safeMode}:${nextPage}`)
      .setLabel("▶")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(stats.page >= stats.totalPages),
  );

  const pageLabel = stats.skins.length > 0 ? `Page ${stats.page}/${stats.totalPages}` : "";

  container
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(tfSelectRow)
    .addActionRowComponents(controlRow)
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        buildFooterText(stats.trackingSince, stats.lastUpdated, pageLabel),
      ),
    );

  return {
    components: [container],
    files,
    flags: MessageFlags.IsComponentsV2,
  };
};

const buildSkinChancePayload = (skin, timeframe = "all") => {
  const tf = getTfMeta(timeframe);
  const stats = getSkinStoreChance(skin.uuid, tf.id);

  const lines = [
    `### ${skin.name}`,
    `- Observed Chance: **${stats.chance.toFixed(2)}%** (${tf.label})`,
    `- Appearances: **${stats.count.toLocaleString("en-US")}** / **${stats.totalScans.toLocaleString("en-US")}** daily stores`,
    `- Rank: ${stats.rank ? `\`[${stats.rank}/${stats.uniqueSkins}]\`` : "Not observed in this timeframe"}`,
    `- Last Seen: ${stats.lastSeen ? `<t:${Math.floor(stats.lastSeen / 1000)}:R>` : "Never"}`,
  ];

  const container = new ContainerBuilder().setAccentColor(0xff4655);

  if (skin.icon) {
    container.addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join("\n")))
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(skin.icon)),
    );
  } else {
    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join("\n")));
  }

  const tfSelectRow = buildTimeframeSelectRow(tf.id, `skin:${skin.uuid}`);
  const actionRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`store-chance-btn:search:${tf.id}:desc:1`)
      .setLabel("Search Another")
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId(`store-chance-btn:mode:${tf.id}:desc:1`)
      .setLabel("Back to Chart")
      .setStyle(ButtonStyle.Secondary),
  );

  container
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(tfSelectRow)
    .addActionRowComponents(actionRow)
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(buildFooterText(stats.trackingSince, stats.lastUpdated)),
    );

  return {
    components: [container],
    files: [],
    flags: MessageFlags.IsComponentsV2,
  };
};

class StoreChanceCommand extends Command {
  constructor(...args) {
    super(...args, {
      name: "store-chance",
      description: "Check how often weapon skins appear in the Daily Store across VAL-13T!",
      category: "Valorant",
      categoryEmoji: VALORANT_EMOJI,
      guildOnly: false,
      devMode: false,
      userPerms: [],
      botPerms: [],
      options: [
        {
          name: "timeframe",
          description: "Time window to analyze (default: All Time)",
          type: ApplicationCommandOptionType.String,
          required: false,
          choices: TIMEFRAMES.map((t) => ({ name: t.label, value: t.id })),
        },
        {
          name: "skin",
          description: "Optional: check the exact store appearance chance of a specific skin",
          type: ApplicationCommandOptionType.String,
          required: false,
          autocomplete: true,
        },
      ],
    });
  }

  async autocomplete(interaction) {
    const focused = interaction.options.getFocused();
    let results = searchSkins(focused, 25);
    if (!results.length && !focused) {
      await loadWeaponSkins();
      results = searchSkins(focused, 25);
    }
    return interaction.respond(
      results.map((s) => ({
        name: s.name.slice(0, 100),
        value: s.uuid,
      })),
    );
  }

  async run(interaction) {
    const timeframe = interaction.options.getString("timeframe") || "all";
    const skinQuery = interaction.options.getString("skin");

    await interaction.deferReply();

    if (skinQuery) {
      let skin = await findSkinByUuid(skinQuery);
      if (!skin) {
        const matches = searchSkins(skinQuery, 1);
        skin = matches[0] || null;
      }

      if (!skin) {
        return interaction.editReply({
          content: `Could not find a weapon skin matching **${skinQuery}**.`,
        });
      }

      return interaction.editReply(buildSkinChancePayload(skin, timeframe));
    }

    return interaction.editReply(
      await buildLeaderboardPayload({ timeframe, mode: "desc", page: 1 }),
    );
  }
}

StoreChanceCommand.findSkinByUuid = findSkinByUuid;
StoreChanceCommand.buildLeaderboardPayload = buildLeaderboardPayload;
StoreChanceCommand.buildSkinChancePayload = buildSkinChancePayload;

module.exports = StoreChanceCommand;
