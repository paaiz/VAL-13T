const Interaction = require("../../../structures/Interaction");
const {
  getSystemSetting,
  setSystemSetting,
} = require("../../../structures/database/Database");
const {
  buildLeavePromptContainer,
  buildLeaveLogEmbed,
  updateFeedbackChannelLog,
  MessageFlags,
} = require("../../../structures/valorant/util/FeedbackLogger");

module.exports = class extends Interaction {
  async run(interaction) {
    const guildId = interaction.customId.split(":")[1] || "unknown";

    let meta = {
      guildId,
      guildName: "your server",
      targetUserId: interaction.user.id,
      targetUserTag: interaction.user.tag,
      stayDurationText: "Quick leave",
      logRef: null,
    };

    const raw = getSystemSetting(`leave_feedback:${guildId}`);
    if (raw) {
      try {
        meta = { ...meta, ...JSON.parse(raw) };
      } catch (_) {}
    }

    await interaction.update({
      components: [buildLeavePromptContainer(meta.guildName, guildId, "skipped")],
      flags: MessageFlags.IsComponentsV2,
    });

    this.client.logger.cmd(
      `${interaction.user.tag} [${interaction.user.id}] Declined quick-leave feedback for ${meta.guildName} [${guildId}]`,
    );

    const updatedEmbed = buildLeaveLogEmbed(meta, "declined");
    await updateFeedbackChannelLog(this.client, meta.logRef, updatedEmbed);

    setSystemSetting(
      `leave_feedback:${guildId}`,
      JSON.stringify({ ...meta, status: "declined" }),
    );
  }
};
