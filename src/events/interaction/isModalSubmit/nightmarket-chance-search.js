const { MessageFlags } = require("discord.js");
const Interaction = require("../../../structures/Interaction");
const NightmarketChanceCommand = require("../../../commands/valorant/NightmarketChance");
const { searchSkins, loadWeaponSkins } = require("../../../structures/valorant/util/Cache");

module.exports = class extends Interaction {
  async run(interaction) {
    const [, timeframe = "current"] = interaction.customId.split(":");
    const query = interaction.fields.getTextInputValue("skin_query").trim();

    let results = searchSkins(query, 1);
    if (!results.length) {
      await loadWeaponSkins();
      results = searchSkins(query, 1);
    }

    const skin = results[0];
    if (!skin) {
      return interaction.reply({
        content: `Could not find a weapon skin matching **${query}**.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    await interaction.deferUpdate();
    return interaction.editReply(
      NightmarketChanceCommand.buildSkinChancePayload(skin, timeframe),
    );
  }
};
