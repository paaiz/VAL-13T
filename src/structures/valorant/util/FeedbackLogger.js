const {
  EmbedBuilder,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  WebhookClient,
  MessageFlags,
} = require("discord.js");
const { links } = require("../../../assets/json/config.json");

const QUICK_LEAVE_THRESHOLD_MS = 24 * 60 * 60 * 1000; // 24 hours

const formatStayDuration = (ms) => {
  if (!ms || ms < 0) return "Less than 1 minute";
  const totalSec = Math.floor(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
};

const buildLeavePromptContainer = (guildName, guildId, state = "pending") => {
  const container = new ContainerBuilder().setAccentColor(0xff4655);

  if (state === "submitted") {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          "### Thank You for Your Feedback!",
          `We really appreciate you taking the time to share your thoughts about **VAL-13T** in **${guildName}**.`,
          "-# Your feedback helps us make VAL-13T better for everyone!",
        ].join("\n"),
      ),
    );
    return container;
  }

  if (state === "skipped") {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          "### No Problem!",
          `Thank you for giving **VAL-13T** a try in **${guildName}**. We won't bother you again!`,
          `-# If you ever want to invite VAL-13T back in the future, you're always welcome.`,
        ].join("\n"),
      ),
    );
    return container;
  }

  container
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          "### Sorry to See You Go!",
          `We noticed **VAL-13T** was removed from **${guildName}** shortly after being invited.`,
          "Was something confusing (like `/login`), missing a feature you needed, or not working properly?",
          "",
          "We'd love to hear your honest feedback so we can improve - or click **No Thanks** if you'd rather skip!",
        ].join("\n"),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`leave_feedback_send:${guildId}`)
          .setLabel("Send Feedback")
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId(`leave_feedback_skip:${guildId}`)
          .setLabel("No Thanks")
          .setStyle(ButtonStyle.Secondary),
        ...(links?.supportInvite
          ? [
              new ButtonBuilder()
                .setStyle(ButtonStyle.Link)
                .setLabel("Support Server")
                .setURL(links.supportInvite),
            ]
          : []),
      ),
    );

  return container;
};

const buildLeaveLogEmbed = (meta, statusType, feedbackData = null) => {
  const timestamp = meta.leftTimestamp || Math.floor(Date.now() / 1000);
  const embed = new EmbedBuilder()
    .setAuthor({
      name: `${meta.botUsername || "VAL-13T"} Quick-Leave Feedback!`,
      iconURL: meta.guildIcon || undefined,
    })
    .setThumbnail(meta.guildIcon || null)
    .setDescription(`Left Date: <t:${timestamp}>`)
    .addFields(
      {
        name: "Guild Name",
        value: `${meta.guildName} (${meta.guildId})`,
      },
      {
        name: "Guild Owner",
        value: `[${meta.targetUserTag || meta.targetUserId}] (${meta.targetUserId})`,
        inline: true,
      },
      {
        name: "Stay Duration",
        value: `${meta.stayDurationText}`,
        inline: true,
      },
      ...(meta.activityBeforeLeave
        ? [
            {
              name: "Activity Before Leave",
              value: meta.activityBeforeLeave,
            },
          ]
        : []),
    );

  if (statusType === "waiting") {
    embed.setColor("Yellow").addFields({
      name: "Feedback Status",
      value: "DM Sent - Waiting for response (Ignored if no update)",
    });
  } else if (statusType === "dm_closed") {
    embed.setColor("Red").addFields({
      name: "Feedback Status",
      value: "Could not send DM (no mutual server or DMs disabled)",
    });
  } else if (statusType === "declined") {
    embed.setColor("Red").addFields({
      name: "Feedback Status",
      value: 'Declined (User clicked "No Thanks")',
    });
  } else if (statusType === "submitted" && feedbackData) {
    embed
      .setColor("Green")
      .setDescription(
        [
          `Left Date: <t:${timestamp}>`,
          `### ${feedbackData.reason || "Quick-Leave Feedback"}`,
          feedbackData.details || "No additional details provided.",
        ].join("\n"),
      )
      .addFields({
        name: "Feedback Status",
        value: "Submitted",
      });
  }

  return embed;
};

const sendFeedbackChannelLog = async (_client, embed) => {
  const webhookUrl = process.env.FEEDBACK_WEBHOOK || process.env.LEAVE_WEBHOOK;
  if (!webhookUrl) return null;

  try {
    const webhookClient = new WebhookClient({ url: webhookUrl });
    const msg = await webhookClient.send({ embeds: [embed] });
    return { webhookUrl, messageId: msg?.id || null };
  } catch (_) {
    return null;
  }
};

const updateFeedbackChannelLog = async (client, logRef, embed) => {
  const webhookUrl = logRef?.webhookUrl || process.env.FEEDBACK_WEBHOOK || process.env.LEAVE_WEBHOOK;
  if (!webhookUrl) return;

  if (logRef?.messageId) {
    try {
      const webhookClient = new WebhookClient({ url: webhookUrl });
      await webhookClient.editMessage(logRef.messageId, { embeds: [embed] });
      return;
    } catch (_) {}
  }

  await sendFeedbackChannelLog(client, embed);
};

module.exports = {
  QUICK_LEAVE_THRESHOLD_MS,
  formatStayDuration,
  buildLeavePromptContainer,
  buildLeaveLogEmbed,
  sendFeedbackChannelLog,
  updateFeedbackChannelLog,
  MessageFlags,
};
