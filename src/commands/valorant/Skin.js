const Command = require("../../structures/Command");
const {
  ApplicationCommandOptionType,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");

const skinTier = require("../../assets/json/tier.json");
const {
  searchSkins,
  getSkinIndex,
  loadWeaponSkins,
} = require("../../structures/valorant/util/Cache");
const { getOfferPrices, getTierIMG } = require("../../structures/valorant/util/Shop");

const VP_EMOJI = "<:vp_png:974611751146496020>";
const VALORANT_EMOJI = "<:valorant_logo:965476928930852864>";

const getTierInfo = (tierUuid) => {
  const tier = skinTier.data.find((t) => t.uuid === tierUuid);
  return {
    name: tier?.devName || "Unknown",
    icon: getTierIMG(tierUuid),
    color: tier?.highlightColor ? parseInt(tier.highlightColor.slice(0, 6), 16) : 0xff4655,
  };
};

const formatSkinPriceText = (skin, observedPrice) => {
  if (observedPrice !== undefined) {
    return `${VP_EMOJI} **${observedPrice.toLocaleString("en-US")}** VP`;
  }
  if (skin.source === "battlepass") {
    return `${VP_EMOJI} **1,000** VP *(Battle Pass)*`;
  }
  if (skin.source === "agent") {
    return "**Agent Contract**";
  }
  if (skin.source === "event") {
    return "**Event Pass**";
  }
  if (skin.price) {
    return `${VP_EMOJI} **${skin.price.toLocaleString("en-US")}** VP`;
  }
  return "Not sold in the store";
};

const buildSkinEmbed = (skin, chromaIdx, authorIconUrl, botAvatarUrl, observedPrice) => {
  const tier = getTierInfo(skin.tier);
  const priceText = formatSkinPriceText(skin, observedPrice);
  const chromas = skin.chromas?.length
    ? skin.chromas
    : [{ name: skin.name, image: skin.icon, video: null }];
  const videos = skin.videos || [];
  const chroma = chromas[chromaIdx] || chromas[0];

  return new EmbedBuilder()
    .setColor(tier.color)
    .setAuthor({ name: "Skin Information", iconURL: authorIconUrl })
    .setTitle(skin.name)
    .setThumbnail(tier.icon)
    .addFields(
      { name: "Tier", value: tier.name, inline: true },
      { name: "Price", value: priceText, inline: true },
      { name: "\u200b", value: "\u200b", inline: true },
      { name: "Upgrade Levels", value: String(skin.levelCount), inline: true },
      { name: "Chromas", value: String(chromas.length), inline: true },
      {
        name: "Video Previews",
        value: videos.length ? String(videos.length) : "None",
        inline: true,
      },
    )
    .setImage(chroma.image || skin.icon)
    .setFooter({
      text: "VAL-13T was created by Paiz. Riot Games does not endorse this project.",
      iconURL: botAvatarUrl,
    });
};

const buildSkinComponents = (skin, chromaIdx, ownerId) => {
  const rows = [];
  const chromas = skin.chromas?.length
    ? skin.chromas
    : [{ name: skin.name, image: skin.icon, video: null }];
  const videos = skin.videos || [];

  if (chromas.length > 1) {
    rows.push(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("skin-chroma-select")
          .setPlaceholder("Select a chroma variant to preview!")
          .addOptions(
            chromas.slice(0, 25).map((c, idx) => ({
              label: c.name.slice(0, 100),
              value: `${skin.uuid}:${idx}:${ownerId}`,
              default: idx === chromaIdx,
              emoji: VALORANT_EMOJI,
            })),
          ),
      ),
    );
  }

  if (videos.length) {
    rows.push(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("skin-video-select")
          .setPlaceholder("Select a level to watch its video preview!")
          .addOptions(
            videos.slice(0, 25).map((v, idx) => ({
              label: v.name.slice(0, 100),
              value: `${skin.uuid}:${idx}`,
              description: `Watch Level ${idx + 1} video preview`,
              emoji: VALORANT_EMOJI,
            })),
          ),
      ),
    );
  }

  if (!skin.source || skin.source === "store") {
    rows.push(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`skin-wishlist-btn:${skin.uuid}`)
          .setLabel("Add to Wishlist")
          .setStyle(ButtonStyle.Primary),
      ),
    );
  }

  return rows;
};

class SkinCommand extends Command {
  constructor(...args) {
    super(...args, {
      description: "Look up any Valorant weapon skin, price, tier, chromas & video previews!",
      category: "Valorant",
      categoryEmoji: VALORANT_EMOJI,
      guildOnly: false,
      devMode: false,
      userPerms: [],
      botPerms: [],
      options: [
        {
          name: "name",
          description: "The weapon skin you want to look up",
          type: ApplicationCommandOptionType.String,
          required: true,
          autocomplete: true,
        },
      ],
    });
  }

  async autocomplete(interaction) {
    const focused = interaction.options.getFocused() || "";
    const results = searchSkins(focused, 25);
    await interaction.respond(
      results.map((skin) => ({
        name: skin.name.slice(0, 100),
        value: skin.uuid,
      })),
    );
  }

  async run(interaction) {
    const input = interaction.options.getString("name");
    await interaction.deferReply();

    const footerData = {
      text: "VAL-13T was created by Paiz. Riot Games does not endorse this project.",
      iconURL: this.client.user.displayAvatarURL(),
    };

    let index = getSkinIndex();
    if (!index.length || index[0].source === undefined) {
      await loadWeaponSkins();
      index = getSkinIndex();
    }

    const skin = index.find((s) => s.uuid === input) || searchSkins(input, 1)[0];

    if (!skin) {
      return interaction.followUp({
        embeds: [
          new EmbedBuilder()
            .setColor("Red")
            .setAuthor({
              name: "Skin Lookup: NOT FOUND",
              iconURL: interaction.user.displayAvatarURL(),
            })
            .setDescription(
              `Couldn't find any weapon skin matching **${input}**. Try picking one from the suggestions!`,
            )
            .setFooter(footerData),
        ],
      });
    }

    const prices = await getOfferPrices();
    const observedPrice = prices?.offers?.[skin.uuid];

    await interaction.followUp({
      embeds: [
        buildSkinEmbed(
          skin,
          0,
          interaction.user.displayAvatarURL(),
          this.client.user.displayAvatarURL(),
          observedPrice,
        ),
      ],
      components: buildSkinComponents(skin, 0, interaction.user.id),
    });
  }
}

SkinCommand.buildSkinEmbed = buildSkinEmbed;
SkinCommand.buildSkinComponents = buildSkinComponents;

module.exports = SkinCommand;
