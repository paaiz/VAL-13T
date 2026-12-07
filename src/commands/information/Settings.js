const Command = require("../../structures/Command");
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
  MAX_ACCOUNTS_PER_USER,
  MAX_WISHLIST_PER_ACCOUNT,
  getUserSettings,
  getUserAccounts,
  getWishlist,
  formatRiotTag,
} = require("../../structures/database/Database");
const CURRENCIES = require("../../assets/json/currencies.json");

const INFO_EMOJI = "<:information:965480660833812493>";

const buildSettingsPayload = (user) => {
  const userId = user.id;
  const settings = getUserSettings(userId);
  const accounts = getUserAccounts(userId) || [];
  const activeAcc = accounts.find((a) => a.isActive) || accounts[0] || null;
  const wishlist = activeAcc ? getWishlist(userId, activeAcc.puuid) || [] : [];
  const currency = CURRENCIES[settings.defaultCurrency] || CURRENCIES.USD;

  const accountDisplay = activeAcc
    ? `**${formatRiotTag(userId, activeAcc.username)}** (\`${activeAcc.region.toUpperCase()}\`)`
    : "Not logged in (`/login`)";

  const dailyDmEnabled = Boolean(activeAcc?.dailyDm);

  const container = new ContainerBuilder()
    .setAccentColor(0xff4655)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `### Profile Settings · ${user.username}`,
          `Active Account: ${accountDisplay}`,
          `-# Linked Accounts: ${accounts.length}/${MAX_ACCOUNTS_PER_USER} · Wishlist: ${wishlist.length}/${MAX_WISHLIST_PER_ACCOUNT}`,
        ].join("\n"),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**Default Currency:** ${currency.code} (${currency.name})`,
          "-# Automatically used when running /vp-calculator.",
          "",
          `**Private Mode:** ${settings.privateMode ? "ON" : "OFF"}`,
          "-# Only you see replies from personal commands.",
          "",
          `**Hide Riot ID:** ${settings.hideRiotId ? "ON" : "OFF"}`,
          "-# Replaces your Riot tag with [HIDDEN] across commands.",
          "",
          `**Daily Store Automation:** ${activeAcc ? (dailyDmEnabled ? "ON" : "OFF") : "Unavailable"}`,
          "-# Sends your daily store to your DMs automatically.",
        ].join("\n"),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(`settings-currency:${userId}`)
          .setPlaceholder(`Default Currency: ${currency.code} - ${currency.name}`)
          .addOptions(
            Object.values(CURRENCIES).map((c) => ({
              label: `${c.code} - ${c.name}`,
              value: c.code,
              description: `Set ${c.code} as your default /vp-calculator currency`,
              default: c.code === currency.code,
              emoji: c.emoji,
            })),
          ),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`settings-btn:${userId}:private`)
          .setLabel(`Private Mode: ${settings.privateMode ? "ON" : "OFF"}`)
          .setStyle(settings.privateMode ? ButtonStyle.Success : ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId(`settings-btn:${userId}:hide_id`)
          .setLabel(`Hide Riot ID: ${settings.hideRiotId ? "ON" : "OFF"}`)
          .setStyle(settings.hideRiotId ? ButtonStyle.Success : ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId(`settings-btn:${userId}:daily_dm`)
          .setLabel(`Daily Store: ${dailyDmEnabled ? "ON" : "OFF"}`)
          .setStyle(dailyDmEnabled ? ButtonStyle.Success : ButtonStyle.Secondary)
          .setDisabled(!activeAcc),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        "-# VAL-13T • Settings apply automatically across your commands",
      ),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  };
};

class SettingsCommand extends Command {
  constructor(...args) {
    super(...args, {
      name: "settings",
      description: "Manage your VAL-13T profile preferences (currency, privacy, Hide Riot ID, Daily DM).",
      category: "Information",
      categoryEmoji: INFO_EMOJI,
      guildOnly: false,
      devMode: false,
      userPerms: [],
      botPerms: [],
      options: [],
    });
  }

  async run(interaction) {
    return interaction.reply(buildSettingsPayload(interaction.user));
  }
}

SettingsCommand.buildSettingsPayload = buildSettingsPayload;

module.exports = SettingsCommand;
