const { MessageFlags } = require("discord.js");
const Interaction = require("../../../structures/Interaction");
const SettingsCommand = require("../../../commands/information/Settings");
const { updateUserSettings } = require("../../../structures/database/Database");
const CURRENCIES = require("../../../assets/json/currencies.json");

module.exports = class extends Interaction {
  async run(interaction) {
    const [, ownerId] = interaction.customId.split(":");

    if (ownerId && interaction.user.id !== ownerId) {
      return interaction.reply({
        content: "You can only change your own `/settings`!",
        flags: MessageFlags.Ephemeral,
      });
    }

    const chosen = (interaction.values?.[0] || "USD").toUpperCase();
    if (CURRENCIES[chosen]) {
      updateUserSettings(interaction.user.id, { defaultCurrency: chosen });
    }

    const payload = SettingsCommand.buildSettingsPayload(interaction.user);
    return interaction.update({
      components: payload.components,
    });
  }
};
