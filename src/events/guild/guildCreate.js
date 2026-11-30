const Event = require("../../structures/Event");
const { AuditLogEvent, EmbedBuilder, WebhookClient } = require("discord.js");
const { setSystemSetting } = require("../../structures/database/Database");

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
