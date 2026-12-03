const {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  MessageFlags,
} = require("discord.js");
const Interaction = require("../../../structures/Interaction");
const StoreChanceCommand = require("../../../commands/valorant/StoreChance");

module.exports = class extends Interaction {
  async run(interaction) {
    const [, kind = "mode", timeframe = "all", arg = "desc", pageRaw = "1"] =
      interaction.customId.split(":");

    if (kind === "search") {
      const modal = new ModalBuilder()
        .setCustomId(`store-chance-search:${timeframe}`)
        .setTitle("Search Skin Store Chance")
        .addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("skin_query")
              .setLabel("Weapon Skin Name")
              .setPlaceholder("e.g. Kuronami Vandal, Prime Vandal, Reaver Karambit")
              .setStyle(TextInputStyle.Short)
              .setRequired(true)
              .setMaxLength(80),
          ),
        );

      return interaction.showModal(modal);
    }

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
    const page = Math.max(1, Number.parseInt(pageRaw, 10) || 1);

    return interaction.editReply(
      await StoreChanceCommand.buildLeaderboardPayload({ timeframe, mode, page }),
    );
  }
};
