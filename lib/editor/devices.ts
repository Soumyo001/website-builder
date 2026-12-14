export const DEVICE_MODES = ["desktop", "tablet", "mobile"] as const;

export type DeviceMode = (typeof DEVICE_MODES)[number];

/** Canvas width per device. `null` = fill the available editor width. */
export const DEVICE_CANVAS_WIDTH: Record<DeviceMode, number | null> = {
  desktop: null,
  tablet: 768,
  mobile: 390,
};

export const DEVICE_LABEL: Record<DeviceMode, string> = {
  desktop: "Desktop",
  tablet: "Tablet",
  mobile: "Mobile",
};