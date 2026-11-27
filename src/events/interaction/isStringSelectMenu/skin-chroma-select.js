const Interaction = require("../../../structures/Interaction");
const { MessageFlags } = require("discord.js");
const { getSkinIndex, loadWeaponSkins } = require("../../../structures/valorant/util/Cache");
const { getOfferPrices } = require("../../../structures/valorant/util/Shop");
const SkinCommand = require("../../../commands/valorant/Skin");

module.exports = class extends Interaction {
  async run(interaction) {
    const [skinUuid, rawIdx, ownerId] = (interaction.values[0] || "").split(":");
    const chromaIdx = Number(rawIdx) || 0;

    if (ownerId && interaction.user.id !== ownerId) {
      return interaction.reply({
        content:
          "Only the person who ran this command can switch chromas. Run `/skin` yourself!",
        flags: MessageFlags.Ephemeral,
      });
    }

    let index = getSkinIndex();
    let skin = index.find((s) => s.uuid === skinUuid);
    if (!skin) {
      await loadWeaponSkins();
      index = getSkinIndex();
      skin = index.find((s) => s.uuid === skinUuid);
    }
    if (!skin) return;

    const prices = await getOfferPrices();
    const observedPrice = prices?.offers?.[skin.uuid];

    await interaction.update({
      embeds: [
        SkinCommand.buildSkinEmbed(
          skin,
          chromaIdx,
          interaction.user.displayAvatarURL(),
          this.client.user.displayAvatarURL(),
          observedPrice,
        ),
      ],
      components: SkinCommand.buildSkinComponents(skin, chromaIdx, ownerId || interaction.user.id),
    });
  }
};
