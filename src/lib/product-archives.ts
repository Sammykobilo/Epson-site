const sharedArchiveModels: Record<string, readonly string[]> = {
  "epson-l130-220-310-360-365-resetter.zip": ["L130", "L220", "L310", "L360", "L365"],
  "epson-l200-resetter.zip": ["L200"],
  "epson-l3110-l3111-l3315-resetter.zip": ["L3110", "L3111", "L3315"],
  "epson l3110-l3111 resetter.zip": ["L3110", "L3111"],
  "epson adjustment program waste ink reset tx550w sx510w.rar": ["TX550W", "SX510W"],
};

export type ProductArchiveFormat = "zip" | "rar";

export function getProductArchiveModels(fileName: string, selectedModel: string): readonly string[] {
  const baseName = (fileName.split(/[\\/]/).pop() ?? fileName)
    .replace(/\s*\[[^\]]*password[^\]]*\]/i, "")
    .toLowerCase();
  return sharedArchiveModels[baseName] ?? [selectedModel];
}

export function detectProductArchiveFormat(fileName: string, header: Uint8Array): ProductArchiveFormat | null {
  const extension = fileName.split(".").pop()?.toLowerCase();
  if (extension === "zip" && header[0] === 0x50 && header[1] === 0x4b && [0x03, 0x05, 0x07].includes(header[2])) {
    return "zip";
  }
  const rar4Signature = [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x00];
  const rar5Signature = [...rar4Signature.slice(0, 6), 0x01, 0x00];
  const matches = (signature: number[]) =>
    header.length >= signature.length && signature.every((byte, index) => header[index] === byte);
  if (extension === "rar" && (matches(rar4Signature) || matches(rar5Signature))) return "rar";
  return null;
}
