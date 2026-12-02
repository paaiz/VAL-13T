const Interaction = require("../../../structures/Interaction");
const { MessageFlags } = require("discord.js");
const AnalyticsCommand = require("../../../prefixCommands/Analytics");

module.exports = class extends Interaction {
  async run(interaction) {
    const [, ownerId, mode = "single", timeframe = "all"] = interaction.customId.split(":");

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

    if (mode === "live") {
      await AnalyticsCommand.refreshLiveDashboard(this.client, timeframe);
      return;
    }

    const payload = await AnalyticsCommand.buildSingleCardPayload(
      this.client,
      timeframe,
      ownerId || interaction.user.id,
    );

    return interaction.editReply(payload);
  }
};
