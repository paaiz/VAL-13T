const {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  MessageFlags,
} = require("discord.js");
const Interaction = require("../../../structures/Interaction");
const NightmarketChanceCommand = require("../../../commands/valorant/NightmarketChance");

module.exports = class extends Interaction {
  async run(interaction) {
    const [, kind = "mode", timeframe = "current", arg = "desc", pageRaw = "1"] =
      interaction.customId.split(":");

    if (kind === "search") {
      const modal = new ModalBuilder()
        .setCustomId(`nightmarket-chance-search:${timeframe}`)
        .setTitle("Search Skin Night.Market Chance")
        .addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("skin_query")
              .setLabel("Weapon Skin Name")
              .setPlaceholder("e.g. Prime Vandal, Oni Phantom, Reaver Sheriff")
              .setStyle(TextInputStyle.Short)
              .setRequired(true)
              .setMaxLength(80),
          ),
        );

      return interaction.showModal(modal);
    }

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
    const page = Math.max(1, Number.parseInt(pageRaw, 10) || 1);

    return interaction.editReply(
      await NightmarketChanceCommand.buildLeaderboardPayload({ timeframe, mode, page }),
    );
  }
};
