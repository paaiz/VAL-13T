const Interaction = require("../../../structures/Interaction");
const {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  MessageFlags,
} = require("discord.js");
const { getCachedSkins, loadWeaponSkins } = require("../../../structures/valorant/util/Cache");

module.exports = class extends Interaction {
  async run(interaction) {
    const skinUuid = interaction.values[0];
    let skinsData = getCachedSkins();
    let selectedSkin = skinsData[skinUuid];

    if (!selectedSkin) {
      const refreshed = await loadWeaponSkins();
      if (refreshed) {
        skinsData = refreshed;
        selectedSkin = skinsData[skinUuid];
      }
    }

    if (!selectedSkin || !selectedSkin.video) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor("Red")
            .setAuthor({
              name: `Video Preview: ${selectedSkin ? selectedSkin.name : "Unknown"}`,
              iconURL: interaction.user.displayAvatarURL(),
            })
            .setDescription("Sorry, this weapon skin does not have an upgrade video preview!")
            .setThumbnail(selectedSkin?.icon || null),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }

    const levels =
      selectedSkin.videos && selectedSkin.videos.length > 0
        ? selectedSkin.videos
        : [{ name: selectedSkin.name, video: selectedSkin.video }];

    const defaultIdx = levels.length - 1;
    const defaultLevel = levels[defaultIdx];

    if (levels.length === 1) {
      return interaction.reply({
        content: `[🎥 **Video Preview - ${defaultLevel.name}**](${defaultLevel.video})`,
        flags: MessageFlags.Ephemeral,
      });
    }

    const levelRow = new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId("store-video-level")
        .setPlaceholder(`Viewing: ${defaultLevel.name}`)
        .addOptions(
          levels.map((lvl, idx) => ({
            label: lvl.name.slice(0, 100),
            value: `${skinUuid}:${idx}`,
            description: `Watch Level ${idx + 1} video preview`,
            default: idx === defaultIdx,
            emoji: "<:valorant_logo:965476928930852864>",
          })),
        ),
    );

    return interaction.reply({
      content: `[🎥 **Video Preview - ${defaultLevel.name}**](${defaultLevel.video})`,
      components: [levelRow],
      flags: MessageFlags.Ephemeral,
    });
  }
};
