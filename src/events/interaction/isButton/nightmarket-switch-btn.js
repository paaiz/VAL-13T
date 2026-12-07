const Interaction = require("../../../structures/Interaction");
const { MessageFlags } = require("discord.js");
const { getUser } = require("../../../structures/valorant/Valorant");
const { getNightmarket } = require("../../../structures/valorant/util/Shop");
const { genetareNightMarketImage } = require("../../../structures/valorant/util/NightmarketDesign");
const { promptAccountSwitch } = require("../../../structures/valorant/util/AccountSwitcher");
const { getUserSettings, formatRiotTag } = require("../../../structures/database/Database");
const NightmarketCommand = require("../../../commands/valorant/Nightmarket");

module.exports = class extends Interaction {
  async run(interaction) {
    const ownerId = interaction.customId.split(":")[1];
    const targetMessage = interaction.message;

    await promptAccountSwitch(
      interaction,
      ownerId,
      async (_selectedPuuid, accounts, switchInter) => {
        const nextStore = await getNightmarket(interaction.user.id);
        const nextImage = await genetareNightMarketImage(nextStore);
        const nextUser = getUser(interaction.user.id);

        const nextEmbed = NightmarketCommand.buildNightmarketEmbed(
          formatRiotTag(interaction.user.id, nextUser.username),
          interaction.user.displayAvatarURL(),
          nextStore.convertedNightmarketDuration,
          interaction.user.tag,
        );

        const nextComponents = NightmarketCommand.buildNightmarketComponents(
          accounts.length,
          interaction.user.id,
        );

        const edited = await targetMessage
          ?.edit({
            embeds: [nextEmbed],
            files: [nextImage],
            attachments: [],
            components: nextComponents,
          })
          .catch(() => null);

        if (!edited) {
          const settings = getUserSettings(interaction.user.id);
          await switchInter.followUp({
            embeds: [nextEmbed],
            files: [nextImage],
            components: nextComponents,
            ...(settings.privateMode ? { flags: MessageFlags.Ephemeral } : {}),
          });
        }
      },
      "Nightmarket Status: ERROR",
    );
  }
};
