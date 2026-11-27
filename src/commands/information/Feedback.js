const Command = require("../../structures/Command");
const { ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      description: "Send suggestions, feedback, or bug reports directly to the developer!",
      category: "Information",
      categoryEmoji: "<:information:965480660833812493>",
      guildOnly: false,
      devMode: false,
      userPerms: [],
      botPerms: [],
      options: [],
    });
  }

  async run(interaction) {
    const modal = new ModalBuilder()
      .setCustomId("feedback_modal")
      .setTitle("VAL-13T - Feedback & Suggestions");

    const subjectInput = new TextInputBuilder()
      .setCustomId("feedback_subject")
      .setLabel("Topic / Subject")
      .setStyle(TextInputStyle.Short)
      .setPlaceholder("Feature Suggestion / Bug Report / General Feedback")
      .setMaxLength(100)
      .setRequired(true);

    const contentInput = new TextInputBuilder()
      .setCustomId("feedback_content")
      .setLabel("Your Feedback or Suggestion")
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder("Tell us what you'd like to see improved or added to VAL-13T...")
      .setMinLength(10)
      .setMaxLength(3500)
      .setRequired(true);

    modal.addComponents(
      new ActionRowBuilder().addComponents(subjectInput),
      new ActionRowBuilder().addComponents(contentInput),
    );

    await interaction.showModal(modal);
  }
};
