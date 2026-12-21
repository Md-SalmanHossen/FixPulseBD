import { randomBytes } from "node:crypto";

function datePart(): string {
  return new Date().toISOString().slice(0, 10).replaceAll("-", "");
}

export function makeTrackingCode(): string {
  return `FPB-${datePart()}-${randomBytes(2).toString("hex").toUpperCase()}`;
}

export function makeInvoiceNumber(): string {
  return `INV-${datePart()}-${randomBytes(2).toString("hex").toUpperCase()}`;
}