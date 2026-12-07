const { MessageFlags } = require("discord.js");
const Interaction = require("../../../structures/Interaction");
const SettingsCommand = require("../../../commands/information/Settings");
const {
  getUserSettings,
  updateUserSettings,
  getUserAccounts,
  setDailyStoreDm,
} = require("../../../structures/database/Database");

module.exports = class extends Interaction {
  async run(interaction) {
    const [, ownerId, action] = interaction.customId.split(":");

    if (ownerId && interaction.user.id !== ownerId) {
      return interaction.reply({
        content: "You can only change your own `/settings`!",
        flags: MessageFlags.Ephemeral,
      });
    }

    const userId = interaction.user.id;
    const current = getUserSettings(userId);

    if (action === "private") {
      updateUserSettings(userId, { privateMode: !current.privateMode });
    } else if (action === "hide_id") {
      updateUserSettings(userId, { hideRiotId: !current.hideRiotId });
    } else if (action === "daily_dm") {
      const accounts = getUserAccounts(userId) || [];
      const activeAcc = accounts.find((a) => a.isActive) || accounts[0];
      if (activeAcc) {
        setDailyStoreDm(userId, activeAcc.puuid, !activeAcc.dailyDm);
      }
    }

    const payload = SettingsCommand.buildSettingsPayload(interaction.user);
    return interaction.update({
      components: payload.components,
    });
  }
};
