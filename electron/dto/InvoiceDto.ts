export interface InvoiceDto {
  perPage: 1 | 2 | 4;
  paperType: "A4" | "A3" | "Letter";
  orientation: "portrait" | "landscape"; //纵向 | 横向
  margin: number; // mm
  border: boolean;
}