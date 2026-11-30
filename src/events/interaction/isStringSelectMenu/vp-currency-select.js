const Interaction = require("../../../structures/Interaction");
const { MessageFlags } = require("discord.js");
const VpCalculatorCommand = require("../../../commands/valorant/Vp-calculator");

module.exports = class extends Interaction {
  async run(interaction) {
    const [rawAmount, currencyCode, ownerId] = (interaction.values[0] || "").split(":");
    const amount = Number(rawAmount) || 1000;

    if (ownerId && interaction.user.id !== ownerId) {
      return interaction.reply({
        content:
          "Only the person who ran this command can switch the currency on this card. Run `/vp-calculator` yourself!",
        flags: MessageFlags.Ephemeral,
      });
    }

    const container = VpCalculatorCommand.buildVpCalculatorContainer(
      amount,
      currencyCode || "USD",
      ownerId || interaction.user.id,
    );

    await interaction.update({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
    });
  }
};
