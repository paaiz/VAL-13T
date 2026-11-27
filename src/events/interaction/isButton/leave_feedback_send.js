const Interaction = require("../../../structures/Interaction");
const { ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");

module.exports = class extends Interaction {
  async run(interaction) {
    const guildId = interaction.customId.split(":")[1] || "unknown";

    const modal = new ModalBuilder()
      .setCustomId(`leave_feedback_modal:${guildId}`)
      .setTitle("VAL-13T - Quick Feedback");

    const reasonInput = new TextInputBuilder()
      .setCustomId("leave_reason")
      .setLabel("Main Reason for Removing VAL-13T")
      .setStyle(TextInputStyle.Short)
      .setPlaceholder("e.g. Login was confusing / Missing feature / Just testing")
      .setMaxLength(100)
      .setRequired(true);

    const detailsInput = new TextInputBuilder()
      .setCustomId("leave_details")
      .setLabel("How can we improve VAL-13T? (Optional)")
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder("Tell us what went wrong or what feature you wished VAL-13T had...")
      .setMaxLength(3500)
      .setRequired(false);

    modal.addComponents(
      new ActionRowBuilder().addComponents(reasonInput),
      new ActionRowBuilder().addComponents(detailsInput),
    );

    await interaction.showModal(modal);
  }
};
