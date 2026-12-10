const Command = require("../../structures/Command");
const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  MessageFlags,
} = require("discord.js");

const { genetareNightMarketImage } = require("../../structures/valorant/util/NightmarketDesign");
const { getUser, getUserAccounts } = require("../../structures/valorant/Valorant");
const { getNightmarket, buildReloginComponents } = require("../../structures/valorant/util/Shop");
const {
  getUserSettings,
  formatRiotTag,
  logComponentUsage,
} = require("../../structures/database/Database");

const buildNightmarketEmbed = (
  username,
  avatarUrl,
  convertedDuration,
  requesterTag,
  revealedCount = 6,
) => {
  const statusLine =
    revealedCount < 6
      ? `Click a card below to reveal (**${revealedCount}/6 revealed**) · Ends <t:${convertedDuration}:R>`
      : `Nightmarket ends <t:${convertedDuration}:R>`;

  return new EmbedBuilder()
    .setColor("Red")
    .setAuthor({
      name: `Nightmarket information for: ${username}`,
      iconURL: avatarUrl,
    })
    .setDescription(statusLine)
    .setImage("attachment://nightmarket.png")
    .setFooter({ text: `Requested by: ${requesterTag}` });
};

const buildNightmarketComponents = (accountsCount, userId) => {
  if (accountsCount <= 1) return [];
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`nightmarket-switch-btn:${userId}`)
        .setLabel("Switch Account")
        .setStyle(ButtonStyle.Success),
    ),
  ];
};

const TIER_BUTTON_EMOJIS = {
  Select: "<:select_tier:1580482895968215100>",
  Deluxe: "<:deluxe_tier:1580482961369858179>",
  Premium: "<:premium_tier:1580483354711818240>",
  Exclusive: "<:exclusive_tier:1580483428271390761>",
  Ultra: "<:ultra_tier:1580483478103916646>",
};

const buildFlipComponents = (
  nightmarketStore,
  revealedMask,
  accountsCount,
  userId,
  expired = false,
) => {
  const allRevealed = revealedMask.every(Boolean);
  if (allRevealed) {
    return buildNightmarketComponents(accountsCount, userId);
  }

  const makeCardButton = (idx) => {
    const skin = nightmarketStore[`skin_${idx + 1}`];
    const isRevealed = Boolean(revealedMask[idx]);
    const emoji = TIER_BUTTON_EMOJIS[skin?.tierName] || TIER_BUTTON_EMOJIS.Select;

    return new ButtonBuilder()
      .setCustomId(`nightmarket-flip:${idx}`)
      .setEmoji(emoji)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(expired || isRevealed);
  };

  const row1 = new ActionRowBuilder().addComponents(
    makeCardButton(0),
    makeCardButton(1),
    makeCardButton(2),
  );
  const row2 = new ActionRowBuilder().addComponents(
    makeCardButton(3),
    makeCardButton(4),
    makeCardButton(5),
  );

  const actionButtons = [
    new ButtonBuilder()
      .setCustomId("nightmarket-reveal-all")
      .setLabel("Show All")
      .setStyle(ButtonStyle.Primary)
      .setDisabled(expired),
  ];

  if (accountsCount > 1) {
    actionButtons.push(
      new ButtonBuilder()
        .setCustomId(`nightmarket-switch-btn:${userId}`)
        .setLabel("Switch Account")
        .setStyle(ButtonStyle.Success),
    );
  }

  const row3 = new ActionRowBuilder().addComponents(...actionButtons);
  return [row1, row2, row3];
};

class NightmarketCommand extends Command {
  constructor(...args) {
    super(...args, {
      description: "Fetch your current Nightmarket in Valorant!",
      category: "Valorant",
      categoryEmoji: "<:valorant_logo:965476928930852864>",
      guildOnly: false,
      devMode: false,
      userPerms: [],
      botPerms: [],
      options: [],
    });
  }

  async run(interaction) {
    const settings = getUserSettings(interaction.user.id);
    await interaction.deferReply(settings.privateMode ? { flags: MessageFlags.Ephemeral } : {});

    const embed = new EmbedBuilder().setColor("Red");

    try {
      const nightmarketStore = await getNightmarket(interaction.user.id);
      const user = getUser(interaction.user.id);
      const accounts = getUserAccounts(interaction.user.id);
      const displayTag = formatRiotTag(interaction.user.id, user.username);

      const revealedMask = [1, 2, 3, 4, 5, 6].map((n) =>
        Boolean(nightmarketStore[`skin_${n}`]?.isSeen),
      );

      const renderPayload = async (expired = false) => {
        const revealedCount = revealedMask.filter(Boolean).length;
        const image = await genetareNightMarketImage(nightmarketStore, revealedMask);
        return {
          embeds: [
            buildNightmarketEmbed(
              displayTag,
              interaction.user.displayAvatarURL(),
              nightmarketStore.convertedNightmarketDuration,
              interaction.user.tag,
              revealedCount,
            ),
          ],
          files: [image],
          attachments: [],
          components: buildFlipComponents(
            nightmarketStore,
            revealedMask,
            accounts.length,
            interaction.user.id,
            expired,
          ),
        };
      };

      const msg = await interaction.editReply(await renderPayload(false));

      if (revealedMask.every(Boolean)) return;

      const collector = msg.createMessageComponentCollector({
        componentType: ComponentType.Button,
        time: 180000,
      });

      collector.on("collect", async (inter) => {
        if (inter.customId.startsWith("nightmarket-switch-btn:")) {
          collector.stop("switched");
          return;
        }

        if (inter.user.id !== interaction.user.id) {
          return inter.reply({
            embeds: [
              new EmbedBuilder()
                .setColor("Red")
                .setAuthor({
                  name: "Nightmarket Status: FAILED",
                  iconURL: interaction.user.displayAvatarURL(),
                })
                .setDescription("Sorry, this button is not for you!"),
            ],
            flags: MessageFlags.Ephemeral,
          });
        }

        logComponentUsage(inter.customId, "isButton", inter.user.id, inter.guildId);

        if (inter.customId === "nightmarket-reveal-all") {
          for (let i = 0; i < 6; i++) revealedMask[i] = true;
          await inter.deferUpdate();
          await inter.editReply(await renderPayload(false));
          collector.stop("revealed_all");
          return;
        }

        if (inter.customId.startsWith("nightmarket-flip:")) {
          const idx = Number.parseInt(inter.customId.split(":")[1], 10);
          if (Number.isInteger(idx) && idx >= 0 && idx < 6) {
            revealedMask[idx] = true;
          }
          await inter.deferUpdate();
          await inter.editReply(await renderPayload(false));
          if (revealedMask.every(Boolean)) {
            collector.stop("revealed_all");
          }
        }
      });

      collector.on("end", (_collected, reason) => {
        if (reason === "revealed_all" || reason === "switched") return;
        interaction
          .editReply({
            components: buildFlipComponents(
              nightmarketStore,
              revealedMask,
              accounts.length,
              interaction.user.id,
              true,
            ),
          })
          .catch(() => null);
      });
    } catch (err) {
      this.client.logger.err(`[VALORANT-NIGHTMARKET] - ${err.message}`);

      return interaction.editReply({
        embeds: [
          embed
            .setAuthor({
              name: "Nightmarket Status: ERROR",
              iconURL: interaction.user.displayAvatarURL(),
            })
            .setDescription(err.message),
        ],
        components: buildReloginComponents(err.message),
      });
    }
  }
}

NightmarketCommand.buildNightmarketEmbed = buildNightmarketEmbed;
NightmarketCommand.buildNightmarketComponents = buildNightmarketComponents;

module.exports = NightmarketCommand;
