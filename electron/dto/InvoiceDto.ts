export interface InvoiceDto {
  mode: 1 | 2 | 4;
  paperSize: "A4" | "A3" | "Letter";
  orientation: "portrait" | "landscape"; //纵向 | 横向
  margin: number; // mm
  border: boolean;
}