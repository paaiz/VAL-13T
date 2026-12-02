const { createCanvas } = require("@napi-rs/canvas");
const { AttachmentBuilder } = require("discord.js");

const WIDTH = 840;
const HEIGHT = 340;
const FONT_FAMILY = "sans-serif";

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

function drawCardBase(ctx, title, subtitle) {
  ctx.fillStyle = "#1e1f22";
  drawRoundedRect(ctx, 0, 0, WIDTH, HEIGHT, 18);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 1, 1, WIDTH - 2, HEIGHT - 2, 18);
  ctx.stroke();

  // Header
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 20px ${FONT_FAMILY}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(title, 28, 38);

  if (subtitle) {
    ctx.fillStyle = "#949ba4";
    ctx.font = `500 13px ${FONT_FAMILY}`;
    ctx.fillText(subtitle, 28, 58);
  }
}

/**
 * Generates a horizontal bar chart for Top Commands.
 */
function generateCommandBarChart(topCommands = [], totalCmds = 0, tfLabel = "All Time") {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");

  drawCardBase(ctx, `Top Commands (${tfLabel})`, `Total executions: ${totalCmds.toLocaleString()}`);

  const items = topCommands.slice(0, 7);
  if (!items.length) {
    ctx.fillStyle = "#949ba4";
    ctx.font = `500 16px ${FONT_FAMILY}`;
    ctx.textAlign = "center";
    ctx.fillText("No command data recorded for this period yet.", WIDTH / 2, HEIGHT / 2 + 12);
    return new AttachmentBuilder(canvas.toBuffer("image/png"), { name: "analytics-chart.png" });
  }

  const maxCount = Math.max(...items.map((i) => i.count || 0), 1);
  const startY = 82;
  const rowGap = 35;
  const labelWidth = 175;
  const valueAreaWidth = 115;
  const barX = 28 + labelWidth;
  const maxBarWidth = WIDTH - barX - valueAreaWidth - 24;
  const barHeight = 20;

  items.forEach((item, idx) => {
    const y = startY + idx * rowGap;
    const count = item.count || 0;
    const pct = totalCmds > 0 ? ((count / totalCmds) * 100).toFixed(1) : "0.0";
    const barW = Math.max(8, Math.round((count / maxCount) * maxBarWidth));

    // Command name
    ctx.fillStyle = "#dbdee1";
    ctx.font = `600 14px ${FONT_FAMILY}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const name =
      item.command_name.length > 20 ? `${item.command_name.slice(0, 19)}…` : item.command_name;
    ctx.fillText(name, 28, y + barHeight / 2);

    // Track background
    ctx.fillStyle = "#2b2d31";
    drawRoundedRect(ctx, barX, y, maxBarWidth, barHeight, 6);
    ctx.fill();

    // Gradient bar fill
    const grad = ctx.createLinearGradient(barX, y, barX + barW, y);
    grad.addColorStop(0, "#ff4655");
    grad.addColorStop(1, "#ff7b86");
    ctx.fillStyle = grad;
    drawRoundedRect(ctx, barX, y, barW, barHeight, 6);
    ctx.fill();

    // Count + percentage on right
    ctx.fillStyle = "#ffffff";
    ctx.font = `600 13px ${FONT_FAMILY}`;
    ctx.textAlign = "right";
    ctx.fillText(`${count.toLocaleString()} (${pct}%)`, WIDTH - 26, y + barHeight / 2);
  });

  return new AttachmentBuilder(canvas.toBuffer("image/png"), { name: "analytics-chart.png" });
}

/**
 * Generates a smooth multi-series line + area chart.
 * series: Array<{ name: string, color: string, fill: string, values: number[] }>
 */
function generateLineAreaChart({ title, subtitle, labels = [], series = [] }) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");

  drawCardBase(ctx, title, subtitle);

  // Legend top-right
  let legendX = WIDTH - 28;
  ctx.font = `600 13px ${FONT_FAMILY}`;
  ctx.textBaseline = "middle";
  for (let i = series.length - 1; i >= 0; i--) {
    const s = series[i];
    const textW = ctx.measureText(s.name).width;
    ctx.fillStyle = "#dbdee1";
    ctx.textAlign = "right";
    ctx.fillText(s.name, legendX, 34);

    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(legendX - textW - 10, 34, 5, 0, Math.PI * 2);
    ctx.fill();

    legendX -= textW + 32;
  }

  const padLeft = 58;
  const padRight = 28;
  const padTop = 82;
  const padBottom = 42;
  const chartW = WIDTH - padLeft - padRight;
  const chartH = HEIGHT - padTop - padBottom;

  const allValues = series.flatMap((s) => s.values);
  const rawMax = Math.max(...allValues, 1);
  const maxVal = rawMax <= 5 ? 5 : Math.ceil(rawMax / 5) * 5;

  // Horizontal grid lines + Y-axis labels
  const gridSteps = 4;
  ctx.font = `500 12px ${FONT_FAMILY}`;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";

  for (let i = 0; i <= gridSteps; i++) {
    const ratio = i / gridSteps;
    const y = padTop + chartH - ratio * chartH;
    const val = Math.round(ratio * maxVal);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padLeft, y);
    ctx.lineTo(padLeft + chartW, y);
    ctx.stroke();

    ctx.fillStyle = "#949ba4";
    ctx.fillText(val.toLocaleString(), padLeft - 10, y);
  }

  const count = Math.max(labels.length, 2);
  const stepX = chartW / (count - 1);

  // X-axis labels (avoid crowding on 30d charts)
  const maxLabels = 7;
  const labelStride = Math.max(1, Math.ceil(labels.length / maxLabels));
  ctx.fillStyle = "#949ba4";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  labels.forEach((lbl, idx) => {
    if (idx % labelStride === 0 || idx === labels.length - 1) {
      const x = padLeft + idx * stepX;
      ctx.fillText(lbl, x, padTop + chartH + 12);
    }
  });

  // Draw each series
  for (const s of series) {
    if (!s.values.length) continue;

    const points = s.values.map((v, idx) => ({
      x: padLeft + idx * stepX,
      y: padTop + chartH - (Math.max(0, v) / maxVal) * chartH,
    }));

    // Area fill
    const areaGrad = ctx.createLinearGradient(0, padTop, 0, padTop + chartH);
    areaGrad.addColorStop(0, s.fill);
    areaGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.beginPath();
    ctx.moveTo(points[0].x, padTop + chartH);
    points.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(points[points.length - 1].x, padTop + chartH);
    ctx.closePath();
    ctx.fillStyle = areaGrad;
    ctx.fill();

    // Line stroke
    ctx.beginPath();
    points.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();

    // Data point dots (only if <= 14 points so 30d stays crisp)
    if (points.length <= 14) {
      for (const p of points) {
        ctx.fillStyle = "#1e1f22";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = s.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  return new AttachmentBuilder(canvas.toBuffer("image/png"), { name: "analytics-chart.png" });
}

module.exports = {
  generateCommandBarChart,
  generateLineAreaChart,
};
