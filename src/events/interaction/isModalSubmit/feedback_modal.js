const Interaction = require("../../../structures/Interaction");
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

module.exports = class extends Interaction {
  async run(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const subject = interaction.fields.getTextInputValue("feedback_subject").trim();
    const content = interaction.fields.getTextInputValue("feedback_content").trim();
    const timestamp = Math.floor(Date.now() / 1000);
    const location = interaction.guild
      ? ""
      : interaction.guildId
        ? " (User Install in External Guild)"
        : " (in DM)";

    this.client.logger.cmd(
      `${interaction.user.tag} [${interaction.user.id}] Submitted feedback: "${subject}"${location}`,
    );

    const feedbackEmbed = new EmbedBuilder()
      .setAuthor({
        name: `${this.client.user.username} received a Feedback!`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setColor("Red")
      .setThumbnail(interaction.user.displayAvatarURL())
      .setDescription([`Submitted Date: <t:${timestamp}>`, `### ${subject}`, content].join("\n"))
      .addFields(
        {
          name: "Guild Name",
          value: interaction.guild
            ? `${interaction.guild.name} (${interaction.guild.id})`
            : interaction.guildId
              ? `External Server via User Install (${interaction.guildId})`
              : "Direct Message (DM)",
        },
        {
          name: "User",
          value: `[${interaction.user.tag}] (${interaction.user.id})`,
          inline: true,
        },
      );

    if (process.env.FEEDBACK_WEBHOOK) {
      const webhookClient = new WebhookClient({
        url: process.env.FEEDBACK_WEBHOOK,
      });
      await webhookClient.send({ embeds: [feedbackEmbed] }).catch(() => null);
    }

    const thankYouContainer = new ContainerBuilder()
      .setAccentColor(0xff4655)
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            "### Feedback Sent!",
            "Thank you for sharing your feedback! Your message has been forwarded directly to the developer.",
            "-# Have more questions or want to chat with us? Join our Support Server below!",
          ].join("\n"),
        ),
      );

    if (links?.supportInvite) {
      thankYouContainer
        .addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
        )
        .addActionRowComponents(
          new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setStyle(ButtonStyle.Link)
              .setLabel("Join Support Server")
              .setURL(links.supportInvite),
          ),
        );
    }

    return interaction.followUp({
      components: [thankYouContainer],
      flags: MessageFlags.IsComponentsV2,
    });
  }
};
