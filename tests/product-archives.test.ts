import { describe, expect, it } from "vitest";
import { detectProductArchiveFormat, getProductArchiveModels } from "@/lib/product-archives";

describe("product archive mapping", () => {
  it("maps a shared L-series archive to every listed model", () => {
    expect(getProductArchiveModels("Epson-L130-220-310-360-365-Resetter.zip", "L130")).toEqual([
      "L130",
      "L220",
      "L310",
      "L360",
      "L365",
    ]);
  });

  it("maps the renamed L3315 archive to its exact catalog models", () => {
    expect(getProductArchiveModels("Epson-L3110-L3111-L3315-Resetter.zip", "L3110")).toEqual([
      "L3110",
      "L3111",
      "L3315",
    ]);
  });

  it("maps the password-labelled L3110/L3111 archive without using its password in the mapping", () => {
    expect(getProductArchiveModels("Epson L3110-L3111 Resetter [Password - EXAMPLE].zip", "L3110")).toEqual([
      "L3110",
      "L3111",
    ]);
  });

  it("maps the TX550W/SX510W RAR to both models", () => {
    expect(getProductArchiveModels("EPSON Adjustment Program Waste Ink Reset TX550W SX510W.rar", "TX550W")).toEqual([
      "TX550W",
      "SX510W",
    ]);
  });

  it("matches supplied paths case-insensitively and leaves unknown files assigned to one selected model", () => {
    expect(getProductArchiveModels("D:\\Softs\\Epson Resetters\\EPSON-L200-RESETTER.ZIP", "L130")).toEqual(["L200"]);
    expect(getProductArchiveModels("custom-file.zip", "PX660")).toEqual(["PX660"]);
  });
});

describe("product archive format detection", () => {
  it("accepts ZIP signatures only with a ZIP extension", () => {
    expect(detectProductArchiveFormat("program.zip", Uint8Array.from([0x50, 0x4b, 0x03, 0x04]))).toBe("zip");
    expect(detectProductArchiveFormat("program.rar", Uint8Array.from([0x50, 0x4b, 0x03, 0x04]))).toBeNull();
  });

  it("accepts RAR4 and RAR5 signatures only with a RAR extension", () => {
    expect(detectProductArchiveFormat("program.rar", Uint8Array.from([0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x00, 0x00]))).toBe("rar");
    expect(detectProductArchiveFormat("program.rar", Uint8Array.from([0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x01, 0x00]))).toBe("rar");
    expect(detectProductArchiveFormat("program.zip", Uint8Array.from([0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x00, 0x00]))).toBeNull();
  });

  it("rejects unknown extensions and malformed archive signatures", () => {
    expect(detectProductArchiveFormat("program.7z", Uint8Array.from([0x50, 0x4b, 0x03, 0x04]))).toBeNull();
    expect(detectProductArchiveFormat("program.zip", Uint8Array.from([0x50, 0x4b, 0x00, 0x00]))).toBeNull();
  });
});
