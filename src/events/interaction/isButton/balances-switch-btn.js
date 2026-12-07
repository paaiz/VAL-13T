const Interaction = require("../../../structures/Interaction");
const { MessageFlags } = require("discord.js");
const { getBalances } = require("../../../structures/valorant/util/Shop");
const { promptAccountSwitch } = require("../../../structures/valorant/util/AccountSwitcher");
const BalancesCommand = require("../../../commands/valorant/Balances");

module.exports = class extends Interaction {
  async run(interaction) {
    const ownerId = interaction.customId.split(":")[1];
    const targetMessage = interaction.message;

    await promptAccountSwitch(
      interaction,
      ownerId,
      async (_selectedPuuid, accounts, switchInter) => {
        const nextBalance = await getBalances(interaction.user.id);
        const nextEmbed = BalancesCommand.buildBalancesEmbed(
          nextBalance,
          interaction.user.displayAvatarURL(),
          interaction.user.id,
        );
        const nextComponents = BalancesCommand.buildBalancesComponents(
          accounts.length,
          interaction.user.id,
        );

        const edited = await targetMessage
          ?.edit({
            embeds: [nextEmbed],
            components: nextComponents,
          })
          .catch(() => null);

        // If the original /balances message was ephemeral (cannot be edited directly via channel message),
        // send the switched account's balance as an ephemeral follow-up
        if (!edited) {
          await switchInter.followUp({
            embeds: [nextEmbed],
            flags: MessageFlags.Ephemeral,
          });
        }
      },
      "Balances status: ERROR",
    );
  }
};
