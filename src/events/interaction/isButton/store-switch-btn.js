const Interaction = require("../../../structures/Interaction");
const {
  EmbedBuilder,
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  MessageFlags,
} = require("discord.js");
const {
  MAX_ACCOUNTS_PER_USER,
  getUser,
  getUserAccounts,
  setActiveAccount,
} = require("../../../structures/valorant/Valorant");
const { getDailyStore } = require("../../../structures/valorant/util/Shop");
const { generateDailyStoreImage } = require("../../../structures/valorant/util/StoreDesign");
const StoreCommand = require("../../../commands/valorant/Store");

module.exports = class extends Interaction {
  async run(interaction) {
    const ownerId = interaction.customId.split(":")[1];
    if (ownerId && interaction.user.id !== ownerId) {
      return interaction.reply({
        content: "Sorry, only the command owner can switch accounts on this store!",
        flags: MessageFlags.Ephemeral,
      });
    }

    const storeMessage = interaction.message;
    const accounts = getUserAccounts(interaction.user.id);

    if (accounts.length <= 1) {
      return interaction.reply({
        content: "You only have 1 Valorant account linked! Run `/login` to add another account.",
        flags: MessageFlags.Ephemeral,
      });
    }

    const buildAccountsContainer = (accList, disabled = false) => {
      const container = new ContainerBuilder()
        .setAccentColor(0xff4655)
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `### Linked Accounts for: ${interaction.user.username}`,
              `You have **${accList.length}/${MAX_ACCOUNTS_PER_USER}** Valorant account${
                accList.length > 1 ? "s" : ""
              } linked.`,
              `Use \`/login\` to add another account or \`/logout\` to remove an account.`,
            ].join("\n"),
          ),
        )
        .addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
        );

      accList.forEach((acc, idx) => {
        const section = new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              [`**${idx + 1}. ${acc.username} (${acc.region.toUpperCase()})**`].join("\n"),
            ),
          )
          .setButtonAccessory(
            acc.isActive
              ? new ButtonBuilder()
                  .setCustomId(`store-acc-active:${acc.puuid}`)
                  .setLabel("Active")
                  .setStyle(ButtonStyle.Success)
                  .setDisabled(true)
              : new ButtonBuilder()
                  .setCustomId(`store-acc-switch:${acc.puuid}`)
                  .setLabel("Switch")
                  .setStyle(ButtonStyle.Secondary)
                  .setDisabled(disabled),
          );

        container.addSectionComponents(section);

        if (idx < accList.length - 1) {
          container.addSeparatorComponents(
            new SeparatorBuilder().setDivider(false).setSpacing(SeparatorSpacingSize.Small),
          );
        }
      });

      container
        .addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
        )
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `-# VAL-13T • Currently active: ${accList.find((acc) => acc.isActive)?.username}`,
          ),
        );

      return container;
    };

    const replyMsg = await interaction.reply({
      components: [buildAccountsContainer(accounts, false)],
      flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2],
      fetchReply: true,
    });

    const collector = replyMsg.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 60000,
    });

    collector.on("collect", async (inter) => {
      if (!inter.customId.startsWith("store-acc-switch:")) return;

      const selectedPuuid = inter.customId.split(":")[1];
      setActiveAccount(interaction.user.id, selectedPuuid);

      accounts.forEach((acc) => {
        acc.isActive = acc.puuid === selectedPuuid;
      });
      collector.resetTimer({ time: 60000, idle: 60000 });

      await inter.update({
        components: [buildAccountsContainer(accounts, false)],
        flags: MessageFlags.IsComponentsV2,
      });

      try {
        const nextStore = await getDailyStore(interaction.user.id, selectedPuuid);
        const nextImage = await generateDailyStoreImage(nextStore);
        const nextUser = getUser(interaction.user.id);

        const nextEmbed = StoreCommand.buildStoreEmbed(
          nextUser.username,
          interaction.user.displayAvatarURL(),
          nextStore.convertedStoreDuration,
        );

        const nextComponents = StoreCommand.buildStoreComponents(
          nextStore,
          accounts.length,
          interaction.user.id,
        );

        await storeMessage.edit({
          embeds: [nextEmbed],
          files: [nextImage],
          attachments: [],
          components: nextComponents,
        });
      } catch (err) {
        await inter.followUp({
          embeds: [
            new EmbedBuilder()
              .setColor("Red")
              .setAuthor({
                name: "Store Status: ERROR",
                iconURL: interaction.user.displayAvatarURL(),
              })
              .setDescription(err.message),
          ],
          flags: MessageFlags.Ephemeral,
        });
      }
    });

    collector.on("end", () => {
      interaction
        .editReply({
          components: [buildAccountsContainer(accounts, true)],
          flags: MessageFlags.IsComponentsV2,
        })
        .catch(() => null);
    });
  }
};
