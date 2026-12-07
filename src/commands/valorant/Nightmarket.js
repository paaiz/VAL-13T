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

const buildNightmarketEmbed = (username, avatarUrl, convertedDuration, requesterTag) =>
  new EmbedBuilder()
    .setColor("Red")
    .setAuthor({
      name: `Nightmarket information for: ${username}`,
      iconURL: avatarUrl,
    })
    .setDescription(`Nightmarket ends <t:${convertedDuration}:R>`)
    .setImage("attachment://nightmarket.png")
    .setFooter({ text: `Requested by: ${requesterTag}` });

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
    const embed = new EmbedBuilder().setColor("Red");

    try {
      const nightmarketStore = await getNightmarket(interaction.user.id);
      const image = await genetareNightMarketImage(nightmarketStore);
      const user = getUser(interaction.user.id);
      const accounts = getUserAccounts(interaction.user.id);

      const btnDisagree = new ButtonBuilder()
        .setStyle(ButtonStyle.Primary)
        .setLabel("Don't show me!")
        .setCustomId("user-disagree");
      const btnAgree = new ButtonBuilder()
        .setStyle(ButtonStyle.Danger)
        .setLabel("Yes, show me!")
        .setCustomId("user-agree");

      const confirmationButton = new ActionRowBuilder().addComponents(btnDisagree, btnAgree);
      const disabledButton = new ActionRowBuilder().addComponents(
        ButtonBuilder.from(btnDisagree).setDisabled(true),
        ButtonBuilder.from(btnAgree).setDisabled(true),
      );

      const msg = await interaction.reply({
        embeds: [
          embed
            .setAuthor({
              name: "Nightmarket Status: AWAITING CONFIRMATION",
              iconURL: interaction.user.displayAvatarURL(),
            })
            .setDescription("Are you sure you want to see your month's Nightmarket?")
            .setFooter({
              text: "This will instantly show all of your current Nightmarket weapon skins!",
            }),
        ],
        fetchReply: true,
        components: [confirmationButton],
      });

      let handled = false;
      const collector = msg.createMessageComponentCollector({
        componentType: ComponentType.Button,
        time: 60000,
      });

      collector.on("collect", async (inter) => {
        if (interaction.user.id !== inter.user.id) {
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

        switch (inter.customId) {
          case "user-disagree":
            handled = true;
            await inter.reply({ content: "Okay, I won't show you 😁", flags: MessageFlags.Ephemeral });
            await msg.edit({ components: [disabledButton] }).catch(() => null);
            setTimeout(() => msg.delete().catch(() => null), 2000);
            collector.stop();
            break;

          case "user-agree":
            handled = true;
            const { getUserSettings, formatRiotTag } = require("../../structures/database/Database");
            const settings = getUserSettings(interaction.user.id);
            await inter.deferReply(settings.privateMode ? { flags: MessageFlags.Ephemeral } : {});
            await inter
              .followUp({
                embeds: [
                  buildNightmarketEmbed(
                    formatRiotTag(interaction.user.id, user.username),
                    interaction.user.displayAvatarURL(),
                    nightmarketStore.convertedNightmarketDuration,
                    interaction.user.tag,
                  ),
                ],
                files: [image],
                components: buildNightmarketComponents(accounts.length, interaction.user.id),
              })
              .catch((err) => console.log(err.message));

            await msg.edit({ components: [disabledButton] }).catch(() => null);
            setTimeout(() => msg.delete().catch(() => null), 2000);
            collector.stop();
            break;
        }
      });

      collector.on("end", () => {
        if (!handled) {
          msg.edit({ components: [disabledButton] }).catch(() => null);
        }
      });
    } catch (err) {
      this.client.logger.err(`[VALORANT-NIGHTMARKET] - ${err.message}`);

      return interaction.reply({
        embeds: [
          embed
            .setAuthor({
              name: "Nightmarket Status: ERROR",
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

NightmarketCommand.buildNightmarketEmbed = buildNightmarketEmbed;
NightmarketCommand.buildNightmarketComponents = buildNightmarketComponents;

module.exports = NightmarketCommand;
