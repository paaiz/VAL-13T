const Command = require("../../structures/Command");
const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  MessageFlags,
} = require("discord.js");
const { getAccessoryStore, buildReloginComponents } = require("../../structures/valorant/util/Shop");
const { getUserAccounts } = require("../../structures/valorant/Valorant");
const { promptAccountSwitch } = require("../../structures/valorant/util/AccountSwitcher");
const { getUserSettings, formatRiotTag } = require("../../structures/database/Database");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      description: "Check your weekly Accessory Store rotation (Kingdom Credits)!",
      category: "Valorant",
      categoryEmoji: "<:valorant_logo:965476928930852864>",
      guildOnly: false,
      devMode: false,
      userPerms: [],
      botPerms: [],
      options: [],
    });
  }

  async run(interaction) {
    const settings = getUserSettings(interaction.user.id);
    await interaction.deferReply(settings.privateMode ? { flags: MessageFlags.Ephemeral } : {});

    try {
      let { username, expiresAt, items } = await getAccessoryStore(interaction.user.id);
      let accounts = getUserAccounts(interaction.user.id);

      let currentPage = 0;

      const buildPageEmbed = (pageIndex) => {
        const item = items[pageIndex];
        const embed = new EmbedBuilder()
          .setColor("Red")
          .setAuthor({
            name: `Accessory Store information for: ${formatRiotTag(interaction.user.id, username)}`,
            iconURL: interaction.user.displayAvatarURL(),
          })
          .setTitle(`${item.name}`)
          .setDescription(`Accessory Store rotation expires <t:${expiresAt}:R>`)
          .addFields(
            {
              name: "🏷️ Type",
              value: `${item.type}`,
              inline: true,
            },
            {
              name: "<:kc_png:1563849730491154563> Price",
              value: `**${item.costKC.toLocaleString()} KC**`,
              inline: true,
            },
          )
          .setFooter({
            text: `Page ${pageIndex + 1}/${items.length}`,
            iconURL: this.client.user.displayAvatarURL(),
          });

        if (item.icon) {
          embed.setThumbnail(item.icon);
        }

        return embed;
      };

      const buildActionRows = (pageIndex, disabled = false) => {
        const item = items[pageIndex];

        const prevBtn = new ButtonBuilder()
          .setCustomId("acc-prev")
          .setEmoji("1010216904457211944")
          .setStyle(ButtonStyle.Primary)
          .setDisabled(disabled || pageIndex === 0);

        const nextBtn = new ButtonBuilder()
          .setCustomId("acc-next")
          .setEmoji("1010216829916033134")
          .setStyle(ButtonStyle.Primary)
          .setDisabled(disabled || pageIndex >= items.length - 1);

        const components = [prevBtn, nextBtn];

        if (item.previewUrl) {
          components.push(
            new ButtonBuilder()
              .setStyle(ButtonStyle.Link)
              .setLabel(item.type === "Player Card" ? "Full Card" : "Full Preview")
              .setURL(item.previewUrl),
          );
        }

        if (item.bannerUrl) {
          components.push(
            new ButtonBuilder()
              .setStyle(ButtonStyle.Link)
              .setLabel("Wide Banner")
              .setURL(item.bannerUrl),
          );
        }

        const rows = [new ActionRowBuilder().addComponents(components)];

        if (accounts.length > 1) {
          rows.push(
            new ActionRowBuilder().addComponents(
              new ButtonBuilder()
                .setCustomId("acc-switch-btn")
                .setLabel("Switch Account")
                .setStyle(ButtonStyle.Success)
                .setDisabled(disabled),
            ),
          );
        }

        return rows;
      };

      const msg = await interaction.followUp({
        embeds: [buildPageEmbed(currentPage)],
        components: buildActionRows(currentPage),
        fetchReply: true,
      });

      const collector = msg.createMessageComponentCollector({
        componentType: ComponentType.Button,
        time: 60000,
      });

      collector.on("collect", async (inter) => {
        if (inter.user.id !== interaction.user.id) {
          return inter.reply({
            content: "Sorry, this button is not for you!",
            flags: MessageFlags.Ephemeral,
          });
        }

        collector.resetTimer({ time: 60000, idle: 60000 });

        if (inter.customId === "acc-switch-btn") {
          return promptAccountSwitch(
            inter,
            interaction.user.id,
            async (_selectedPuuid, updatedAccounts) => {
              const nextStore = await getAccessoryStore(interaction.user.id);
              username = nextStore.username;
              expiresAt = nextStore.expiresAt;
              items = nextStore.items;
              accounts = updatedAccounts;
              currentPage = 0;

              await msg.edit({
                embeds: [buildPageEmbed(currentPage)],
                components: buildActionRows(currentPage),
              });
            },
            "Accessory Store Status: ERROR",
          );
        }

        if (inter.customId === "acc-prev" && currentPage > 0) {
          currentPage -= 1;
        } else if (inter.customId === "acc-next" && currentPage < items.length - 1) {
          currentPage += 1;
        }

        await inter.update({
          embeds: [buildPageEmbed(currentPage)],
          components: buildActionRows(currentPage),
        });
      });

      collector.on("end", () => {
        msg
          .edit({
            embeds: [buildPageEmbed(currentPage)],
            components: buildActionRows(currentPage, true),
          })
          .catch(() => null);
      });
    } catch (err) {
      this.client.logger.err(`[VALORANT-ACCESSORIES] - ${err.message}`);
      return interaction.followUp({
        embeds: [
          new EmbedBuilder()
            .setColor("Red")
            .setAuthor({
              name: "Accessory Store Status: ERROR",
              iconURL: interaction.user.displayAvatarURL(),
            })
            .setDescription(err.message),
        ],
        components: buildReloginComponents(err.message),
      });
    }
  }
};
