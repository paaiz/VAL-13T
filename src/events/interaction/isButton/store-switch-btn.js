const Interaction = require("../../../structures/Interaction");
const { MessageFlags } = require("discord.js");
const { getUser } = require("../../../structures/valorant/Valorant");
const { getDailyStore } = require("../../../structures/valorant/util/Shop");
const { generateDailyStoreImage } = require("../../../structures/valorant/util/StoreDesign");
const { promptAccountSwitch } = require("../../../structures/valorant/util/AccountSwitcher");
const { getUserSettings, formatRiotTag } = require("../../../structures/database/Database");
const StoreCommand = require("../../../commands/valorant/Store");

module.exports = class extends Interaction {
  async run(interaction) {
    const ownerId = interaction.customId.split(":")[1];
    const storeMessage = interaction.message;

    await promptAccountSwitch(
      interaction,
      ownerId,
      async (selectedPuuid, accounts, switchInter) => {
        const nextStore = await getDailyStore(interaction.user.id, selectedPuuid);
        const nextImage = await generateDailyStoreImage(nextStore);
        const nextUser = getUser(interaction.user.id);

        const nextEmbed = StoreCommand.buildStoreEmbed(
          formatRiotTag(interaction.user.id, nextUser.username),
          interaction.user.displayAvatarURL(),
          nextStore.convertedStoreDuration,
        );

        const nextComponents = StoreCommand.buildStoreComponents(
          nextStore,
          accounts.length,
          interaction.user.id,
        );

        const edited = await storeMessage
          ?.edit({
            embeds: [nextEmbed],
            files: [nextImage],
            attachments: [],
            components: nextComponents,
          })
          .catch(() => null);

        // In User Install / external DM contexts, the bot cannot edit the channel message directly (Missing Access).
        // Fall back to sending the switched account's store via the interaction webhook.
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
      "Store Status: ERROR",
    );
  }
};
