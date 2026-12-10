const { createCanvas, GlobalFonts } = require("@napi-rs/canvas");
const { AttachmentBuilder } = require("discord.js");
const { Chart, registerables } = require("chart.js");
const path = require("path");

GlobalFonts.registerFromPath(
  path.resolve(__dirname, "../../../assets/fonts/Latinotype-EstandarRd-Regular.otf"),
  "Latino Type Standard",
);

Chart.register(...registerables);

const WIDTH = 1400;
const HEIGHT = 640;
const CHART_FONT = '"Latino Type Standard", sans-serif';

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

const cardBackgroundPlugin = {
  id: "val13tCardBg",
  beforeDraw(chart) {
    const { ctx, width, height } = chart;
    ctx.save();
    ctx.fillStyle = "#1e1f22";
    drawRoundedRect(ctx, 0, 0, width, height, 28);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 1.5, 1.5, width - 3, height - 3, 28);
    ctx.stroke();
    ctx.restore();
  },
};

function renderChartToAttachment(
  config,
  extraPlugins = [],
  height = HEIGHT,
  fileName = "analytics-chart.png",
) {
  const canvas = createCanvas(WIDTH, height);
  canvas.style = {
    width: `${WIDTH}px`,
    height: `${height}px`,
  };

  const chart = new Chart(canvas, {
    ...config,
    options: {
      responsive: false,
      maintainAspectRatio: false,
      animation: false,
      devicePixelRatio: 1,
      ...config.options,
    },
    plugins: [cardBackgroundPlugin, ...extraPlugins],
  });

  const buffer = canvas.toBuffer("image/png");
  chart.destroy();

  return new AttachmentBuilder(buffer, { name: fileName });
}

/**
 * Generates a crisp HiDPI Chart.js horizontal bar chart for all registered commands.
 * Automatically scales canvas height to fit any number of commands (including future ones).
 */
function generateCommandBarChart(allCommands = [], totalCmds = 0, tfLabel = "All Time") {
  const items = allCommands.length ? allCommands : [{ command_name: "No data", count: 0 }];
  const labels = items.map((i) => i.command_name);
  const counts = items.map((i) => i.count || 0);
  const dynamicHeight = Math.max(HEIGHT, 220 + items.length * 56);

  const barValueLabelsPlugin = {
    id: "barValueLabels",
    afterDatasetsDraw(chart) {
      if (!allCommands.length) return;
      const { ctx } = chart;
      const meta = chart.getDatasetMeta(0);
      ctx.save();
      ctx.font = `700 24px ${CHART_FONT}`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";

      meta.data.forEach((bar, idx) => {
        const count = counts[idx] || 0;
        const pct = totalCmds > 0 ? ((count / totalCmds) * 100).toFixed(1) : "0.0";
        ctx.fillStyle = count > 0 ? "#ffffff" : "#6e7380";
        ctx.fillText(`${count.toLocaleString("en-US")} (${pct}%)`, bar.x + 16, bar.y);
      });
      ctx.restore();
    },
  };

  return renderChartToAttachment(
    {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Executions",
            data: counts,
            backgroundColor: (ctx) => {
              const chartArea = ctx.chart.chartArea;
              if (!chartArea) return "#ff4655";
              const grad = ctx.chart.ctx.createLinearGradient(
                chartArea.left,
                0,
                chartArea.right,
                0,
              );
              grad.addColorStop(0, "#ff4655");
              grad.addColorStop(1, "#ff7b86");
              return grad;
            },
            borderRadius: 12,
            borderSkipped: false,
            barThickness: 32,
          },
        ],
      },
      options: {
        indexAxis: "y",
        layout: {
          padding: { top: 32, right: 230, bottom: 30, left: 28 },
        },
        plugins: {
          legend: { display: false },
          title: {
            display: true,
            text: `All Commands Usage (${tfLabel})`,
            align: "start",
            color: "#ffffff",
            font: { size: 38, weight: "700", family: CHART_FONT },
            padding: { bottom: 8 },
          },
          subtitle: {
            display: true,
            text: `${items.length} commands • Total executions: ${totalCmds.toLocaleString("en-US")}`,
            align: "start",
            color: "#b5bac1",
            font: { size: 24, weight: "500", family: CHART_FONT },
            padding: { bottom: 22 },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            suggestedMax: 5,
            grid: { color: "rgba(255, 255, 255, 0.07)" },
            border: { display: false },
            ticks: {
              color: "#b5bac1",
              font: { size: 22, family: CHART_FONT },
              precision: 0,
            },
          },
          y: {
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: "#ffffff",
              font: { size: 25, weight: "600", family: CHART_FONT },
              padding: 14,
            },
          },
        },
      },
    },
    [barValueLabelsPlugin],
    dynamicHeight,
  );
}

/**
 * Generates a crisp HiDPI Chart.js smooth line + area chart.
 * series: Array<{ name: string, color: string, fill: string, values: number[] }>
 */
