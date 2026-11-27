const Interaction = require("../../../structures/Interaction");
const { MessageFlags } = require("discord.js");
const { getSkinIndex, loadWeaponSkins } = require("../../../structures/valorant/util/Cache");

module.exports = class extends Interaction {
  async run(interaction) {
    const [skinUuid, rawIdx] = (interaction.values[0] || "").split(":");
    const videoIdx = Number(rawIdx) || 0;

    let index = getSkinIndex();
    let skin = index.find((s) => s.uuid === skinUuid);
    if (!skin) {
      await loadWeaponSkins();
      index = getSkinIndex();
      skin = index.find((s) => s.uuid === skinUuid);
    }
    if (!skin) return;

    const videos = skin.videos || [];
    const video = videos[videoIdx] || videos[0];
    if (!video) return;

    return interaction.reply({
      content: `[🎥 **Video Preview — ${video.name}**](${video.video})`,
      flags: MessageFlags.Ephemeral,
    });
  }
};
