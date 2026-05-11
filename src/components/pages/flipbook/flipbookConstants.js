import { TITLE_FONTS, getPrimaryBodyFont } from "../../../utils/typography";

// ============================
// DESIGN ENGINE - DEFAULT CONFIG
// ============================
export const createDefaultPageDesign = (genre) => {
  const bodyFont = getPrimaryBodyFont(genre);

  return Object.freeze({
    palette: {
      text: "#111827",
      panelBg: "none",
    },
    typography: {
      fontFamily: bodyFont,
      fontSize: 15,
      lineHeight: 1.65,
      letterSpacing: 0.02,
      titleFontFamily: TITLE_FONTS[0],
      titleLetterSpacing: 0.12,
      titleCurve: 0,
      titlePosition: "center",
    },
    alignment: {
      textAlign: "center",
      vertical: "center",
    },
    container: {
      widthPercent: 88,
      autoHeight: true,
      padding: 15,
      radius: 18,
    },
    placement: {
      x: 0.5,
      y: 0.3,
    },
  });
};

// Fallback default for cases where genre is not yet known
export const DEFAULT_PAGE_DESIGN = createDefaultPageDesign("Default");

// Back cover default — smaller fontSize to suit the single-page blurb layout
export const createDefaultBackCoverDesign = (genre) => {
  const bodyFont = getPrimaryBodyFont(genre);
  return Object.freeze({
    palette: {
      text: "#111827",
      panelBg: "none",
    },
    typography: {
      fontFamily: bodyFont,
      fontSize: 9,
      lineHeight: 1.65,
      letterSpacing: 0.02,
      titleFontFamily: TITLE_FONTS[0],
      titleLetterSpacing: 0.12,
      titleCurve: 0,
      titlePosition: "center",
    },
    alignment: {
      textAlign: "center",
      vertical: "center",
    },
    container: {
      widthPercent: 60,
      autoHeight: true,
      padding: 15,
      radius: 18,
    },
    placement: {
      x: 0.5,
      y: 0.3,
    },
  });
};
export const DEFAULT_BACK_COVER_DESIGN = createDefaultBackCoverDesign("Default");

// ============================
// FONT PRESETS (15+ OPTIONS)
// ============================
export const FONT_PRESETS = [
  { label: "Classic Serif", value: "Georgia, Merriweather, serif" },
  { label: "Elegant Serif", value: '"Playfair Display", serif' },
  // { label: "Luxury Serif", value: '"Cinzel", serif' },
  { label: "Storybook", value: '"Libre Baskerville", serif' },
  { label: "Modern Sans", value: '"Poppins", Inter, sans-serif' },
  { label: "Clean Sans", value: '"Montserrat", Inter, sans-serif' },
  // { label: "Bold Title", value: '"Oswald", sans-serif' },
  // { label: "Soft Rounded", value: '"Nunito", sans-serif' },
  // { label: "Playful", value: '"Comic Neue", cursive' },
  { label: "Handwritten", value: '"Caveat", cursive' },
  // { label: "Romantic", value: '"Great Vibes", cursive' },
  { label: "Fantasy", value: '"Cinzel Decorative", serif' },
  { label: "Sci-Fi", value: '"Orbitron", sans-serif' },
  { label: "Typewriter", value: '"Special Elite", monospace' },
  // { label: "Minimal Mono", value: '"JetBrains Mono", monospace' },
];

// ============================
// COVER TITLE FONTS
// ============================
export const getCoverTitleFontOptions = () => {
  return TITLE_FONTS.map(font => ({ label: font, value: font }));
};

// ============================
// HELPER: Strip HTML tags
// ============================
export const stripHtml = (html) => {
  if (!html) return "";
  return html.replace(/<[^>]+>/g, "").trim();
};

// ============================
// COVER PRESETS (4 STYLES)
// ============================
export const COVER_TITLE_SCALE = 4.2;

export const COVER_PRESETS = {
  fantasy: {
    typography: {
      titleFontFamily: 'Chanticleer Roman NF',
      fontSize: 18,
      titleLetterSpacing: 0.18,
      titleCurve: 16,
      titlePosition: "center",
    },
    palette: {
      text: "#f5e6c8",
      panelBg: "rgba(0,0,0,0.45)",
    },
  },

  minimal: {
    typography: {
      titleFontFamily: 'Fairfax Station NF',
      fontSize: 16,
      titleLetterSpacing: 0.04,
      titleCurve: 0,
      titlePosition: "center",
    },
    palette: {
      text: "#111827",
      panelBg: "rgba(255,255,255,0.85)",
    },
  },

  kids: {
    typography: {
      titleFontFamily: 'Clownie Zombies',
      fontSize: 18,
      titleLetterSpacing: 0.1,
      titleCurve: 22,
      titlePosition: "center",
    },
    palette: {
      text: "#ff6b6b",
      panelBg: "rgba(255,255,255,0.95)",
    },
  },

  scifi: {
    typography: {
      titleFontFamily: 'Troynex',
      fontSize: 16,
      titleLetterSpacing: 0.25,
      titleCurve: 6,
      titlePosition: "center",
    },
    palette: {
      text: "#38bdf8",
      panelBg: "rgba(2,6,23,0.75)",
    },
  },
};

// ============================
// TRANSLUCENT BAR PRESETS (GLASS EFFECT)
// ============================
export const TRANSLUCENT_BAR_PRESETS = [
  {
    label: "None",
    value: "none",
    preview: "transparent",
  },
  {
    label: "Light Glass",
    value:
      "linear-gradient(to bottom, rgba(255,255,255,0.05), rgba(255,255,255,0.25))",
    preview:
      "linear-gradient(to bottom, rgba(255,255,255,0.1), rgba(255,255,255,0.4))",
  },
  {
    label: "Dark Glass",
    value:
      "linear-gradient(to bottom, rgba(0,0,0,0.15), rgba(0,0,0,0.35))",
    preview:
      "linear-gradient(to bottom, rgba(0,0,0,0.25), rgba(0,0,0,0.6))",
  },
  {
    label: "Soft Blur",
    value:
      "linear-gradient(to bottom, rgba(31,31,29,0.08), rgba(31,31,29,0.22))",
    preview:
      "linear-gradient(to bottom, rgba(31,31,29,0.15), rgba(31,31,29,0.35))",
  },
];
