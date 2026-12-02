const Interaction = require("../../../structures/Interaction");
const { MessageFlags } = require("discord.js");
const AnalyticsCommand = require("../../../prefixCommands/Analytics");

module.exports = class extends Interaction {
  async run(interaction) {
    const [, ownerId, section = "overview", timeframe = "all"] = interaction.customId.split(":");

    if (
      !this.client.utils.checkOwner(interaction.user.id) &&
      ownerId &&
      interaction.user.id !== ownerId
    ) {
      return interaction.reply({
        content: "Sorry, only the bot owner can refresh this analytics dashboard!",
        flags: MessageFlags.Ephemeral,
      });
    }

    await interaction.deferUpdate();

    const live = AnalyticsCommand.getLiveDashboardConfig();
    const isLive = Boolean(live && live.messageId === interaction.message?.id);

    const container = await AnalyticsCommand.buildAnalyticsContainer(
      this.client,
      section,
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
