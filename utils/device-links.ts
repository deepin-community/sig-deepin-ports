import devicelistJson from "~/assets/devicelist.json";
import type { DeviceListFull } from "~/types/devicelist";

const devicelist = devicelistJson as DeviceListFull;

/**
 * Matrix device names are product names, while the image index groups images by
 * the device identifier used in the image filename. These aliases cover the
 * devices that have their own image group; everything else falls back to the
 * SOC group, and finally to the architecture page.
 */
const DEVICE_ALIASES: Record<string, string> = {
  "MilkV Mars": "milkv-mars",
  "LicheePi 4A": "lpi4a",
  RuyiBook: "rvbook",
  "DC ROMA": "romadc",
  "EIC7700 EVB": "eic7700evb",
  "Phytium Pi": "phytiumpi",
  "Radxa Dragon Q6A": "q6a",
};

const SOC_ALIASES: Record<string, string> = {
  "StarFive JH7110": "jh7110",
  "ESWIN EIC7700": "eic7700",
  "SOPHON SG2042": "sg2042",
  "SOPHON SG2044": "sg2044",
  TH1520: "th1520",
  "SpacemiT K1": "k1",
  "UltraRISC DP1000": "dp1000",
  QEMU: "generic",
  "Phytium E2000": "phytiumpi",
  "Dragonwing QCS6490": "q6a",
  "Snapdragon SC8280XP": "qcom",
  "RK3588(S)(J)": "rockchip",
  "RK3576(S)(J)": "rockchip",
  "Allwinner A733": "a733",
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Return the image-index device key for a matrix device, if one exists. */
export const imageDeviceFilter = (
  arch: string,
  soc: string,
  device: string,
): string => {
  const devices = devicelist[arch] || {};
  const candidates = [
    DEVICE_ALIASES[device],
    slugify(device),
    SOC_ALIASES[soc],
  ];

  return candidates.find((key) => key && devices[key]) || "";
};

/** Link from the support matrix to the matching image list filter. */
export const matrixDeviceHref = (
  arch: string,
  soc: string,
  device: string,
): string => {
  const filter = imageDeviceFilter(arch, soc, device);
  return `/images/${arch}${
    filter ? `?device=${encodeURIComponent(filter)}` : ""
  }`;
};

/** Link from a SOC card to the image group covering the whole SOC. */
export const matrixSocHref = (arch: string, soc: string): string => {
  const filter = imageDeviceFilter(arch, soc, "");
  return `/images/${arch}${
    filter ? `?device=${encodeURIComponent(filter)}` : ""
  }`;
};
