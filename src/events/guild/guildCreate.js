const Event = require("../../structures/Event");
const {
  AuditLogEvent,
  ChannelType,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  PermissionFlagsBits,
  WebhookClient,
} = require("discord.js");
const { setSystemSetting } = require("../../structures/database/Database");

const findWelcomeChannel = (guild) => {
  const me = guild.members.me;
  if (!me) return null;

  const canSend = (ch) => {
    if (!ch || ch.type !== ChannelType.GuildText) return false;
    const perms = ch.permissionsFor(me);
    return (
      perms?.has(PermissionFlagsBits.ViewChannel) &&
      perms?.has(PermissionFlagsBits.SendMessages) &&
      perms?.has(PermissionFlagsBits.EmbedLinks)
    );
  };

  if (canSend(guild.systemChannel)) return guild.systemChannel;

  const textChannels = guild.channels.cache.filter((ch) => canSend(ch));
  const preferred = textChannels.find((ch) =>
    /^(general|chat|bot|bot-commands|commands|welcome)/i.test(ch.name),
  );
  return preferred || textChannels.first() || null;
};

module.exports = class extends Event {
  async run(guild) {
    try {
      let inviterUser = null;
      try {
        const auditLogs = await guild
          .fetchAuditLogs({ type: AuditLogEvent.BotAdd, limit: 5 })
          .catch(() => null);
        const botAddEntry = auditLogs?.entries?.find(
          (entry) => entry.target?.id === this.client.user.id,
        );
        if (botAddEntry?.executor) {
          inviterUser = botAddEntry.executor;
        }
      } catch (_) {}

      const ownerMember = await guild.fetchOwner().catch(() => null);
      const ownerUser = ownerMember?.user || null;

      this.client.logger.ready(
        `[GUILD-JOIN] Joined server: ${guild.name} [${guild.id}] (${guild.memberCount} members)`,
      );

      setSystemSetting(
        `guild_join:${guild.id}`,
        JSON.stringify({
          guildId: guild.id,
          guildName: guild.name,
          guildIcon: guild.iconURL() || null,
          joinedAt: Date.now(),
          inviterUserId: inviterUser?.id || null,
          inviterUserTag: inviterUser?.tag || null,
          ownerUserId: ownerUser?.id || guild.ownerId,
          ownerUserTag: ownerUser?.tag || null,
        }),
      );

      try {
        const welcomeChannel = findWelcomeChannel(guild);
        if (welcomeChannel) {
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

          const selectMenu = new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
              .setCustomId("help-menu")
              .addOptions(getCategory)
              .setPlaceholder("Select a category!"),
          );

          const welcomeEmbed = new EmbedBuilder()
            .setTitle(`Thanks for inviting ${this.client.user.username}!`)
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
                value:
                  ">>> Read the full setup guide & FAQ on our **[Guide](https://val-13t.vercel.app/guide)**.",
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

          await welcomeChannel
            .send({ embeds: [welcomeEmbed], components: [selectMenu] })
            .catch(() => null);
        }
      } catch (_) {}

      if (!process.env.JOIN_WEBHOOK) return;

      const webhookClient = new WebhookClient({
        url: process.env.JOIN_WEBHOOK,
      });
      const timestamp = Math.floor(Date.now() / 1000);

      const embed = new EmbedBuilder()
        .setAuthor({
          name: `${this.client.user.username} has joined a Server!`,
          iconURL: guild.iconURL() || undefined,
        })
        .setColor("Red")
        .setThumbnail(guild.iconURL() || null)
        .setDescription(`Joined Date: <t:${timestamp}>`)
        .addFields(
          { name: "Guild Name", value: `${guild.name} (${guild.id})` },
          {
            name: "Guild Owner",
            value: ownerUser ? `[${ownerUser.tag}] (${guild.ownerId})` : `(${guild.ownerId})`,
            inline: true,
          },
          { name: "Guild Members", value: `${guild.memberCount}`, inline: true },
        );
      webhookClient.send({ embeds: [embed] });
    } catch (err) {
      this.client.logger.err(`[EVENT-guildCreate] - ${err.message}`);
    }
  }
};
