const Command = require("../../structures/Command");
const {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  MessageFlags,
} = require("discord.js");

const {
  getUser,
  getUserAccounts,
  getWishlist,
  setDailyStoreDm,
} = require("../../structures/database/Database");
const { checkAccountStoreAndNotify } = require("../../structures/valorant/util/Notifier");
const { buildReloginComponents } = require("../../structures/valorant/util/Shop");
const { promptAccountSwitch } = require("../../structures/valorant/util/AccountSwitcher");

const VALORANT_EMOJI = "<:valorant_logo:965476928930852864>";

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      description: "Manage your daily 07:00 AM Valorant store & wishlist DM notifications!",
      category: "Valorant",
      categoryEmoji: VALORANT_EMOJI,
      guildOnly: false,
      devMode: false,
      userPerms: [],
      botPerms: [],
      options: [],
    });
  }

  async run(interaction) {
    const user = getUser(interaction.user.id);

    if (!user) {
      const notLoggedInContainer = new ContainerBuilder()
        .setAccentColor(0xff4655)
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              "### Notification Status: NOT LOGGED IN",
              "You are not logged in! Please run `/login` first.",
            ].join("\n"),
          ),
        )
        .addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
        )
        .addActionRowComponents(...buildReloginComponents("not logged in"));

      return interaction.reply({
        components: [notLoggedInContainer],
        flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2],
      });
    }

    const footerText = "-# VAL-13T • Store resets daily at 07:00 AM";

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const buildStatusPayload = (disabled = false) => {
      const latestUser = getUser(interaction.user.id) || user;
      const accounts = getUserAccounts(interaction.user.id);
      const wishlist = getWishlist(interaction.user.id, latestUser.puuid);

      const displayTag = require("../../structures/database/Database").formatRiotTag(
        interaction.user.id,
        latestUser.username,
      );

      const actionButtons = [
        new ButtonBuilder()
          .setCustomId("notif-toggle-dailydm")
          .setStyle(latestUser.dailyDm ? ButtonStyle.Success : ButtonStyle.Secondary)
          .setLabel(`Daily Store: ${latestUser.dailyDm ? "ON" : "OFF"}`)
          .setDisabled(disabled),
        new ButtonBuilder()
          .setCustomId("notif-test-dm")
          .setStyle(ButtonStyle.Primary)
          .setLabel("Send Test DM")
          .setDisabled(disabled),
      ];

      if (accounts.length > 1) {
        actionButtons.push(
          new ButtonBuilder()
            .setCustomId("notif-switch-btn")
            .setLabel("Switch Account")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(disabled),
        );
      }

      const container = new ContainerBuilder()
        .setAccentColor(0xff4655)
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `### Notification Settings · ${interaction.user.username}`,
              `Active Account: **${displayTag}** (\`${latestUser.region.toUpperCase()}\`)`,
            ].join("\n"),
          ),
        )
        .addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
        )
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**Daily Store Automation:** ${latestUser.dailyDm ? "ON" : "OFF"}`,
              latestUser.dailyDm
                ? "-# Sends your full Daily Store image to your DMs every day at reset."
                : "-# Enable to receive your full Daily Store image automatically.",
              "",
              `**Skin Wishlist Alerts:** ${
                wishlist.length > 0
                  ? `Active (${wishlist.length} skin${wishlist.length > 1 ? "s" : ""} tracked)`
                  : "No skins wishlisted"
              }`,
              wishlist.length > 0
                ? "-# Manage your tracked skins anytime with /wishlist."
                : "-# Add skins with /wishlist to get notified when they appear.",
            ].join("\n"),
          ),
        )
        .addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
        )
        .addActionRowComponents(new ActionRowBuilder().addComponents(...actionButtons))
        .addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
        )
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(footerText));

      return {
        components: [container],
        flags: MessageFlags.IsComponentsV2,
      };
    };

    const msg = await interaction.followUp({
      ...buildStatusPayload(false),
      fetchReply: true,
    });

    const collector = msg.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 60000,
    });

    collector.on("collect", async (inter) => {
      collector.resetTimer({ time: 60000, idle: 60000 });
      require("../../structures/database/Database").logComponentUsage(
        inter.customId,
        "isButton",
        inter.user?.id,
        inter.guildId,
      );

      if (inter.customId === "notif-switch-btn") {
        return promptAccountSwitch(
          inter,
          interaction.user.id,
          async () => {
            await interaction.editReply(buildStatusPayload(false));
          },
          "Notification Status: ERROR",
        );
      }

      if (inter.customId === "notif-toggle-dailydm") {
        const currentAcc = getUser(interaction.user.id) || user;
        setDailyStoreDm(interaction.user.id, currentAcc.puuid, !currentAcc.dailyDm);
        return inter.update(buildStatusPayload(false));
      }

      if (inter.customId === "notif-test-dm") {
        await inter.deferReply({ flags: MessageFlags.Ephemeral });
        const currentAcc = getUser(interaction.user.id) || user;

        try {
          const res = await checkAccountStoreAndNotify(this.client, currentAcc, {
            forceDm: true,
          });

          if (!res.sent) {
            throw new Error("Could not deliver DM.");
          }

          const successContainer = new ContainerBuilder()
            .setAccentColor(0xff4655)
            .addTextDisplayComponents(
              new TextDisplayBuilder().setContent(
                [
                  "### Notification Test: SUCCESS",
                  `📬 Sent a test Daily Store & Wishlist notification to your DMs for **${require("../../structures/database/Database").formatRiotTag(interaction.user.id, currentAcc.username)}**!`,
                ].join("\n"),
              ),
            )
            .addSeparatorComponents(
              new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
            )
            .addTextDisplayComponents(new TextDisplayBuilder().setContent(footerText));

          return inter.followUp({
            components: [successContainer],
            flags: MessageFlags.IsComponentsV2,
          });
        } catch (err) {
          const failedContainer = new ContainerBuilder()
            .setAccentColor(0xff4655)
            .addTextDisplayComponents(
              new TextDisplayBuilder().setContent(
                [
                  "### Notification Test: FAILED",
                  `Could not send a DM to your account (${err.message}).`,
                  "Please make sure **Allow Direct Messages from server members** is enabled in your Discord Privacy Settings!",
                ].join("\n"),
              ),
            )
            .addSeparatorComponents(
              new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
            )
            .addTextDisplayComponents(new TextDisplayBuilder().setContent(footerText));

          return inter.followUp({
            components: [failedContainer],
            flags: MessageFlags.IsComponentsV2,
          });
        }
      }
    });

    collector.on("end", () => {
      msg.edit(buildStatusPayload(true)).catch(() => null);
    });
  }
};
