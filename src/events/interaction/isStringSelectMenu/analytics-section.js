const Interaction = require("../../../structures/Interaction");
const { MessageFlags } = require("discord.js");
const AnalyticsCommand = require("../../../prefixCommands/Analytics");

module.exports = class extends Interaction {
  async run(interaction) {
    const [, ownerId, timeframe = "all"] = interaction.customId.split(":");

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

    const selectedSection = interaction.values[0] || "overview";
    await interaction.deferUpdate();

    const live = AnalyticsCommand.getLiveDashboardConfig();
    const isLive = Boolean(live && live.messageId === interaction.message?.id);
    if (isLive) {
      AnalyticsCommand.syncLiveDashboardState(interaction.message.id, selectedSection, timeframe);
    }

    const container = await AnalyticsCommand.buildAnalyticsContainer(
      this.client,
      selectedSection,
      timeframe,
      ownerId || interaction.user.id,
      isLive,
    );

    return interaction.editReply({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
    });
  }
};
