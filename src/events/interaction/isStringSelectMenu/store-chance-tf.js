const { MessageFlags } = require("discord.js");
const Interaction = require("../../../structures/Interaction");
const StoreChanceCommand = require("../../../commands/valorant/StoreChance");

module.exports = class extends Interaction {
  async run(interaction) {
    const rawValue = interaction.values?.[0] || "lb:desc:all";
    const [kind, arg, timeframe = "all"] = rawValue.split(":");

    await interaction.deferUpdate();

    if (kind === "skin") {
      const skin = await StoreChanceCommand.findSkinByUuid(arg);
      if (!skin) {
        return interaction.followUp({
          content: "Could not load skin information. Please run `/store-chance` again.",
          flags: MessageFlags.Ephemeral,
        });
      }
      return interaction.editReply(StoreChanceCommand.buildSkinChancePayload(skin, timeframe));
    }

    const mode = arg === "asc" ? "asc" : "desc";
    return interaction.editReply(
      await StoreChanceCommand.buildLeaderboardPayload({ timeframe, mode, page: 1 }),
    );
  }
};
