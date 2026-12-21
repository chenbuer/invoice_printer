import { InvoiceDto } from "../dto/InvoiceDto";


// 定义纸张大小
export const PAPER_SIZES: Record<InvoiceDto["paperSize"], [number, number]> = {
  A4: [595.28, 841.89],
  A3: [841.89, 1190.55],
  Letter: [612, 792],
};