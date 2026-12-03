const { MessageFlags } = require("discord.js");
const Interaction = require("../../../structures/Interaction");
const StoreChanceCommand = require("../../../commands/valorant/StoreChance");
const { searchSkins, loadWeaponSkins } = require("../../../structures/valorant/util/Cache");

module.exports = class extends Interaction {
  async run(interaction) {
    const [, timeframe = "all"] = interaction.customId.split(":");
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
    return interaction.editReply(StoreChanceCommand.buildSkinChancePayload(skin, timeframe));
  }
};
