const Interaction = require("../../../structures/Interaction");
const { getUser } = require("../../../structures/valorant/Valorant");
const { getDailyStore } = require("../../../structures/valorant/util/Shop");
const { generateDailyStoreImage } = require("../../../structures/valorant/util/StoreDesign");
const { promptAccountSwitch } = require("../../../structures/valorant/util/AccountSwitcher");
const StoreCommand = require("../../../commands/valorant/Store");

module.exports = class extends Interaction {
  async run(interaction) {
    const ownerId = interaction.customId.split(":")[1];
    const storeMessage = interaction.message;

    await promptAccountSwitch(
      interaction,
      ownerId,
      async (selectedPuuid, accounts) => {
        const nextStore = await getDailyStore(interaction.user.id, selectedPuuid);
        const nextImage = await generateDailyStoreImage(nextStore);
        const nextUser = getUser(interaction.user.id);

        const nextEmbed = StoreCommand.buildStoreEmbed(
          nextUser.username,
          interaction.user.displayAvatarURL(),
          nextStore.convertedStoreDuration,
        );

        const nextComponents = StoreCommand.buildStoreComponents(
          nextStore,
          accounts.length,
          interaction.user.id,
        );

        await storeMessage.edit({
          embeds: [nextEmbed],
          files: [nextImage],
          attachments: [],
          components: nextComponents,
        });
      },
      "Store Status: ERROR",
    );
  }
};
