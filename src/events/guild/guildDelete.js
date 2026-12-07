const Event = require("../../structures/Event");
const { EmbedBuilder, WebhookClient, MessageFlags } = require("discord.js");
const { db, getSystemSetting, setSystemSetting } = require("../../structures/database/Database");
const {
  QUICK_LEAVE_THRESHOLD_MS,
  formatStayDuration,
  buildLeavePromptContainer,
  buildLeaveLogEmbed,
  sendFeedbackChannelLog,
} = require("../../structures/valorant/util/FeedbackLogger");

module.exports = class extends Event {
  async run(guild) {
    try {
      if (process.env.LEAVE_WEBHOOK) {
        const webhookClient = new WebhookClient({
          url: process.env.LEAVE_WEBHOOK,
        });
        const timestamp = Math.floor(Date.now() / 1000);
        const ownerMember = await guild.fetchOwner().catch(() => null);

        const embed = new EmbedBuilder()
          .setAuthor({
            name: `${this.client.user.username} has left a Server!`,
            iconURL: guild.iconURL() || undefined,
          })
          .setColor("Red")
          .setThumbnail(guild.iconURL() || null)
          .setDescription(`Left Date: <t:${timestamp}>`)
          .addFields(
            { name: "Guild Name", value: `${guild.name} (${guild.id})` },
            {
              name: "Guild Owner",
              value: ownerMember?.user
                ? `[${ownerMember.user.tag}] (${guild.ownerId})`
                : `(${guild.ownerId || "Unknown"})`,
              inline: true,
            },
            { name: "Guild Members", value: `${guild.memberCount || "Unknown"}`, inline: true },
          );
        webhookClient.send({ embeds: [embed] }).catch(() => null);
      }

      let joinMeta = null;
      const rawJoin = getSystemSetting(`guild_join:${guild.id}`);
      if (rawJoin) {
        try {
          joinMeta = JSON.parse(rawJoin);
        } catch (_) {}
      }

      const joinedAt = joinMeta?.joinedAt || guild.joinedTimestamp || 0;
      const stayDurationMs = joinedAt > 0 ? Date.now() - joinedAt : null;
      const stayLabel =
        stayDurationMs !== null ? ` (Stayed: ${formatStayDuration(stayDurationMs)})` : "";

      this.client.logger.warn(
        `[GUILD-LEAVE] Left server: ${joinMeta?.guildName || guild.name || "Unknown"} [${guild.id}]${stayLabel}`,
      );

      if (stayDurationMs !== null && stayDurationMs <= QUICK_LEAVE_THRESHOLD_MS) {
        let targetUserId = joinMeta?.inviterUserId || null;
        if (!targetUserId) {
          try {
            const lastCmdRow = db
              .prepare(
                "SELECT user_id FROM command_logs WHERE guild_id = ? ORDER BY created_at DESC LIMIT 1",
              )
              .get(String(guild.id));
            if (lastCmdRow?.user_id) {
              targetUserId = lastCmdRow.user_id;
            }
          } catch (_) {}
        }
        if (!targetUserId) {
          targetUserId = joinMeta?.ownerUserId || guild.ownerId;
        }
        if (!targetUserId) return;

        let activityBeforeLeave = "No commands run";
        try {
          const cmdRows = db
            .prepare(
              `SELECT command_name, COUNT(*) AS cnt
               FROM command_logs
               WHERE guild_id = ? AND created_at >= ?
               GROUP BY command_name
               ORDER BY cnt DESC
               LIMIT 6`,
            )
            .all(String(guild.id), joinedAt || 0);
          if (cmdRows.length > 0) {
            activityBeforeLeave = cmdRows
              .map((r) => `\`${r.command_name}\` (${r.cnt}x)`)
              .join(", ");
          }
        } catch (_) {}

        const targetUser = await this.client.users.fetch(targetUserId).catch(() => null);
        const meta = {
          botUsername: this.client.user.username,
          leftTimestamp: Math.floor(Date.now() / 1000),
          guildId: guild.id,
          guildName: joinMeta?.guildName || guild.name || "Unknown Server",
          guildIcon: joinMeta?.guildIcon || guild.iconURL?.() || null,
          targetUserId,
          targetUserTag:
            targetUser?.tag || joinMeta?.inviterUserTag || joinMeta?.ownerUserTag || targetUserId,
          stayDurationText: formatStayDuration(stayDurationMs),
          activityBeforeLeave,
        };

        let dmSent = false;
        let dmMessageId = null;

        if (targetUser) {
          const promptContainer = buildLeavePromptContainer(
            meta.guildName,
            meta.guildId,
            "pending",
          );
          const dmMsg = await targetUser
            .send({
              components: [promptContainer],
              flags: MessageFlags.IsComponentsV2,
            })
            .catch(() => null);

          if (dmMsg) {
            dmSent = true;
            dmMessageId = dmMsg.id;
          }
        }

        const logEmbed = buildLeaveLogEmbed(meta, dmSent ? "waiting" : "dm_closed");
        const logRef = await sendFeedbackChannelLog(this.client, logEmbed);

        setSystemSetting(
          `leave_feedback:${guild.id}`,
          JSON.stringify({
            ...meta,
            dmMessageId,
            logRef,
            status: dmSent ? "waiting" : "dm_closed",
          }),
        );
      }
    } catch (err) {
      this.client.logger.err(`[EVENT-guildDelete] - ${err.message}`);
    }
  }
};
