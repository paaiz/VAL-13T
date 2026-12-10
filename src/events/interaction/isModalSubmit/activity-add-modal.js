const { MessageFlags } = require("discord.js");
const Interaction = require("../../../structures/Interaction");
const ActivityPrefixCommand = require("../../../prefixCommands/Activity");
const { addBotActivity } = require("../../../structures/database/Database");
const PresenceManager = require("../../../structures/PresenceManager");

module.exports = class extends Interaction {
  async run(interaction) {
    if (!this.client.utils.checkOwner(interaction.user.id)) {
      return interaction.reply({
        content: "Only the bot owner can manage bot activities.",
        flags: MessageFlags.Ephemeral,
      });
    }

    const type = interaction.fields.getTextInputValue("activity_type").trim();
    const text = interaction.fields.getTextInputValue("activity_text").trim();
    const durationRaw = interaction.fields.getTextInputValue("activity_duration").trim();

    try {
      const created = addBotActivity({ type, text, durationSec: durationRaw });
      PresenceManager.reload(this.client);
      await interaction.deferUpdate();
      return interaction.editReply(
        ActivityPrefixCommand.buildActivityPanel(
          this.client,
          `Added #${created.id}: ${created.type} "${created.text}" (${created.durationSec}s)`,
        ),
      );
    } catch (err) {
      return interaction.reply({
        content: `Could not add activity: ${err.message}`,
        flags: MessageFlags.Ephemeral,
      });
    }
  }
};
