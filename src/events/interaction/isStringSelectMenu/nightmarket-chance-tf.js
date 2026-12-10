const { MessageFlags } = require("discord.js");
const Interaction = require("../../../structures/Interaction");
const NightmarketChanceCommand = require("../../../commands/valorant/NightmarketChance");

module.exports = class extends Interaction {
  async run(interaction) {
    const rawValue = interaction.values?.[0] || "lb:desc:current";
    const [kind, arg, timeframe = "current"] = rawValue.split(":");

    await interaction.deferUpdate();

    if (kind === "skin") {
      const skin = await NightmarketChanceCommand.findSkinByUuid(arg);
      if (!skin) {
        return interaction.followUp({
          content: "Could not load skin information. Please run `/nightmarket-chance` again.",
          flags: MessageFlags.Ephemeral,
        });
      }
      return interaction.editReply(
        NightmarketChanceCommand.buildSkinChancePayload(skin, timeframe),
      );
    }

    const mode = arg === "asc" ? "asc" : "desc";
    return interaction.editReply(
      await NightmarketChanceCommand.buildLeaderboardPayload({ timeframe, mode, page: 1 }),
    );
  }
};
