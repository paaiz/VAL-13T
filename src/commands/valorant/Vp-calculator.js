const Command = require("../../structures/Command");
const {
  ApplicationCommandOptionType,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  MessageFlags,
} = require("discord.js");
const CURRENCIES = require("../../assets/json/currencies.json");
const { getUserSettings } = require("../../structures/database/Database");

const VP_EMOJI = "<:vp_png:974611751146496020>";
const VALORANT_EMOJI = "<:valorant_logo:965476928930852864>";

const formatMoney = (amount, currencyObj) => {
  const formatted = amount.toLocaleString("en-US", {
    minimumFractionDigits: currencyObj.decimals,
    maximumFractionDigits: currencyObj.decimals,
  });
  return `${currencyObj.symbol}${formatted} ${currencyObj.code}`;
};

/**
 * Finds the cheapest combination of official VP top-up packs to reach at least `targetVp`.
 */
const findCheapestPackCombo = (targetVp, packs) => {
  const sortedDesc = [...packs].sort((a, b) => b.vp - a.vp);
  const largestPack = sortedDesc[0];

  let baseLargeCount = 0;
  let remainderVp = targetVp;

  if (remainderVp > 22000) {
    baseLargeCount = Math.floor((remainderVp - 11000) / largestPack.vp);
    remainderVp -= baseLargeCount * largestPack.vp;
  }

  const step = 25;
  const maxUnits = Math.ceil((remainderVp + largestPack.vp) / step);
  const dpCost = new Array(maxUnits + 1).fill(Infinity);
  const dpVp = new Array(maxUnits + 1).fill(0);
  const dpParent = new Array(maxUnits + 1).fill(null);

  dpCost[0] = 0;

  for (let u = 0; u <= maxUnits; u++) {
    if (dpCost[u] === Infinity) continue;
    for (let pIdx = 0; pIdx < packs.length; pIdx++) {
      const p = packs[pIdx];
      const nextU = Math.min(maxUnits, u + Math.round(p.vp / step));
      const nextCost = dpCost[u] + p.cost;
      const nextVp = dpVp[u] + p.vp;

      if (
        nextCost < dpCost[nextU] - 1e-6 ||
        (Math.abs(nextCost - dpCost[nextU]) <= 1e-6 && nextVp > dpVp[nextU])
      ) {
        dpCost[nextU] = nextCost;
        dpVp[nextU] = nextVp;
        dpParent[nextU] = { prevU: u, packIdx: pIdx };
      }
    }
  }

  const targetU = Math.ceil(remainderVp / step);
  let bestU = targetU;
  for (let u = targetU; u <= maxUnits; u++) {
    if (
      dpCost[u] < dpCost[bestU] - 1e-6 ||
      (Math.abs(dpCost[u] - dpCost[bestU]) <= 1e-6 && dpVp[u] > dpVp[bestU])
    ) {
      bestU = u;
    }
  }

  const counts = new Map();
  if (baseLargeCount > 0) {
    const largeIdx = packs.findIndex((p) => p.vp === largestPack.vp);
    counts.set(largeIdx, baseLargeCount);
  }

  let curr = bestU;
  while (curr > 0 && dpParent[curr]) {
    const { prevU, packIdx } = dpParent[curr];
    counts.set(packIdx, (counts.get(packIdx) || 0) + 1);
    curr = prevU;
  }

  const breakdown = [];
  let totalVp = 0;
  let totalCost = 0;

  // Sort breakdown from largest pack to smallest
  const usedIndices = [...counts.keys()].sort((a, b) => packs[b].vp - packs[a].vp);
  for (const idx of usedIndices) {
    const qty = counts.get(idx);
    const pack = packs[idx];
    totalVp += pack.vp * qty;
    totalCost += pack.cost * qty;
    breakdown.push({ qty, vp: pack.vp, cost: pack.cost });
  }

  return {
    breakdown,
    totalVp,
    totalCost,
    leftoverVp: Math.max(0, totalVp - targetVp),
  };
};

const buildVpCalculatorContainer = (amount, currencyCode = "USD", ownerId = "") => {
  const currency = CURRENCIES[currencyCode] || CURRENCIES.USD;
  const base1000Pack = currency.packs.find((p) => p.vp === 1000) || currency.packs[0];
  const directEstimate = (amount / base1000Pack.vp) * base1000Pack.cost;
  const combo = findCheapestPackCombo(amount, currency.packs);

  const packSummary = combo.breakdown
    .map((item) => `**${item.qty}x ${item.vp.toLocaleString("en-US")} VP**`)
    .join(" + ");

  const currencySelectRow = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId("vp-currency-select")
      .setPlaceholder(`Currency: ${currency.name}`)
      .addOptions(
        Object.values(CURRENCIES).map((c) => ({
          label: `${c.code} - ${c.name}`,
          value: `${amount}:${c.code}:${ownerId}`,
          description: `Convert ${amount.toLocaleString("en-US")} VP to ${c.code}`,
          default: c.code === currency.code,
          emoji: c.emoji,
        })),
      ),
  );

  const container = new ContainerBuilder()
    .setAccentColor(0xff4655)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `### VALORANT Points (VP) Calculator`,
          `${VP_EMOJI} **${amount.toLocaleString("en-US")} VP** ≈ **${formatMoney(directEstimate, currency)}**`,
        ].join("\n"),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          "**Recommended In-Game Top-Up**",
          `- Package: ${packSummary}`,
          `- Total Price: **${formatMoney(combo.totalCost, currency)}**`,
          `-# Gives ${VP_EMOJI} ${combo.totalVp.toLocaleString("en-US")} VP (+${combo.leftoverVp.toLocaleString("en-US")} VP leftover)`,
        ].join("\n"),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(currencySelectRow)
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        "-# VAL-13T • Based on official Riot Client store prices",
      ),
    );

  return container;
};

class VpCalculatorCommand extends Command {
  constructor(...args) {
    super(...args, {
      name: "vp-calculator",
      description:
        "Convert Valorant Points (VP) to real-world currencies and find the cheapest top-up packs!",
      category: "Valorant",
      categoryEmoji: VALORANT_EMOJI,
      guildOnly: false,
      devMode: false,
      userPerms: [],
      botPerms: [],
      options: [
        {
          name: "amount",
          description: "The amount of Valorant Points (VP) to convert (e.g. 2175)",
          type: ApplicationCommandOptionType.Integer,
          required: true,
          minValue: 1,
          maxValue: 100000,
        },
        {
          name: "currency",
          description: "Currency to convert into (default: USD)",
          type: ApplicationCommandOptionType.String,
          required: false,
          choices: Object.values(CURRENCIES).map((c) => ({
            name: `${c.code} - ${c.name}`,
            value: c.code,
          })),
        },
      ],
    });
  }

  async run(interaction) {
    const amount = interaction.options.getInteger("amount");
    const savedCurrency = getUserSettings(interaction.user.id).defaultCurrency || "USD";
    const currencyCode = (interaction.options.getString("currency") || savedCurrency).toUpperCase();

    const container = buildVpCalculatorContainer(amount, currencyCode, interaction.user.id);

    await interaction.reply({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}

VpCalculatorCommand.CURRENCIES = CURRENCIES;
VpCalculatorCommand.buildVpCalculatorContainer = buildVpCalculatorContainer;

module.exports = VpCalculatorCommand;
