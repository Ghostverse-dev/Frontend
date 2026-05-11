/**
 * PAGE LAYOUT ENGINE
 * ==================
 * Single source of truth for text metrics, panel background, and padding
 * across story pages, back cover, and PDF rendering.
 * 
 * This ensures consistent behavior:
 * - Auto-height text containers
 * - Opacity-only background changes (never color shifts)
 * - Dynamic padding that scales with font size
 */

/**
 * Resolve body font size with orientation scaling
 * @param {number} baseSize - Base font size in px (from design.typography.fontSize)
 * @param {string} orientation - "Portrait" | "Landscape" | "Square"
 * @param {number} scale - User font size scale (1 = default, 1.2 = +20%, etc)
 * @returns {string} Final font size as "Xpx"
 */
export const resolveBodyFontSize = (baseSize, orientation = "Portrait", scale = 1) => {
  let size = baseSize;

  // Apply orientation multiplier
  if (orientation === "Portrait") size *= 0.9;
  if (orientation === "Landscape") size *= 1.1;
  if (orientation === "Square") size *= 1.0;

  // Apply user scale
  size *= scale;

  return `${Math.round(size * 100) / 100}px`;
};

/**
 * Parse font size string to numeric value
 * @param {string} fontSizeStr - Font size like "12px" or "14.5px"
 * @returns {number} Numeric value
 */
export const parseFontSize = (fontSizeStr) => {
  return parseFloat(fontSizeStr.replace("px", ""));
};

/**
 * Derive panel background opacity from font size
 * Larger font → more padding → slightly higher transparency
 * Color never changes, only opacity increases
 * @param {string} baseColorRgba - Base color like "rgba(255,255,255,1)" or "rgba(0,0,0,1)"
 * @param {number} fontSizePx - Current font size in pixels
 * @param {object} options - { baseOpacity: 0.22, maxOpacity: 0.4, minFontSize: 10 }
 * @returns {string} Updated rgba string with new opacity
 */
export const getPanelBackground = (
  baseColorRgba,
  fontSizePx,
  options = { baseOpacity: 0.22, maxOpacity: 0.4, minFontSize: 10 }
) => {
  const { baseOpacity, maxOpacity, minFontSize } = options;

  // Calculate opacity based on font size growth
  // Starts at baseOpacity, grows toward maxOpacity as font size increases
  const fontFactor = Math.min((fontSizePx - minFontSize) / (minFontSize + 10), 1);
  const newOpacity = Math.max(
    baseOpacity,
    baseOpacity + fontFactor * (maxOpacity - baseOpacity)
  );

  // Replace opacity in rgba string while keeping color unchanged
  const rgbaMatch = baseColorRgba.match(/rgba?\(([^)]+)\)/);
  if (!rgbaMatch) return baseColorRgba;

  const colorParts = rgbaMatch[1].split(",").slice(0, 3).join(",");
  return `rgba(${colorParts}, ${Math.round(newOpacity * 100) / 100})`;
};

/**
 * Calculate dynamic padding that scales with font size
 * As font size increases, padding increases to maintain visual balance
 * @param {number} basePadding - Base padding in px (from design.container.padding)
 * @param {number} fontSizePx - Current font size in pixels
 * @returns {number} Dynamic padding in px
 */
export const getDynamicPadding = (basePadding, fontSizePx) => {
  // Padding scales with font size: at least basePadding, up to ~1x font size
  return Math.max(basePadding, Math.round(fontSizePx * 1.1));
};

/**
 * Get container style for story/back-cover text
 * Respects autoHeight and never centers when auto-height
 * @param {object} design - Page design config
 * @param {number} fontSizePx - Current resolved font size
 * @returns {object} Container style object
 */
export const getContainerStyle = (design, fontSizePx) => {
  const isAuto = design.container.autoHeight;
  const dynamicPadding = getDynamicPadding(design.container.padding, fontSizePx);
  const backgroundColor = getPanelBackground(
    design.palette.panelBg,
    fontSizePx
  );

  return {
    width: `${design.container.widthPercent}%`,
    padding: `${dynamicPadding}px`,
    borderRadius: `${design.container.radius}px`,
    backgroundColor,
    // When autoHeight: use "auto" for height and "flex-start" for vertical alignment
    // Never center auto-height content (that's why back cover works)
    height: isAuto ? "auto" : "100%",
    alignSelf: isAuto ? "flex-start" : "center",
    boxSizing: "border-box",
    display: "block",
  };
};

/**
 * Get text style for story/back-cover content
 * @param {object} typography - Typography config
 * @param {object} alignment - Alignment config
 * @param {object} palette - Palette config
 * @param {string} resolvedFontSize - Font size like "14px"
 * @returns {object} Text style object
 */
export const getTextStyle = (
  typography,
  alignment,
  palette,
  resolvedFontSize
) => {
  return {
    fontFamily: typography.fontFamily,
    fontSize: resolvedFontSize,
    lineHeight: typography.lineHeight,
    letterSpacing: `${typography.letterSpacing}em`,
    color: palette.text,
    textAlign: alignment.textAlign,
    textJustify: "inter-word",
    margin: 0,
  };
};

/**
 * Vertical positioning helper (used for text container placement)
 * @param {string} alignment - "top" | "center" | "bottom"
 * @param {number} placementY - Y position 0-1
 * @returns {string} CSS top value
 */
export const getVerticalTop = (alignment, placementY = 0.3) => {
  if (alignment === "top") return "15%";
  if (alignment === "bottom") return "85%";
  if (alignment === "center") return "50%";
  return `${placementY * 100}%`;
};

/**
 * Clamp placement value to safe margins (prevent off-screen text)
 * @param {number} value - Placement value 0-1
 * @param {number} min - Minimum safe value
 * @param {number} max - Maximum safe value
 * @returns {number} Clamped value
 */
export const clampPlacementY = (value, min = 0.15, max = 0.85) => {
  return Math.min(max, Math.max(min, value));
};

/**
 * Validate and normalize design config
 * Ensures all required fields exist
 * @param {object} design - Design config to validate
 * @returns {object} Normalized design
 */
export const normalizeDesign = (design) => {
  return {
    palette: design.palette || { text: "#111827", panelBg: "rgba(255, 255, 255, 0.26)" },
    typography: design.typography || { 
      fontFamily: "Georgia, serif",
      fontSize: 12,
      lineHeight: 1.65,
      letterSpacing: 0.02,
    },
    alignment: design.alignment || { 
      textAlign: "justify",
      vertical: "center",
    },
    container: design.container || { 
      widthPercent: 88,
      autoHeight: true,
      padding: 15,
      radius: 18,
    },
    placement: design.placement || { 
      x: 0.5,
      y: 0.3,
    },
  };
};
