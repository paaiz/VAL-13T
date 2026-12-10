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
const {
  getNightmarketChanceStats,
  getSkinNightmarketChance,
} = require("../../structures/database/Database");
const { generateStoreChanceBarChart } = require("../../structures/valorant/util/AnalyticsCharts");
const {
  searchSkins,
  getSkinIndex,
  loadWeaponSkins,
} = require("../../structures/valorant/util/Cache");

const VALORANT_EMOJI = "<:valorant_logo:965476928930852864>";
const PER_PAGE = 10;

const TIMEFRAMES = [
  { id: "current", label: "Current Night.Market", prefix: "Current" },
  { id: "all", label: "All Time", prefix: "All-Time" },
];

const getTfMeta = (tfId) => TIMEFRAMES.find((t) => t.id === tfId) || TIMEFRAMES[0];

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
    return `-# ${prefix}VAL-13T • Tracking starts automatically as players run /nightmarket`;
  }
  const sinceSec = Math.floor(trackingSince / 1000);
  const updatedSec = Math.floor(lastUpdated / 1000);
  return `-# ${prefix}Tracking since <t:${sinceSec}:D> • Last updated <t:${updatedSec}:R>`;
};

const buildTimeframeSelectRow = (currentTfId, contextValue) => {
  const tf = getTfMeta(currentTfId);
  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId("nightmarket-chance-tf")
      .setPlaceholder(`Timeframe: ${tf.label}`)
      .addOptions(
        TIMEFRAMES.map((t) => ({
          label: t.label,
          value: `${contextValue}:${t.id}`,
          description: `View Night.Market chance data for ${t.label.toLowerCase()}`,
          default: t.id === tf.id,
        })),
      ),
  );
};

const buildLeaderboardPayload = async ({ timeframe = "current", mode = "desc", page = 1 } = {}) => {
  const tf = getTfMeta(timeframe);
  const safeMode = mode === "asc" ? "asc" : "desc";
  const nextMode = safeMode === "desc" ? "asc" : "desc";
  const stats = getNightmarketChanceStats({
    timeframe: tf.id,
    sort: safeMode,
    page,
    perPage: PER_PAGE,
  });

  const container = new ContainerBuilder().setAccentColor(0xff4655);

  const modeTitle =
    safeMode === "asc" ? "Lowest Chance Night.Market Skins" : "Best Chance Night.Market Skins";
  const fullTitle = `${tf.prefix} ${modeTitle}`;
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `### ${fullTitle}`,
        stats.totalScans > 0
          ? `Based on **${stats.totalScans.toLocaleString("en-US")}** different Night.Markets (**${stats.uniqueSkins.toLocaleString("en-US")}** tracked skins)`
          : "No Night.Market scans recorded yet.",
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
      sourceLabel: "Night.Markets",
      fileName: "nightmarket-chance.png",
    });
    files.push(chartAttachment);

    container.addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(
        new MediaGalleryItemBuilder().setURL("attachment://nightmarket-chance.png"),
      ),
    );
  }

  const tfSelectRow = buildTimeframeSelectRow(tf.id, `lb:${safeMode}`);
  const prevPage = Math.max(1, stats.page - 1);
  const nextPage = Math.min(stats.totalPages, stats.page + 1);

  const controlRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`nightmarket-chance-btn:prev:${tf.id}:${safeMode}:${prevPage}`)
      .setLabel("◀")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(stats.page <= 1),
    new ButtonBuilder()
      .setCustomId(`nightmarket-chance-btn:mode:${tf.id}:${nextMode}:1`)
      .setLabel(safeMode === "desc" ? "View Lowest Chance" : "View Best Chance")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(`nightmarket-chance-btn:search:${tf.id}:${safeMode}:${stats.page}`)
      .setLabel("Search Skin")
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId(`nightmarket-chance-btn:next:${tf.id}:${safeMode}:${nextPage}`)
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

const buildSkinChancePayload = (skin, timeframe = "current") => {
  const tf = getTfMeta(timeframe);
  const stats = getSkinNightmarketChance(skin.uuid, tf.id);

  const discountLine =
    stats.avgDiscount != null
      ? `**-${stats.avgDiscount.toFixed(1)}%** avg (best: **-${stats.maxDiscount}%**)`
      : "No discount data yet";

  const lines = [
    `### ${skin.name}`,
    `- Observed Chance: **${stats.chance.toFixed(2)}%** (${tf.label})`,
    `- Appearances: **${stats.count.toLocaleString("en-US")}** / **${stats.totalScans.toLocaleString("en-US")}** Night.Markets`,
    `- Discount: ${discountLine}`,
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
      .setCustomId(`nightmarket-chance-btn:search:${tf.id}:desc:1`)
      .setLabel("Search Another")
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId(`nightmarket-chance-btn:mode:${tf.id}:desc:1`)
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

class NightmarketChanceCommand extends Command {
  constructor(...args) {
    super(...args, {
      name: "nightmarket-chance",
      description: "Check how often weapon skins appear in Night.Market across VAL-13T!",
      category: "Valorant",
      categoryEmoji: VALORANT_EMOJI,
      guildOnly: false,
      devMode: false,
      userPerms: [],
      botPerms: [],
      options: [
        {
          name: "timeframe",
          description: "Time window to analyze (default: Current Night.Market)",
          type: ApplicationCommandOptionType.String,
          required: false,
          choices: TIMEFRAMES.map((t) => ({ name: t.label, value: t.id })),
        },
        {
          name: "skin",
          description: "Optional: check the Night.Market drop rate and average discount of a skin",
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
    const timeframe = interaction.options.getString("timeframe") || "current";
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

NightmarketChanceCommand.findSkinByUuid = findSkinByUuid;
NightmarketChanceCommand.buildLeaderboardPayload = buildLeaderboardPayload;
NightmarketChanceCommand.buildSkinChancePayload = buildSkinChancePayload;

module.exports = NightmarketChanceCommand;