function generateLineAreaChart({ title, subtitle, labels = [], series = [] }) {
  const showPoints = labels.length <= 14;

  const datasets = series.map((s) => ({
    label: s.name,
    data: s.values,
    borderColor: s.color,
    backgroundColor: (ctx) => {
      const chartArea = ctx.chart.chartArea;
      if (!chartArea) return s.fill;
      const grad = ctx.chart.ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
      grad.addColorStop(0, s.fill);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      return grad;
    },
    fill: true,
    tension: 0.35,
    borderWidth: 5,
    pointRadius: showPoints ? 7 : 0,
    pointBackgroundColor: "#1e1f22",
    pointBorderColor: s.color,
    pointBorderWidth: 4,
  }));

  return renderChartToAttachment({
    type: "line",
    data: {
      labels,
      datasets,
    },
    options: {
      layout: {
        padding: { top: 34, right: 38, bottom: 28, left: 32 },
      },
      plugins: {
        legend: {
          display: true,
          position: "top",
          align: "end",
          labels: {
            color: "#dbdee1",
            usePointStyle: true,
            pointStyle: "circle",
            boxWidth: 14,
            boxHeight: 14,
            padding: 24,
            font: { size: 24, weight: "600", family: CHART_FONT },
          },
        },
        title: {
          display: true,
          text: title,
          align: "start",
          color: "#ffffff",
          font: { size: 38, weight: "700", family: CHART_FONT },
          padding: { bottom: 8 },
        },
        subtitle: {
          display: Boolean(subtitle),
          text: subtitle || "",
          align: "start",
          color: "#b5bac1",
          font: { size: 24, weight: "500", family: CHART_FONT },
          padding: { bottom: 20 },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: "#b5bac1",
            font: { size: 22, family: CHART_FONT },
            maxTicksLimit: 7,
            maxRotation: 0,
            padding: 12,
          },
        },
        y: {
          beginAtZero: true,
          suggestedMax: 5,
          grid: { color: "rgba(255, 255, 255, 0.07)" },
          border: { display: false },
          ticks: {
            color: "#b5bac1",
            font: { size: 22, family: CHART_FONT },
            precision: 0,
            maxTicksLimit: 5,
            padding: 12,
          },
        },
      },
    },
  });
}

/**
 * Generates a HiDPI horizontal bar chart for /store-chance Top 10 skins.
 */
function generateStoreChanceBarChart(
  skins = [],
  totalScans = 0,
  {
    title = "",
    tfLabel = "All Time",
    mode = "desc",
    page = 1,
    totalPages = 1,
    sourceLabel = "daily stores",
    fileName = "store-chance.png",
  } = {},
) {
  const isRarest = mode === "asc";
  const fontFamily = '"Latino Type Standard", sans-serif';
  const items = skins.length ? skins : [{ name: "No data yet", count: 0, chance: 0, rank: 0 }];
  const labels = items.map((item, idx) => {
    const cleanName = String(item.name || "Unknown").slice(0, 26);
    const rankNum = item.rank || idx + 1;
    return skins.length ? `#${rankNum}  ${cleanName}` : cleanName;
  });
  const chances = items.map((item) => Number((item.chance || 0).toFixed(2)));
  const counts = items.map((item) => item.count || 0);
  const maxVal = Math.max(...chances, 1);
  const dynamicHeight = Math.max(640, 220 + items.length * 60);

  const barValueLabelsPlugin = {
    id: "storeChanceLabels",
    afterDatasetsDraw(chart) {
      if (!skins.length) return;
      const { ctx } = chart;
      const meta = chart.getDatasetMeta(0);
      ctx.save();
      ctx.font = `700 25px ${fontFamily}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";

      meta.data.forEach((bar, idx) => {
        const pct = chances[idx].toFixed(2);
        const cnt = counts[idx];
        ctx.fillStyle = "#ffffff";
        ctx.fillText(`${pct}% (${cnt.toLocaleString("en-US")}x)`, bar.x + 16, bar.y);
      });
      ctx.restore();
    },
  };

  return renderChartToAttachment(
    {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Appearance Chance (%)",
            data: chances,
            backgroundColor: (ctx) => {
              const chartArea = ctx.chart.chartArea;
              if (!chartArea) return isRarest ? "#38bdf8" : "#ff4655";
              const grad = ctx.chart.ctx.createLinearGradient(
                chartArea.left,
                0,
                chartArea.right,
                0,
              );
              if (isRarest) {
                grad.addColorStop(0, "#38bdf8");
                grad.addColorStop(1, "#818cf8");
              } else {
                grad.addColorStop(0, "#ff4655");
                grad.addColorStop(1, "#ff7b86");
              }
              return grad;
            },
            borderRadius: 12,
            borderSkipped: false,
            barThickness: 34,
            minBarLength: 8,
          },
        ],
      },
      options: {
        indexAxis: "y",
        layout: {
          padding: { top: 32, right: 230, bottom: 30, left: 28 },
        },
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false },
          title: {
            display: true,
            text:
              title ||
              (isRarest
                ? `Lowest Chance Store Skins - ${tfLabel}`
                : `Best Chance Store Skins - ${tfLabel}`),
            align: "start",
            color: "#ffffff",
            font: { size: 38, weight: "700", family: fontFamily },
            padding: { bottom: 8 },
          },
          subtitle: {
            display: true,
            text:
              totalScans > 0
                ? `Observed across ${totalScans.toLocaleString("en-US")} ${sourceLabel}  •  Page ${page}/${totalPages}`
                : `Waiting for ${sourceLabel} scans to be collected`,
            align: "start",
            color: "#b5bac1",
            font: { size: 24, weight: "500", family: fontFamily },
            padding: { bottom: 22 },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            suggestedMax: maxVal * 1.2,
            grid: { color: "rgba(255, 255, 255, 0.07)" },
            border: { display: false },
            ticks: {
              color: "#b5bac1",
              font: { size: 22, family: fontFamily },
              callback: (v) => `${Number(v).toFixed(1)}%`,
              maxTicksLimit: 6,
            },
          },
          y: {
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: "#ffffff",
              font: { size: 26, weight: "600", family: fontFamily },
              padding: 14,
            },
          },
        },
      },
    },
    [barValueLabelsPlugin],
    dynamicHeight,
    fileName,
  );
}

module.exports = {
  generateCommandBarChart,
  generateLineAreaChart,
  generateStoreChanceBarChart,
};
