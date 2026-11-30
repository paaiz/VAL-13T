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
  getUserAccounts,
  setActiveAccount,
} = require("../Valorant");
const { buildReloginComponents } = require("./Shop");

const buildAccountsSwitchContainer = (username, accList, disabled = false) => {
  const container = new ContainerBuilder()
    .setAccentColor(0xff4655)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `### Linked Accounts for: ${username}`,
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
              .setCustomId(`acc-switch-active:${acc.puuid}`)
              .setLabel("Active")
              .setStyle(ButtonStyle.Success)
              .setDisabled(true)
          : new ButtonBuilder()
              .setCustomId(`acc-switch-select:${acc.puuid}`)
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

/**
 * Opens an ephemeral `/accounts`-style Components V2 switcher and runs `onSwitched`
 * whenever the user switches to a different linked Riot account.
 */
const promptAccountSwitch = async (interaction, ownerId, onSwitched, errorTitle = "Status: ERROR") => {
  if (ownerId && interaction.user.id !== ownerId) {
    return interaction.reply({
      content: "Sorry, only the command owner can switch accounts on this message!",
      flags: MessageFlags.Ephemeral,
    });
  }

  const accounts = getUserAccounts(interaction.user.id);
  if (accounts.length <= 1) {
    return interaction.reply({
      content: "You only have 1 Valorant account linked! Run `/login` to add another account.",
      flags: MessageFlags.Ephemeral,
    });
  }

  const replyMsg = await interaction.reply({
    components: [buildAccountsSwitchContainer(interaction.user.username, accounts, false)],
    flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2],
    fetchReply: true,
  });

  const collector = replyMsg.createMessageComponentCollector({
    componentType: ComponentType.Button,
    time: 60000,
  });

  collector.on("collect", async (inter) => {
    if (!inter.customId.startsWith("acc-switch-select:")) return;

    const selectedPuuid = inter.customId.split(":")[1];
    setActiveAccount(interaction.user.id, selectedPuuid);

    accounts.forEach((acc) => {
      acc.isActive = acc.puuid === selectedPuuid;
    });
    collector.resetTimer({ time: 60000, idle: 60000 });

    await inter.update({
      components: [buildAccountsSwitchContainer(interaction.user.username, accounts, false)],
      flags: MessageFlags.IsComponentsV2,
    });

    try {
      await onSwitched(selectedPuuid, accounts, inter);
    } catch (err) {
      await inter.followUp({
        embeds: [
          new EmbedBuilder()
            .setColor("Red")
            .setAuthor({
              name: errorTitle,
              iconURL: interaction.user.displayAvatarURL(),
            })
            .setDescription(err.message),
        ],
        components: buildReloginComponents(err.message),
        flags: MessageFlags.Ephemeral,
      });
    }
  });

  collector.on("end", () => {
    interaction
      .editReply({
        components: [buildAccountsSwitchContainer(interaction.user.username, accounts, true)],
        flags: MessageFlags.IsComponentsV2,
      })
      .catch(() => null);
  });
};

module.exports = {
  buildAccountsSwitchContainer,
  promptAccountSwitch,
};
