
import { PDFDocument, rgb } from "pdf-lib";
import { readFile, writeFile } from "node:fs/promises";

export interface InvoiceConfig {
  mode: "1" | "2" | "4";
  paperSize: "A4" | "A3" | "Letter";
  orientation: "portrait" | "landscape";
  margin: number; // mm
  border: boolean;
}

const PAPER_SIZES: Record<InvoiceConfig["paperSize"], [number, number]> = {
  A4: [595.28, 841.89],
  A3: [841.89, 1190.55],
  Letter: [612, 792],
};

// mm 转 PDF points
const mmToPt = (mm: number) => mm * 72 / 25.4;

// 合并 / 排版，返回构建好的 PDFDocument（不写盘）
async function buildMergedPdf(
  inputPaths: string[],
  config: InvoiceConfig,
): Promise<PDFDocument> {
  if (inputPaths.length === 0) {
    throw new Error("请至少选择一个 PDF 文件");
  }

  if (!["1", "2", "4"].includes(config.mode)) {
    throw new Error("不支持的排版模式");
  }

  if (config.margin < 0) {
    throw new Error("边距不能小于 0");
  }

  const output = await PDFDocument.create();

  // 读取所有发票
  const sources = await Promise.all(
    inputPaths.map(async (path) => {
      const bytes = await readFile(path);
      return PDFDocument.load(bytes);
    })
  );

  // 模式 1：直接合并，保留原始页面尺寸
  if (config.mode === "1") {
    for (const source of sources) {
      const pages = await output.copyPages(
        source,
        source.getPageIndices()
      );

      for (const page of pages) {
        output.addPage(page);
      }
    }

    return output;
  }

  // 模式 2 / 4：N-up 拼版
  const perPage = Number(config.mode);

  let [paperW, paperH] = PAPER_SIZES[config.paperSize];

  if (config.orientation === "landscape") {
    [paperW, paperH] = [paperH, paperW];
  }

  // 每个 PDF 必须只有一页
  const embeddedPages = [];

  for (const source of sources) {
    if (source.getPageCount() !== 1) {
      throw new Error(
        "每个发票 PDF 必须只有一页：" + source.getPageCount()
      );
    }

    const [embedded] = await output.embedPdf(
      await source.save()
    );

    embeddedPages.push(embedded);
  }

  // 2 合 1：根据纸张方向排列
  // 纵向：1 列 2 行
  // 横向：2 列 1 行
  // 4 合 1：2 列 2 行
  const cols = perPage === 4
    ? 2
    : config.orientation === "portrait" ? 1 : 2;

  const rows = perPage / cols;

  const margin = mmToPt(config.margin);
  const gap = margin;

  const cellW =
    (paperW - 2 * margin - (cols - 1) * gap) / cols;

  const cellH =
    (paperH - 2 * margin - (rows - 1) * gap) / rows;

  if (cellW <= 0 || cellH <= 0) {
    throw new Error("边距过大，无法完成排版");
  }

  // 逐页创建拼版 PDF
  for (let i = 0; i < embeddedPages.length; i += perPage) {
    const page = output.addPage([paperW, paperH]);

    for (let j = 0; j < perPage; j++) {
      const index = i + j;

      // 最后一页不足时留空
      if (index >= embeddedPages.length) break;

      const embedded = embeddedPages[index];

      const srcW = embedded.width;
      const srcH = embedded.height;

      // 等比例缩放，保证发票完整显示
      const scale = Math.min(
        cellW / srcW,
        cellH / srcH
      );

      const drawW = srcW * scale;
      const drawH = srcH * scale;

      const col = j % cols;
      const row = Math.floor(j / cols);

      // 计算当前格子坐标
      const cellX = margin + col * (cellW + gap);

      const cellY =
        paperH - margin - (row + 1) * cellH - row * gap;

      // 居中
      const x = cellX + (cellW - drawW) / 2;
      const y = cellY + (cellH - drawH) / 2;

      page.drawPage(embedded, {
        x,
        y,
        width: drawW,
        height: drawH,
      });

      // 可选边框
      if (config.border) {
        page.drawRectangle({
          x: cellX,
          y: cellY,
          width: cellW,
          height: cellH,
          borderColor: rgb(0.5, 0.5, 0.5),
          borderWidth: 0.5,
        });
      }
    }

    // 每页 2 张时，在两格之间画裁剪虚线
    if (perPage === 2) {
      page.drawLine({
        start: cols === 1
          ? { x: 0, y: paperH / 2 }
          : { x: paperW / 2, y: 0 },
        end: cols === 1
          ? { x: paperW, y: paperH / 2 }
          : { x: paperW / 2, y: paperH },
        thickness: 0.1,
        color: rgb(0.5, 0.5, 0.5),
        dashArray: [5, 10],
      });
    }
  }

  return output;
}

// 合并 / 排版并保存到磁盘
export async function processInvoices(
  inputPaths: string[],
  outputPath: string,
  config: InvoiceConfig,
): Promise<void> {
  const output = await buildMergedPdf(inputPaths, config);
  await writeFile(outputPath, await output.save());
}

// 合并 / 排版，返回 PDF 字节（不写盘，供预览）
export async function mergeInvoicesToBytes(
  inputPaths: string[],
  config: InvoiceConfig,
): Promise<Uint8Array> {
  const output = await buildMergedPdf(inputPaths, config);
  return output.save();
}
