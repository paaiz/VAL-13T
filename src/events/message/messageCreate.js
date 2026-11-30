const Event = require("../../structures/Event");
const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");
const { links } = require("../../assets/json/config.json");

module.exports = class extends Event {
  async run(message) {
    const mentionRegex = new RegExp(`^<@!?${this.client.user.id}>$`);
    const mentionRegexPrefix = new RegExp(`^<@!?${this.client.user.id}> `);

    if (message.author.bot) return;

    if (message.content.match(mentionRegex)) {
      const authorPrefix = message.member?.displayName
        ? message.member.displayName
        : message.author.username;

      const linkButtons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setStyle(ButtonStyle.Link)
          .setLabel(`Invite ${this.client.user.username}`)
          .setURL(links.botInvite),
        new ButtonBuilder()
          .setStyle(ButtonStyle.Link)
          .setLabel("Support Server")
          .setURL(links.supportInvite),
      );

      const mentionedContainer = new ContainerBuilder()
        .setAccentColor(0xff4655)
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `### Hello, ${authorPrefix}!`,
              `**${this.client.user.username}** allows you to check your Valorant store, wishlist alerts, weapon skin previews, and regional VP prices via Discord!`,
              `To know more about how to use **${this.client.user.username}**, you can do \`/help\``,
            ].join("\n"),
          ),
        )
        .addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
        )
        .addActionRowComponents(linkButtons)
        .addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
        )
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `-# ${this.client.user.username} was created by Paiz. Riot Games does not endorse this project!`,
          ),
        );

      try {
        await message.reply({
          components: [mentionedContainer],
          flags: MessageFlags.IsComponentsV2,
        });
      } catch (err) {
        this.client.logger.err(`[MENTION-BOT] - ${err.message}`);
        return message.reply({ content: `An error has occured: \`${err.message}\`` });
      }
    }

    const mainPrefix = message.content.match(mentionRegexPrefix)
      ? message.content.match(mentionRegexPrefix)[0]
      : this.client.config.client.prefix;

    if (!message.content.startsWith(mainPrefix)) return;

    const [cmd, ...args] = message.content.slice(mainPrefix.length).trim().split(/ +/g);

    const command =
      this.client.prefixCommands.get(cmd.toLowerCase()) ||
      this.client.prefixCommands.get(this.client.prefixAliases.get(cmd.toLowerCase()));

    if (command) {
      if (command.ownerOnly && !this.client.utils.checkOwner(message.author.id)) {
        return;
      }

      try {
        await command.run(message, args);
      } catch (err) {
        console.log(err);
        this.client.logger.err(`[PREFIX-COMMAND - ${command.name}] ${err.message}`);
      }
    }
  }
};
