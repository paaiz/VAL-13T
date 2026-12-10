const {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  MessageFlags,
} = require("discord.js");
const Interaction = require("../../../structures/Interaction");
const { getBotActivityById } = require("../../../structures/database/Database");

module.exports = class extends Interaction {
  async run(interaction) {
    if (!this.client.utils.checkOwner(interaction.user.id)) {
      return interaction.reply({
        content: "Only the bot owner can manage bot activities.",
        flags: MessageFlags.Ephemeral,
      });
    }

    const targetId = interaction.values?.[0];
    const existing = getBotActivityById(targetId);

    if (!existing) {
      return interaction.reply({
        content: `Activity **#${targetId}** was not found. Click Refresh to update the list.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    const modal = new ModalBuilder()
      .setCustomId(`activity-edit-modal:${existing.id}`)
      .setTitle(`Edit Activity #${existing.id}`)
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId("activity_type")
            .setLabel("Activity Type")
            .setPlaceholder("Playing, Listening, Watching, Competing, Custom")
            .setValue(existing.type)
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(20),
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId("activity_text")
            .setLabel("Activity Text")
            .setPlaceholder("Night.Market is LIVE! ({servers}, {users})")
            .setValue(existing.text)
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(120),
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId("activity_duration")
            .setLabel("Display Duration (seconds, min 15)")
            .setPlaceholder("60")
            .setValue(String(existing.durationSec))
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(5),
        ),
      );

    return interaction.showModal(modal);
  }
};
