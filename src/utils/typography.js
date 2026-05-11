/**
 * Genre-based Typography System
 * Title fonts: Self-hosted via coverFonts.css (all 36)
 * Body fonts: From Fontsource (npm-based)
 */

// ============================
// TITLE FONTS (ALL 36)
// ============================
export const TITLE_FONTS = [
  "Beauty Magnolia",
  "Daily Vibes",
  "Frosted Breath",
  "Galilea Sans",
  "La Nuit Des Secrets",
  "Lovely Rose",
  "NCL Gasdrifo",
  "Rocky Block",
  "Shellan",
  "Squeaky",
  "Sugar Cake",
  "The Darling",
  "The Magic Castle",
  "Fairfax Station NF",
];

// ============================
// GENRE TYPOGRAPHY (BODY FONTS)
// ============================
export const GENRE_TYPOGRAPHY = {
  Fantasy: {
    bodyFonts: ["Libre Baskerville", "Crimson Pro"],
  },

  Adventure: {
    bodyFonts: ["Merriweather", "Libre Baskerville"],
  },

  Kids: {
    bodyFonts: ["Comic Neue", "Nunito"],
  },

  Family: {
    bodyFonts: ["Comic Neue", "Inter"],
  },

  Mystery: {
    bodyFonts: ["Merriweather", "Crimson Pro"],
  },

  Horror: {
    bodyFonts: ["Merriweather", "Crimson Pro"],
  },

  "Sci-Fi": {
    bodyFonts: ["Inter", "Source Sans 3"],
  },

  Romance: {
    bodyFonts: ["Libre Baskerville", "Crimson Pro"],
  },

  Marriage: {
    bodyFonts: ["Libre Baskerville", "Merriweather"],
  },

  Birthday: {
    bodyFonts: ["Inter", "Comic Neue"],
  },

  Housewarming: {
    bodyFonts: ["Merriweather", "Inter"],
  },

  "Corporate Promotion": {
    bodyFonts: ["Inter", "Source Sans 3"],
  },

  Default: {
    bodyFonts: ["Merriweather", "Libre Baskerville"],
  },
};

/**
 * Get primary body font for a genre
 * @param {string} genre - Genre name
 * @returns {string} Primary body font
 */
export const getPrimaryBodyFont = (genre) =>
  GENRE_TYPOGRAPHY[genre]?.bodyFonts[0] ||
  GENRE_TYPOGRAPHY.Default.bodyFonts[0];

/**
 * Get primary title font (first in list)
 * @returns {string} Primary title font
 */
export const getPrimaryTitleFont = () => TITLE_FONTS[0];
