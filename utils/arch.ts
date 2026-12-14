export const SUPPORTED_ARCHS = ["amd64", "arm64", "riscv64", "loong64"] as const;

export type SupportedArch = (typeof SUPPORTED_ARCHS)[number];

export const ARCH_LABELS: Record<SupportedArch, string> = {
  amd64: "AMD64",
  arm64: "ARM64",
  riscv64: "RISC-V",
  loong64: "LoongArch",
};

export const isSupportedArch = (value?: string): value is SupportedArch =>
  SUPPORTED_ARCHS.includes(value as SupportedArch);
