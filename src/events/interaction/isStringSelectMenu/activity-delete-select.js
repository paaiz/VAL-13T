const { MessageFlags } = require("discord.js");
const Interaction = require("../../../structures/Interaction");
const ActivityPrefixCommand = require("../../../prefixCommands/Activity");
const { removeBotActivity } = require("../../../structures/database/Database");
const PresenceManager = require("../../../structures/PresenceManager");

module.exports = class extends Interaction {
  async run(interaction) {
    if (!this.client.utils.checkOwner(interaction.user.id)) {
      return interaction.reply({
        content: "Only the bot owner can manage bot activities.",
        flags: MessageFlags.Ephemeral,
      });
    }

    const targetId = interaction.values?.[0];
    await interaction.deferUpdate();

    const deleted = removeBotActivity(targetId);
    if (deleted) {
      PresenceManager.reload(this.client);
    }

    return interaction.editReply(
      ActivityPrefixCommand.buildActivityPanel(
        this.client,
        deleted ? `Deleted activity #${targetId}.` : `Activity #${targetId} was already removed.`,
      ),
    );
  }
};
