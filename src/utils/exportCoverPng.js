import { toPng as _toPng } from 'html-to-image';

/**
 * Font-file mapping — matches @font-face declarations in fonts.css
 * Keys are the font-family names, values are the relative import paths
 * from src/assets/fonts/
 */
const FONT_FILE_MAP = {
  "Beauty Magnolia": { path: "beauty_magnolia/Beauty Magnolia.otf", format: "opentype" },
  "Daily Vibes": { path: "daily_vibes/Daily Vibes.otf", format: "opentype" },
  "Frosted Breath": { path: "frosted_breath/Frosted Breath.ttf", format: "truetype" },
  "Galilea Sans": { path: "galilea_sans/GalileaSansBoldItalic_PERSONAL_USE_ONLY.otf", format: "opentype" },
  "La Nuit Des Secrets": { path: "la_nuit_des_secrets/La Nuit des Secrets.ttf", format: "truetype" },
  "Lovely Rose": { path: "lovely_rose/Lovely Rose.otf", format: "opentype" },
  "NCL Gasdrifo": { path: "ncl_gasdrifo/NCLGasdrifo-Regular.ttf", format: "truetype" },
  "Rocky Block": { path: "rocky_block/Rocky Block.otf", format: "opentype" },
  "Shellan": { path: "shellan/Shellan PERSONAL USE ONLY!.ttf", format: "truetype" },
  "Squeaky": { path: "squeaky/Squeaky_PERSONAL_USE_ONLY.otf", format: "opentype" },
  "Sugar Cake": { path: "sugar_cake/Sugar Cake.otf", format: "opentype" },
  "The Darling": { path: "the_darling/The Darling.otf", format: "opentype" },
  "The Magic Castle": { path: "the_magic_castle/The Magic Castle.ttf", format: "truetype" },
};

/**
 * Build an inline @font-face CSS string with the font data base64-encoded.
 * This lets html-to-image embed the font directly into the serialized SVG
 * so custom fonts render correctly in the rasterized PNG.
 *
 * @param {string} fontFamily - e.g. "Sugar Cake"
 * @returns {Promise<string>} @font-face CSS or empty string on failure
 */
async function buildFontEmbedCSS(fontFamily) {
  if (!fontFamily) return '';

  const entry = FONT_FILE_MAP[fontFamily];
  if (!entry) {
    console.warn(`[buildFontEmbedCSS] No mapping for font "${fontFamily}", skipping embed`);
    return '';
  }

  try {
    // Vite serves assets from /src/assets/... during dev and resolves them at
    // build time. We use a dynamic import with ?url to get the resolved URL.
    // Fallback: construct the dev-server path manually.
    const fontUrl = `/src/assets/fonts/${entry.path}`;

    const response = await fetch(fontUrl);
    if (!response.ok) {
      console.warn(`[buildFontEmbedCSS] Failed to fetch font: ${response.status}`);
      return '';
    }

    const buffer = await response.arrayBuffer();
    const base64 = btoa(
      new Uint8Array(buffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
    );

    const mimeType = entry.format === 'truetype' ? 'font/ttf' : 'font/otf';

    const css = `
@font-face {
  font-family: "${fontFamily}";
  src: url("data:${mimeType};base64,${base64}") format("${entry.format}");
  font-display: swap;
}
`;
    // console.log(`[buildFontEmbedCSS] ✓ Embedded "${fontFamily}" (${Math.round(base64.length / 1024)} KB base64)`);
    return css;
  } catch (error) {
    console.error(`[buildFontEmbedCSS] ✗ Error embedding font "${fontFamily}":`, error);
    return '';
  }
}

/**
 * Export SVG cover title as PNG with error handling and font embedding
 * @param {React.RefObject} svgRef - Reference to SVG element
 * @param {string} [fontFamily] - The custom font family used for the title
 * @returns {Promise<string|null>} Base64 PNG data URL or null on failure
 */
export const exportCoverTitlePng = async (svgRef, fontFamily) => {
  // console.log('[exportCoverTitlePng] Starting PNG export...');

  if (!svgRef || !svgRef.current) {
    console.error('[exportCoverTitlePng] ✗ SVG reference is not available');
    return null;
  }

  try {
    // Prefer direct import if available (bundlers) but fall back to dynamic import if needed
    let toPng = _toPng;
    if (!toPng) {
      const lib = await import('html-to-image');
      toPng = lib.toPng || (lib.default && lib.default.toPng);
    }

    if (!toPng) {
      throw new Error('html-to-image toPng function not found');
    }

    // Build inline @font-face CSS so the custom font is embedded in the PNG
    const fontEmbedCSS = await buildFontEmbedCSS(fontFamily);

    // console.log('[exportCoverTitlePng] SVG element found, converting to PNG...');

    const options = {
      pixelRatio: 3,
      backgroundColor: null, // keep transparency
      cacheBust: true,
      quality: 1.0,
    };

    // Only pass fontEmbedCSS when we have actual font data to embed
    if (fontEmbedCSS) {
      options.fontEmbedCSS = fontEmbedCSS;
    }

    const dataUrl = await toPng(svgRef.current, options);

    // console.log('[exportCoverTitlePng] ✓ PNG export successful');
    // console.log('[exportCoverTitlePng] PNG size:', Math.round((dataUrl?.length || 0) / 1024), 'KB');

    return dataUrl;
  } catch (error) {
    console.error('[exportCoverTitlePng] ✗ Failed to export PNG:', error);
    return null;
  }
};

export default exportCoverTitlePng;
