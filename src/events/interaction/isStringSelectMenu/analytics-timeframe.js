const Interaction = require("../../../structures/Interaction");
const { MessageFlags } = require("discord.js");
const AnalyticsCommand = require("../../../prefixCommands/Analytics");

module.exports = class extends Interaction {
  async run(interaction) {
    const [, ownerId, section = "overview"] = interaction.customId.split(":");

    if (
      !this.client.utils.checkOwner(interaction.user.id) &&
      ownerId &&
      interaction.user.id !== ownerId
    ) {
      return interaction.reply({
        content: "Sorry, only the bot owner can use this analytics menu!",
        flags: MessageFlags.Ephemeral,
      });
    }

    const selectedTimeframe = interaction.values[0] || "all";
    await interaction.deferUpdate();

    const container = await AnalyticsCommand.buildAnalyticsContainer(
      this.client,
      section,
      selectedTimeframe,
      ownerId || interaction.user.id,
    );

    return interaction.editReply({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
    });
  }
};
