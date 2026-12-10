const Command = require("../structures/PrefixCommand");
const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  MessageFlags,
} = require("discord.js");
const {
  MIN_ACTIVITY_DURATION_SEC,
  MAX_BOT_ACTIVITIES,
  getBotActivities,
  addBotActivity,
  removeBotActivity,
  updateBotActivityDuration,
  resetBotActivities,
} = require("../structures/database/Database");
const PresenceManager = require("../structures/PresenceManager");

const buildActivityPanel = (client, feedback = null, mode = "default") => {
  const activities = getBotActivities();
  const activeId = PresenceManager.getActiveActivityId();
  const isEditMode = mode === "edit" && activities.length > 0;

  const container = new ContainerBuilder().setAccentColor(0xff4655);

  const headerLines = [
    "### Bot Presence Rotation",
    `Configured Activities: **${activities.length}/${MAX_BOT_ACTIVITIES}**`,
  ];
  if (feedback) {
    headerLines.push(`-# ${feedback}`);
  } else if (isEditMode) {
    headerLines.push("-# Select an activity below to open the edit form.");
  }

  container.addTextDisplayComponents(new TextDisplayBuilder().setContent(headerLines.join("\n")));

  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
  );

  if (activities.length === 0) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        "No activities configured. Bot presence is currently empty.\n-# Click **Add Activity** below or run `v-activity add <type> <seconds> <text>`.",
      ),
    );
  } else {
    const listLines = activities.map((act) => {
      const isActive = act.id === activeId;
      const badge = isActive ? " · `Active`" : "";
      const resolved = PresenceManager.resolveActivityText(client, act.text);
      const previewSuffix = resolved !== act.text ? ` (live: ${resolved})` : "";
      return `**#${act.id} · ${act.type}** (\`${act.durationSec}s\`)${badge}\n-# ${act.text}${previewSuffix}`;
    });

    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(listLines.join("\n\n")));
  }

  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
  );

  const buttonRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("activity-btn:add")
      .setLabel("Add Activity")
      .setStyle(ButtonStyle.Primary)
      .setDisabled(activities.length >= MAX_BOT_ACTIVITIES),
    new ButtonBuilder()
      .setCustomId(isEditMode ? "activity-btn:cancel" : "activity-btn:edit")
      .setLabel(isEditMode ? "Cancel Edit" : "Edit Activity")
      .setStyle(isEditMode ? ButtonStyle.Success : ButtonStyle.Secondary)
      .setDisabled(activities.length === 0),
    new ButtonBuilder()
      .setCustomId("activity-btn:refresh")
      .setLabel("Refresh")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("activity-btn:reset")
      .setLabel("Reset Default")
      .setStyle(ButtonStyle.Danger),
  );

  container.addActionRowComponents(buttonRow);

  if (activities.length > 0) {
    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId(isEditMode ? "activity-edit-select" : "activity-delete-select")
      .setPlaceholder(
        isEditMode ? "Select an activity to edit..." : "Select an activity to delete...",
      )
      .addOptions(
        activities.slice(0, 25).map((act) => ({
          label: `#${act.id} · ${act.type} (${act.durationSec}s)`.slice(0, 100),
          value: String(act.id),
          description: act.text.slice(0, 100),
        })),
      );

    container.addActionRowComponents(new ActionRowBuilder().addComponents(selectMenu));
  }

  container
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `-# Placeholders: \`{servers}\`, \`{users}\` • Min duration: \`${MIN_ACTIVITY_DURATION_SEC}s\` • CLI: \`v-activity add <type> <sec> <text>\` | \`v-activity time <id> <sec>\``,
      ),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
};

class ActivityPrefixCommand extends Command {
  constructor(...args) {
    super(...args, {
      aliases: ["status", "presence"],
      guildOnly: false,
      ownerOnly: true,
    });
  }

  async run(message, args) {
    const sub = String(args[0] || "list").toLowerCase();

    if (sub === "add") {
      const type = args[1];
      const durationRaw = args[2];
      const text = args.slice(3).join(" ").trim();

      if (!type || !durationRaw || !text) {
        return message.reply({
          content:
            "Usage: `v-activity add <playing|listening|watching|competing|custom> <seconds> <text>`\nExample: `v-activity add watching 30 Night.Market is LIVE!`",
        });
      }

      try {
        const created = addBotActivity({ type, text, durationSec: durationRaw });
        PresenceManager.reload(this.client);
        return message.reply(
          buildActivityPanel(
            this.client,
            `Added #${created.id}: ${created.type} "${created.text}" (${created.durationSec}s)`,
          ),
        );
      } catch (err) {
        return message.reply({ content: `Error: ${err.message}` });
      }
    }

    if (sub === "delete" || sub === "remove" || sub === "del") {
      const targetId = args[1];
      if (!targetId) {
        return message.reply({ content: "Usage: `v-activity delete <id>`" });
      }
      const deleted = removeBotActivity(targetId);
      if (!deleted) {
        return message.reply({ content: `Activity **#${targetId}** was not found.` });
      }
      PresenceManager.reload(this.client);
      return message.reply(buildActivityPanel(this.client, `Deleted activity #${targetId}.`));
    }

    if (sub === "time" || sub === "duration") {
      const targetId = args[1];
      const durationRaw = args[2];
      if (!targetId || !durationRaw) {
        return message.reply({ content: "Usage: `v-activity time <id> <seconds>`" });
      }
      const updated = updateBotActivityDuration(targetId, durationRaw);
      if (!updated) {
        return message.reply({ content: `Activity **#${targetId}** was not found.` });
      }
      PresenceManager.reload(this.client);
      return message.reply(
        buildActivityPanel(
          this.client,
          `Updated activity #${updated.id} duration to ${updated.durationSec}s.`,
        ),
      );
    }

    if (sub === "reset") {
      resetBotActivities();
      PresenceManager.reload(this.client);
      return message.reply(buildActivityPanel(this.client, "Reset activities to defaults."));
    }

    return message.reply(buildActivityPanel(this.client));
  }
}

ActivityPrefixCommand.buildActivityPanel = buildActivityPanel;

module.exports = ActivityPrefixCommand;
