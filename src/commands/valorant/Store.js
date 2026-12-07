const Command = require("../../structures/Command");
const {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");

const { getDailyStore, buildReloginComponents } = require("../../structures/valorant/util/Shop");
const { generateDailyStoreImage } = require("../../structures/valorant/util/StoreDesign");
const { getUser, getUserAccounts } = require("../../structures/valorant/Valorant");

const buildStoreComponents = (dailyStore, accountsCount, userId) => {
  const storeSkins = [
    dailyStore["skin_1"],
    dailyStore["skin_2"],
    dailyStore["skin_3"],
    dailyStore["skin_4"],
  ].filter((skin) => Boolean(skin && skin.video));

  const rows = [];

  if (storeSkins.length > 0) {
    const menu = new StringSelectMenuBuilder()
      .setCustomId("store-video-select")
      .setPlaceholder("Select a weapon skin to watch video preview!")
      .addOptions(
        storeSkins.map((skin) => ({
          label: skin.name,
          value: skin.uuid,
          description: `Watch ${skin.name} video preview (${skin.videos?.length || 1} level${
            (skin.videos?.length || 1) > 1 ? "s" : ""
          })`,
          emoji: "<:valorant_logo:965476928930852864>",
        })),
      );

    rows.push(new ActionRowBuilder().addComponents(menu));
  }

  if (accountsCount > 1) {
    const switchBtn = new ButtonBuilder()
      .setCustomId(`store-switch-btn:${userId}`)
      .setLabel("Switch Account")
      .setStyle(ButtonStyle.Success);

    rows.push(new ActionRowBuilder().addComponents(switchBtn));
  }

  return rows;
};

const buildStoreEmbed = (username, avatarUrl, convertedStoreDuration) =>
  new EmbedBuilder()
    .setAuthor({
      name: `Store information for: ${username}`,
      iconURL: avatarUrl,
    })
    .setColor("Red")
    .setDescription(`This store expires <t:${convertedStoreDuration}:R>`)
    .setImage("attachment://store.png");

class StoreCommand extends Command {
  constructor(...args) {
    super(...args, {
      description: "Fetch your current Valorant daily store!",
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
    const { getUserSettings, formatRiotTag } = require("../../structures/database/Database");
    const settings = getUserSettings(interaction.user.id);
    await interaction.deferReply(settings.privateMode ? { flags: MessageFlags.Ephemeral } : {});

    const embed = new EmbedBuilder().setColor("Red");

    try {
      const dailyStore = await getDailyStore(interaction.user.id);
      const image = await generateDailyStoreImage(dailyStore);
      const user = getUser(interaction.user.id);
      const accounts = getUserAccounts(interaction.user.id);

      const storeEmbed = buildStoreEmbed(
        formatRiotTag(interaction.user.id, user.username),
        interaction.user.displayAvatarURL(),
        dailyStore.convertedStoreDuration,
      );

      const components = buildStoreComponents(
        dailyStore,
        accounts.length,
        interaction.user.id,
      );

      await interaction.followUp({
        embeds: [storeEmbed],
        files: [image],
        components,
      });
    } catch (err) {
      this.client.logger.err(`[VALORANT-STORE] - ${err.message}`);
      await interaction.followUp({
        embeds: [
          embed
            .setAuthor({
              name: "Store Status: ERROR",
              iconURL: interaction.user.displayAvatarURL(),
            })
            .setDescription(err.message),
        ],
        components: buildReloginComponents(err.message),
      });
    }
  }
}

StoreCommand.buildStoreEmbed = buildStoreEmbed;
StoreCommand.buildStoreComponents = buildStoreComponents;

module.exports = StoreCommand;
