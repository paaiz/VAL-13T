const Interaction = require("../../../structures/Interaction");
const { ActionRowBuilder, StringSelectMenuBuilder } = require("discord.js");
const { getCachedSkins } = require("../../../structures/valorant/util/Cache");

module.exports = class extends Interaction {
  async run(interaction) {
    const [skinUuid, rawIdx] = (interaction.values[0] || "").split(":");
    const lvlIdx = Number(rawIdx) || 0;

    const skinsData = getCachedSkins();
    const selectedSkin = skinsData[skinUuid];
    if (!selectedSkin) return;

    const levels =
      selectedSkin.videos && selectedSkin.videos.length > 0
        ? selectedSkin.videos
        : [{ name: selectedSkin.name, video: selectedSkin.video }];

    const chosen = levels[lvlIdx] || levels[levels.length - 1];
    if (!chosen) return;

    const levelRow = new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId("store-video-level")
        .setPlaceholder(`Viewing: ${chosen.name}`)
        .addOptions(
          levels.map((lvl, idx) => ({
            label: lvl.name.slice(0, 100),
            value: `${skinUuid}:${idx}`,
            description: `Watch Level ${idx + 1} video preview`,
            default: idx === lvlIdx,
            emoji: "<:valorant_logo:965476928930852864>",
          })),
        ),
    );

    await interaction.update({
      content: `[🎥 **Video Preview - ${chosen.name}**](${chosen.video})`,
      components: [levelRow],
    });
  }
};
