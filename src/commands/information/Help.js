const Command = require("../../structures/Command");
const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require("discord.js");
const { links } = require("../../assets/json/config.json");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      description: "Display some information about this bot.",
      category: "Information",
      categoryEmoji: "<:information:965480660833812493>",
      guildOnly: false,
      devMode: false,
      userPerms: [],
      botPerms: [],
      options: [],
    });
  }

  async run(interaction) {
    try {
      const getUsers = this.client.guilds.cache.reduce((a, g) => a + g.memberCount, 0);
      const getGuildCount = this.client.guilds.cache.size;

      const getCategory = this.client.utils.removeDupedLabel(
        this.client.commands.map((cmd) => ({
          label: cmd.category,
          value: cmd.category.toLowerCase(),
          description: `Shows you ${cmd.category} category commands!`,
          emoji: cmd.categoryEmoji,
        })),
      );

      const menuComponent = new StringSelectMenuBuilder()
        .setCustomId("help-menu")
        .addOptions(getCategory)
        .setPlaceholder("Select a category!");

      const selectMenu = new ActionRowBuilder().addComponents(menuComponent);

      const mainMenuEmbed = new EmbedBuilder()
        .setTitle(`${this.client.user.username}'s Help Center!`)
        .setColor("Red")
        .setDescription(
          [
            `A short brief. **${this.client.user.username}** allows you to check your **Valorant Store**, track wishlisted skins, preview weapon upgrades, and convert regional VP prices!`,
            `I'm currently serving **${getUsers}** users, and I'm in **${getGuildCount}** servers!`,
          ].join("\n"),
        )
        .addFields(
          {
            name: "Guide",
            value: [
              // '>>> Run **/login** to check your daily store, wishlist alerts, and balances.',
              // 'Public tools like **/bundles**, **/skin**, **/vp-calculator**, and **/season** work without logging in.',
              ">>> Read the full setup guide & FAQ on our **[Guide](https://val-13t.vercel.app/guide)**.",
            ].join("\n"),
          },
          {
            name: "Useful Links",
            value: [
              "[Website](https://val-13t.vercel.app) | [Changelog](https://val-13t.vercel.app/changelog) | [Invite Me!](https://val-13t.vercel.app/invite) | [Support Server](https://val-13t.vercel.app/support) | [Support Me!](https://val-13t.vercel.app/donate)",
              "",
              "To see my slash commands, click the select menu below!",
            ].join("\n"),
          },
        )
        .setFooter({
          text: "VAL-13T was created by Paiz. Riot Games does not endorse this project.",
          iconURL: this.client.user.displayAvatarURL(),
        });

      await interaction.reply({ embeds: [mainMenuEmbed], components: [selectMenu] });
    } catch (err) {
      this.client.logger.err(`[INFORMATION-HELP] - ${err.message}`);
    }
  }
};
