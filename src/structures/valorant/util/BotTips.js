const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");
const { links } = require("../../../assets/json/config.json");

const TIP_TRIGGER_CHANCE = 0.35;

const BOT_TIPS = [
  {
    type: "Tip",
    command: "wishlist",
    title: "💡 Tip: Never Miss Your Dream Skin!",
    description:
      "Hunting for a specific weapon skin? Add up to **25 skins** with **/wishlist** and **VAL-13T** will automatically DM you at **07:00 AM** the day it appears in your store!",
  },
  {
    type: "Tip",
    command: "notification",
    title: "💡 Tip: Automatic Daily Store DMs",
    description:
      "Tired of typing **/store** every day? Run **/notification** and enable **Daily Store Auto-DM** to get your fresh store image sent straight to your DMs every morning at **07:00 AM**!",
  },
  {
    type: "Tip",
    command: "accounts",
    title: "💡 Tip: Manage Multiple Riot Accounts",
    description:
      "Have alt accounts? You can link up to **5 Valorant accounts** using **/login** and switch your active account with a single click using **/accounts**!",
  },
  {
    type: "Tip",
    command: "skin",
    title: "💡 Tip: Inspect Any Weapon Skin",
    description:
      "Want to check a skin's VP price, chroma variants, or upgrade level videos? Use **/skin** to look up any weapon skin in Valorant anytime!",
  },
  {
    type: "Tip",
    command: "accessories",
    title: "💡 Tip: Check Your Kingdom Credits Shop",
    description:
      "Don't forget your weekly Accessory Store! Use **/accessories** to view the Player Cards, Gun Buddies, Sprays, and Titles currently in your rotation.",
  },
  {
    type: "Tip",
    command: "bundles",
    title: "💡 Tip: Featured Bundle & Balances",
    description:
      "You can check the current featured store bundle with **/bundles**, or view your VP, Radianite Points, and Kingdom Credits with **/balances**!",
  },
  {
    type: "Tip",
    command: "season",
    title: "💡 Tip: Season & Act Reset Countdown",
    description:
      "Wondering how much time you have left to finish your Battle Pass or climb ranked? Use **/season** anytime to check the current Act reset countdown—no login required!",
  },
  {
    type: "Tip",
    command: "vp-calculator",
    title: "💡 Tip: Convert VP to Real Money",
    description:
      "Wondering how much **2,175 VP** costs in **USD**, **IDR**, or other currencies? Use **/vp-calculator** to check the exact value and the cheapest top-up package combination!",
  },
  {
    type: "Tip",
    command: "settings",
    title: "⚙️ Tip: Customize Your Profile Settings",
    description:
      "Want to set your default **/vp-calculator** currency, hide your Riot ID as `[HIDDEN]`, or make your store replies private? Run **/settings** anytime!",
  },
  {
    type: "Tip",
    command: "store-chance",
    title: "📊 Tip: Check Store Appearance Chances",
    description:
      "Curious which skins appear most often in the Daily Store? Run **/store-chance** to view real observed appearance rates and search any weapon skin!",
  },
  {
    type: "Fun Fact",
    command: null,
    title: "🎲 Fun Fact: Daily Store Rotation",
    description:
      "Limited-edition bundles (like **Champions**, **Arcane**, or **VCT Capsules**) and Battle Pass skins never enter the daily **/store** rotation once their event ends!",
  },
  {
    type: "Fun Fact",
    command: null,
    title: "🔒 Fun Fact: Safe & Password-Free",
    description:
      "**VAL-13T** never asks for or stores your Riot password! Your session is authenticated directly through Riot Games' official sign-in page.",
  },
  {
    type: "Tip",
    command: "feedback",
    title: "💬 Tip: Any Suggestions or Feedback?",
    description:
      "Have an idea for a new feature, found a bug, or want to share your thoughts? Use **/feedback** to send a message directly to the developer or join our Support Server below!",
    showSupportButton: true,
  },
  {
    type: "Tip",
    command: null,
    title: "❤️ Support VAL-13T's Server Costs",
    description:
      "Enjoying **VAL-13T**? You can help keep the bot running 24/7 by supporting us on **SociaBuzz**—supports international payments (Visa, Mastercard, PayPal) & local QRIS/e-wallets!",
    showDonateButton: true,
  },
];

/**
 * Randomly sends a Tip or Fun Fact embed as a follow-up after a slash command executes.
 * @param {import("discord.js").ChatInputCommandInteraction} interaction
 * @param {string} executedCommandName
 */
async function maybeSendRandomTip(interaction, executedCommandName) {
  try {
    if (!interaction.replied && !interaction.deferred) return;
    if (Math.random() > TIP_TRIGGER_CHANCE) return;

    const pool = BOT_TIPS.filter((item) => item.command !== executedCommandName);
    if (!pool.length) return;

    const chosen = pool[Math.floor(Math.random() * pool.length)];

    const embed = new EmbedBuilder()
      .setColor(0xff4655)
      .setDescription([`-# ${chosen.title}\n`, `-# ${chosen.description}`].join("\n"));

    const components = [];
    if (chosen.showSupportButton && links?.supportInvite) {
      components.push(
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setStyle(ButtonStyle.Link)
            .setLabel("Support Server")
            .setURL(links.supportInvite),
        ),
      );
    }
    const donateUrl = links?.donate || "https://sociabuzz.com/val13t";
    if (chosen.showDonateButton && donateUrl) {
      components.push(
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setStyle(ButtonStyle.Link)
            .setLabel("Support VAL-13T")
            .setURL(donateUrl),
        ),
      );
    }

    await interaction.followUp({
      embeds: [embed],
      components,
      flags: MessageFlags.Ephemeral,
    });
  } catch (_) {
    // Ignore followUp errors gracefully so command execution is never affected
  }
}

module.exports = {
  BOT_TIPS,
  TIP_TRIGGER_CHANCE,
  maybeSendRandomTip,
};
