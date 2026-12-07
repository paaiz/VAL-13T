const Command = require("../../structures/Command");
const {
  ApplicationCommandOptionType,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");

const { getBalances, buildReloginComponents } = require("../../structures/valorant/util/Shop");
const { getUserAccounts } = require("../../structures/valorant/Valorant");
const { formatRiotTag } = require("../../structures/database/Database");

const buildBalancesEmbed = (userBalance, avatarUrl, userId = null) =>
  new EmbedBuilder()
    .setAuthor({
      name: `Balances information for: ${userId ? formatRiotTag(userId, userBalance.username) : userBalance.username}`,
      iconURL: avatarUrl,
    })
    .setColor("Red")
    .addFields(
      {
        name: `<:vp_png:974611751146496020> Valorant Point${userBalance.vp > 1 ? "s" : ""} (VP)`,
        value: `${userBalance.vp.toLocaleString()}`,
        inline: true,
      },
      {
        name: `<:rp_png:974612286041915422> Radianite Point${userBalance.rp > 1 ? "s" : ""} (RP)`,
        value: `${userBalance.rp.toLocaleString()}`,
        inline: true,
      },
      {
        name: `<:kc_png:1563849730491154563> Kingdom Credit${userBalance.kc > 1 ? "s" : ""} (KC)`,
        value: `${userBalance.kc.toLocaleString()}`,
        inline: true,
      },
    );

const buildBalancesComponents = (accountsCount, userId) => {
  if (accountsCount <= 1) return [];
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`balances-switch-btn:${userId}`)
        .setLabel("Switch Account")
        .setStyle(ButtonStyle.Success),
    ),
  ];
};

class BalancesCommand extends Command {
  constructor(...args) {
    super(...args, {
      description: "Check your current Valorant balances (VP, RP, Kingdom Credits).",
      category: "Valorant",
      categoryEmoji: "<:valorant_logo:965476928930852864>",
      guildOnly: false,
      devMode: false,
      userPerms: [],
      botPerms: [],
      options: [
        {
          name: "hide",
          description: "Hide or unhide your balance to others",
          type: ApplicationCommandOptionType.Boolean,
          required: false,
        },
      ],
    });
  }

  async run(interaction) {
    let isHidden = interaction.options.getBoolean("hide");
    if (isHidden === null) isHidden = true;

    const embed = new EmbedBuilder().setColor("Red");

    try {
      const userBalance = await getBalances(interaction.user.id);
      const accounts = getUserAccounts(interaction.user.id);

      await interaction.reply({
        embeds: [
          buildBalancesEmbed(userBalance, interaction.user.displayAvatarURL(), interaction.user.id),
        ],
        components: buildBalancesComponents(accounts.length, interaction.user.id),
        ...(isHidden ? { flags: MessageFlags.Ephemeral } : {}),
      });
    } catch (err) {
      this.client.logger.err(`[VALORANT-BALANCE] - ${err.message}`);
      return interaction.reply({
        embeds: [
          embed
            .setAuthor({
              name: "Balances status: ERROR",
              iconURL: interaction.user.displayAvatarURL(),
            })
            .setDescription(err.message),
        ],
        components: buildReloginComponents(err.message),
        flags: MessageFlags.Ephemeral,
      });
    }
  }
}

BalancesCommand.buildBalancesEmbed = buildBalancesEmbed;
BalancesCommand.buildBalancesComponents = buildBalancesComponents;

module.exports = BalancesCommand;
