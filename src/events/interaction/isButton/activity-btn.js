const {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  MessageFlags,
} = require("discord.js");
const Interaction = require("../../../structures/Interaction");
const ActivityPrefixCommand = require("../../../prefixCommands/Activity");
const { resetBotActivities } = require("../../../structures/database/Database");
const PresenceManager = require("../../../structures/PresenceManager");

module.exports = class extends Interaction {
  async run(interaction) {
    if (!this.client.utils.checkOwner(interaction.user.id)) {
      return interaction.reply({
        content: "Only the bot owner can manage bot activities.",
        flags: MessageFlags.Ephemeral,
      });
    }

    const [, action = "refresh"] = interaction.customId.split(":");

    if (action === "add") {
      const modal = new ModalBuilder()
        .setCustomId("activity-add-modal")
        .setTitle("Add Bot Activity")
        .addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("activity_type")
              .setLabel("Activity Type")
              .setPlaceholder("Playing, Listening, Watching, Competing, Custom")
              .setValue("Watching")
              .setStyle(TextInputStyle.Short)
              .setRequired(true)
              .setMaxLength(20),
          ),
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("activity_text")
              .setLabel("Activity Text")
              .setPlaceholder("Night.Market is LIVE! ({servers}, {users})")
              .setStyle(TextInputStyle.Short)
              .setRequired(true)
              .setMaxLength(120),
          ),
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("activity_duration")
              .setLabel("Display Duration (seconds, min 15)")
              .setPlaceholder("60")
              .setValue("60")
              .setStyle(TextInputStyle.Short)
              .setRequired(true)
              .setMaxLength(5),
          ),
        );

      return interaction.showModal(modal);
    }

    await interaction.deferUpdate();

    if (action === "edit") {
      return interaction.editReply(
        ActivityPrefixCommand.buildActivityPanel(this.client, null, "edit"),
      );
    }

    if (action === "reset") {
      resetBotActivities();
      PresenceManager.reload(this.client);
      return interaction.editReply(
        ActivityPrefixCommand.buildActivityPanel(this.client, "Reset activities to defaults."),
      );
    }

    return interaction.editReply(ActivityPrefixCommand.buildActivityPanel(this.client));
  }
};
