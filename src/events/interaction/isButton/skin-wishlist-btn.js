const Interaction = require("../../../structures/Interaction");
const {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MessageFlags,
} = require("discord.js");
const {
  MAX_WISHLIST_PER_ACCOUNT,
  getUser,
  getWishlist,
  addWishlistItem,
} = require("../../../structures/database/Database");
const { getSkinIndex, loadWeaponSkins } = require("../../../structures/valorant/util/Cache");

module.exports = class extends Interaction {
  async run(interaction) {
    const skinUuid = interaction.customId.split(":")[1];
    const user = getUser(interaction.user.id);

    if (!user) {
      const notLoggedInContainer = new ContainerBuilder()
        .setAccentColor(0xff4655)
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              "### Wishlist Status: NOT LOGGED IN",
              "You are not logged in! Please run `/login` first.",
            ].join("\n"),
          ),
        );

      return interaction.reply({
        components: [notLoggedInContainer],
        flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2],
      });
    }

    let index = getSkinIndex();
    let skin = index.find((s) => s.uuid === skinUuid);
    if (!skin) {
      await loadWeaponSkins();
      index = getSkinIndex();
      skin = index.find((s) => s.uuid === skinUuid);
    }

    if (!skin) {
      const notFoundContainer = new ContainerBuilder()
        .setAccentColor(0xff4655)
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            ["### Wishlist: SKIN NOT FOUND", "Couldn't find that weapon skin!"].join("\n"),
          ),
        );

      return interaction.reply({
        components: [notFoundContainer],
        flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2],
      });
    }

    if (skin.source && skin.source !== "store") {
      const notStoreContainer = new ContainerBuilder()
        .setAccentColor(0xff4655)
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              "### Wishlist: NOT A STORE SKIN",
              `**${skin.name}** is an exclusive **${skin.source.toUpperCase()}** item and cannot appear in the daily store rotation!`,
            ].join("\n"),
          ),
        );

      return interaction.reply({
        components: [notStoreContainer],
        flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2],
      });
    }

    const currentList = getWishlist(interaction.user.id, user.puuid);
    const alreadyExists = currentList.some((w) => w.uuid === skin.uuid);

    if (!alreadyExists && currentList.length >= MAX_WISHLIST_PER_ACCOUNT) {
      const limitContainer = new ContainerBuilder()
        .setAccentColor(0xff4655)
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              "### Wishlist: LIMIT REACHED",
              `You have reached the maximum of **${MAX_WISHLIST_PER_ACCOUNT} wishlisted skins** for **${require("../../../structures/database/Database").formatRiotTag(interaction.user.id, user.username)}**! Remove a skin first with \`/wishlist\`.`,
            ].join("\n"),
          ),
        );

      return interaction.reply({
        components: [limitContainer],
        flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2],
      });
    }

    addWishlistItem(interaction.user.id, user.puuid, skin.uuid, skin.name);

    const addedContainer = new ContainerBuilder().setAccentColor(0xff4655);
    const addedText = new TextDisplayBuilder().setContent(
      [
        `### ${alreadyExists ? "Wishlist: ALREADY ADDED" : "Wishlist: SKIN ADDED"}`,
        `**${skin.name}** is now on the wishlist for **${require("../../../structures/database/Database").formatRiotTag(interaction.user.id, user.username)}** (\`${user.region.toUpperCase()}\`)!`,
        "",
        "I will automatically check your store every day at **07:00 AM** and send you a DM as soon as it appears.",
      ].join("\n"),
    );

    if (skin.icon) {
      addedContainer.addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(addedText)
          .setThumbnailAccessory(
            new ThumbnailBuilder().setURL(skin.icon).setDescription(skin.name),
          ),
      );
    } else {
      addedContainer.addTextDisplayComponents(addedText);
    }

    addedContainer
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent("-# VAL-13T • Store resets daily at 07:00 AM"),
      );

    return interaction.reply({
      components: [addedContainer],
      flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2],
    });
  }
};
