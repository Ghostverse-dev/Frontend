import { useState, useEffect, useRef, useCallback } from "react";
import { ChevronLeft, ChevronRight, Volume2, VolumeX, Loader } from "lucide-react";
import { useParams } from "react-router-dom";
import { decryptId } from '../../utils/cryptoHelpers';
import axios from "axios";
import api from "../../services/axiosInstance";
import logo from "../../assets/images/Ghostlogo1.png";
import "../../styles/story-content.css";
import { TITLE_FONTS, getPrimaryBodyFont } from "../../utils/typography";
import SecurityGateOverlay from "../helperComponents/SharedBookSecurity/SecurityGateOverlay";

const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || "https://api.ghostverse.ai";

const GENRE_MUSIC_MAP = {
  "Fantasy": "/audio/fantasy.mp3",
  "Adventure": "/audio/adventure.mp3",
  "Family": "/audio/family.mp3",
  "Mystery": "/audio/mystery.mp3",
  "Housewarming": "/audio/housewarming.mp3",
  "Corporate Promotion": "/audio/corporate-promotion.mp3",
  "Marriage": "/audio/marriage.mp3",
  "Baby Shower": "/audio/baby-shower.mp3",
  "Birthday": "/audio/birthday.mp3",
  "Sci-Fi": "/audio/sci-fi.mp3",
};

const DEFAULT_MUSIC = "/audio/default.mp3";

// ─────────────────────────────────────────────
// DESIGN ENGINE — matches FlipBook.jsx
// ─────────────────────────────────────────────
const createDefaultPageDesign = (genre) => {
  const bodyFont = getPrimaryBodyFont(genre);
  return Object.freeze({
    palette: {
      text: "#111827",
      panelBg: "rgba(255, 255, 255, 0.15)",
    },
    typography: {
      fontFamily: bodyFont,
      fontSize: 12,
      lineHeight: 1.65,
      letterSpacing: 0.02,
      titleFontFamily: TITLE_FONTS[0],
      titleLetterSpacing: 0.12,
      titleCurve: 0,
      titlePosition: "center",
    },
    alignment: {
      textAlign: "justify",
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

const resolveDesign = (storedDesign, genre = "Default") => {
  const genreDefault = createDefaultPageDesign(genre);
  return storedDesign
    ? structuredClone({ ...genreDefault, ...storedDesign })
    : structuredClone(genreDefault);
};

// ─────────────────────────────────────────────
// DIMENSION CONFIG PER ORIENTATION
// ─────────────────────────────────────────────
const DIMENSIONS = {
  Portrait: { w: 270, h: 390, fontSize: "8.5px", titleSize: "20px" },
  Landscape: { w: 550, h: 400, fontSize: "11px", titleSize: "26px" },
  Square: { w: 340, h: 340, fontSize: "10px", titleSize: "22px" },
};

// ─────────────────────────────────────────────
// PAGE-TURN AUDIO
// ───────────────────────────────────────────── 
const playPageTurnSound = () => {
  try {
    const audio = new Audio("/audio/page-flip.mp3");
    // ===========TO BE REMOVED====================================================================================
    // const audio = new Audio("/audio/Faa.mpeg");
    // ============================================================================================================
    audio.volume = 1;
    audio.play().catch(e => console.warn("Audio play blocked", e));
  } catch (error) {
    console.warn("Failed to play page turn sound", error);
  }
};

// ─────────────────────────────────────────────
// COVER PAGE
// ─────────────────────────────────────────────
const CoverPage = ({ story, dim }) => (
  <div className="w-full h-full relative overflow-hidden">
    <img
      src={story.coverImage.s3Url}
      className="absolute inset-0 w-full h-full object-cover"
      alt="Cover"
      draggable={false}
    />
    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
    <div className="absolute bottom-0 left-0 right-0 p-4 text-center">
      <p className="text-white/60 text-[9px] mt-1 uppercase tracking-widest">
        {story.genre}
      </p>
    </div>
  </div>
);

// ─────────────────────────────────────────────
// BLANK INSIDE PAGE (linen texture feel)
// ─────────────────────────────────────────────
const BlankPage = ({ side }) => (
  <div
    className="w-full h-full flex items-center justify-center"
    style={{
      background:
        side === "left"
          ? "linear-gradient(to right, #e8ddd0, #f0e8dc)"
          : "linear-gradient(to left, #e8ddd0, #f0e8dc)",
    }}
  >
    {/* <BookOpen size={32} style={{ color: "rgba(0,0,0,0.08)" }} /> */}
    <img src={logo} alt="logo" className="w-10 h-10" />
  </div>
);

// ─────────────────────────────────────────────
// BACK COVER PAGE
// ─────────────────────────────────────────────
const BackCoverPage = ({ story, dim }) => (
  <div className="w-full h-full relative overflow-hidden">
    <img
      src={story.backCoverImage.s3Url}
      className="absolute inset-0 w-full h-full object-cover"
      alt="Back Cover"
      draggable={false}
    />
    <div className="absolute inset-0 bg-black/50" />
    {/* COMMENTED OUT — blurb disabled
    <div className="absolute inset-0 flex items-center justify-center p-5">
      <div
        className="rounded-xl p-4 text-center"
        style={{
          background: "rgba(255,255,255,0.10)",
          backdropFilter: "blur(10px)",
          border: "1px solid rgba(255,255,255,0.15)",
        }}
      >
        <p
          className="text-white/90 leading-relaxed text-justify"
          style={{ fontSize: dim.fontSize, fontFamily: "Georgia, serif" }}
        >
          {story.backCoverBlurb}
        </p>
      </div>
    </div>
    */}
  </div>
);

// ─────────────────────────────────────────────
// STORY SPREAD HALF (image side or text side)
// Now uses the resolved design from DB (same as FlipBook.jsx)
// ─────────────────────────────────────────────
const SpreadHalf = ({ characterUrl, backgroundUrl, text, html, isImageSide, dim, design }) => {
  if (isImageSide) {
    return (
      <div className="w-full h-full relative overflow-hidden">
        <img
          src={characterUrl}
          className="absolute inset-0 w-full h-full object-cover"
          alt="Character"
          draggable={false}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(to right, transparent 80%, rgba(0,0,0,0.18) 100%)",
          }}
        />
      </div>
    );
  }

  // Use design from DB (resolved with genre defaults)
  const d = design;

  // Helper: Calculate vertical position
  const getVerticalTop = (alignment, placementY) => {
    if (alignment === "top") return "15%";
    if (alignment === "bottom") return "85%";
    if (alignment === "center") return "50%";
    return `${placementY * 100}%`;
  };

  // Helper: Dynamic width adjustment based on text length
  const getDynamicWidthPercent = (text, baseWidth = 88) => {
    if (!text) return baseWidth;
    const length = text.length;
    if (length < 40) return Math.min(baseWidth, 45);
    if (length < 80) return Math.min(baseWidth, 55);
    if (length < 150) return Math.min(baseWidth, 65);
    if (length < 300) return Math.min(baseWidth, 75);
    return baseWidth;
  };

  const textContent = html || text || "";
  const dynamicWidth = getDynamicWidthPercent(textContent, d.container.widthPercent);
  const hasGlassEffect = d.palette.panelBg !== "none";

  return (
    <div className="w-full h-full relative overflow-hidden">
      <img
        src={backgroundUrl}
        className="absolute inset-0 w-full h-full object-cover"
        alt="Background"
        draggable={false}
      />
      <div className="absolute inset-0 flex items-center justify-center px-6 py-6">
        <div
          className="absolute"
          style={{
            background: d.palette.panelBg === "none" ? "transparent" : d.palette.panelBg,
            padding: `${d.container.padding}px`,
            width: `${dynamicWidth}%`,
            height: d.container.autoHeight ? "auto" : undefined,
            minHeight: d.container.autoHeight ? undefined : `${d.container.minHeightPercent}%`,
            borderRadius: `${d.container.radius}px`,
            left: `${d.placement.x * 100}%`,
            top: getVerticalTop(d.alignment.vertical, d.placement.y),
            transform: "translate(-50%, -50%)",
            boxSizing: "border-box",
            ...(hasGlassEffect && {
              backdropFilter: "blur(8px)",
              WebkitBackdropFilter: "blur(8px)",
              border: "1px solid rgba(255,255,255,0.15)",
            }),
          }}
        >
          {html ? (
            <div
              className="story-html-content"
              style={{
                fontFamily: d.typography.fontFamily,
                fontSize: `${d.typography.fontSize}px`,
                lineHeight: d.typography.lineHeight,
                letterSpacing: `${d.typography.letterSpacing}em`,
                color: d.palette.text,
                textAlign: d.alignment.textAlign,
              }}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <p
              style={{
                fontFamily: d.typography.fontFamily,
                fontSize: `${d.typography.fontSize}px`,
                lineHeight: d.typography.lineHeight,
                letterSpacing: `${d.typography.letterSpacing}em`,
                color: d.palette.text,
                textAlign: d.alignment.textAlign,
                margin: 0,
              }}
            >
              {text}
            </p>
          )}
        </div>
      </div>
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(to left, transparent 80%, rgba(0,0,0,0.18) 100%)",
        }}
      />
    </div>
  );
};

// ─────────────────────────────────────────────
// BOOK SPINE (center shadow strip with stacked-pages texture)
// ─────────────────────────────────────────────
const Spine = () => (
  <div
    className="absolute top-0 bottom-0 z-20 pointer-events-none"
    style={{
      left: "50%",
      transform: "translateX(-50%)",
      width: "26px",
    }}
  >
    {/* Main spine shadow */}
    <div
      style={{
        position: "absolute",
        inset: 0,
        background:
          "linear-gradient(to right, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.6) 20%, rgba(0,0,0,0.75) 50%, rgba(0,0,0,0.6) 80%, rgba(0,0,0,0.35) 100%)",
      }}
    />
    {/* Center fold crease highlight */}
    <div
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        left: "50%",
        transform: "translateX(-50%)",
        width: "2px",
        background:
          "linear-gradient(to bottom, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.12) 50%, rgba(255,255,255,0.06) 100%)",
      }}
    />
  </div>
);

// ─────────────────────────────────────────────
// PAGE-EDGE TEXTURE (visible stacked pages on the right)
// ─────────────────────────────────────────────
const PageEdges = ({ side, height }) => (
  <div
    className="absolute top-0 bottom-0 z-10 pointer-events-none"
    style={{
      [side]: side === "right" ? "-5px" : "-5px",
      width: "6px",
      height,
      background:
        "repeating-linear-gradient(to bottom, #e8e0d4 0px, #ddd5c8 1px, #f0e8dc 1px, #ece4d6 2px)",
      borderRadius: side === "right" ? "0 2px 2px 0" : "2px 0 0 2px",
      boxShadow:
        side === "right"
          ? "1px 0 3px rgba(0,0,0,0.2)"
          : "-1px 0 3px rgba(0,0,0,0.2)",
    }}
  />
);

// ─────────────────────────────────────────────
// FLIP ANIMATION DURATION
// ─────────────────────────────────────────────
const FLIP_DURATION_MS = 700;
const FLIP_DURATION_S = FLIP_DURATION_MS / 1000;

// ─────────────────────────────────────────────
// 3D PAGE FLIP LAYER — realistic fold with crease, lift & curl
// ─────────────────────────────────────────────
const FlipLayer = ({ direction, active, leavingContent, arrivingContent, pageW, pageH }) => {
  if (!active) return null;

  const isForward = direction === "forward";

  return (
    <div
      className="absolute top-0 z-30 pointer-events-none"
      style={{
        width: pageW,
        height: pageH,
        left: isForward ? pageW : 0,
        perspective: "1400px",
        perspectiveOrigin: isForward ? "left center" : "right center",
      }}
    >
      {/* The rotating page — lifts off surface via translateZ in keyframes */}
      <div
        style={{
          width: "100%",
          height: "100%",
          position: "relative",
          transformStyle: "preserve-3d",
          transformOrigin: isForward ? "left center" : "right center",
          animation: isForward
            ? `flipForward ${FLIP_DURATION_S}s cubic-bezier(0.22, 0.61, 0.36, 1) forwards`
            : `flipBack ${FLIP_DURATION_S}s cubic-bezier(0.22, 0.61, 0.36, 1) forwards`,
        }}
      >
        {/* ── FRONT FACE — the page that is leaving ── */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            overflow: "hidden",
            borderRadius: isForward ? "0 4px 4px 0" : "4px 0 0 4px",
          }}
        >
          {leavingContent}

          {/* Angled fold shadow — simulates curved paper surface */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              animation: isForward
                ? `foldShadowFwd ${FLIP_DURATION_S}s ease-in-out forwards`
                : `foldShadowBack ${FLIP_DURATION_S}s ease-in-out forwards`,
            }}
          />

          {/* Fold crease line — sweeps across the page like a real bend */}
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              width: "3px",
              background:
                "linear-gradient(to bottom, transparent 3%, rgba(0,0,0,0.25) 15%, rgba(0,0,0,0.45) 50%, rgba(0,0,0,0.25) 85%, transparent 97%)",
              boxShadow: isForward
                ? "2px 0 6px rgba(0,0,0,0.15), -1px 0 3px rgba(0,0,0,0.1)"
                : "-2px 0 6px rgba(0,0,0,0.15), 1px 0 3px rgba(0,0,0,0.1)",
              animation: isForward
                ? `foldCreaseFwd ${FLIP_DURATION_S}s ease-in-out forwards`
                : `foldCreaseBack ${FLIP_DURATION_S}s ease-in-out forwards`,
            }}
          />

          {/* Fold highlight — light catching the raised paper edge */}
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              width: "6px",
              background:
                "linear-gradient(to bottom, transparent 5%, rgba(255,255,255,0.22) 20%, rgba(255,255,255,0.35) 50%, rgba(255,255,255,0.22) 80%, transparent 95%)",
              animation: isForward
                ? `foldHighlightFwd ${FLIP_DURATION_S}s ease-in-out forwards`
                : `foldHighlightBack ${FLIP_DURATION_S}s ease-in-out forwards`,
            }}
          />

          {/* Paper thickness edge */}
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              [isForward ? "left" : "right"]: "-1px",
              width: "2px",
              background: "linear-gradient(to bottom, #d4cdc0 0%, #c8c0b2 50%, #d4cdc0 100%)",
              opacity: 0,
              animation: `pageEdgeAppear ${FLIP_DURATION_S}s ease forwards`,
            }}
          />
        </div>

        {/* ── BACK FACE — the arriving content ── */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
            overflow: "hidden",
            borderRadius: isForward ? "4px 0 0 4px" : "0 4px 4px 0",
          }}
        >
          {arrivingContent}

          {/* Paper back tint — fades as page settles */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(245,240,230,0.15)",
              animation: `paperTintFade ${FLIP_DURATION_S}s ease-out forwards`,
            }}
          />

          {/* Edge shadow on back face */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: isForward
                ? "linear-gradient(to right, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0.08) 12%, transparent 40%)"
                : "linear-gradient(to left, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0.08) 12%, transparent 40%)",
              animation: `backShadowFade ${FLIP_DURATION_S}s ease-out forwards`,
            }}
          />
        </div>
      </div>

      {/* ── CAST SHADOW — shadow on the underlying page ── */}
      <div
        style={{
          position: "absolute",
          top: "3%",
          bottom: "3%",
          [isForward ? "left" : "right"]: 0,
          width: "55%",
          background: isForward
            ? "linear-gradient(to right, rgba(0,0,0,0.30), transparent)"
            : "linear-gradient(to left, rgba(0,0,0,0.30), transparent)",
          filter: "blur(10px)",
          opacity: 0,
          animation: `castShadow ${FLIP_DURATION_S}s ease-in-out forwards`,
          zIndex: -1,
        }}
      />
    </div>
  );
};

// ─────────────────────────────────────────────
// MAIN FLIPBOOK COMPONENT
// Props:
//   storyData  — real API data shape: { story, pages }
//                If omitted, falls back to mock data
//   dataOrientation — "Portrait" | "Landscape" | "Square"
//                     Used only when storyData is not provided (mock mode)
// ─────────────────────────────────────────────
export default function SharedBook({ storyData: propStoryData, dataOrientation = "Landscape" }) {
  const { storyId: encryptedStoryId } = useParams();
  const storyId = encryptedStoryId ? decryptId(encryptedStoryId) : undefined;
  const [fetchedData, setFetchedData] = useState(null);
  const [loading, setLoading] = useState(!propStoryData);
  const [error, setError] = useState(null);

  const [spreadIndex, setSpreadIndex] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipDirection, setFlipDirection] = useState("forward");
  const [prevSpreadIndex, setPrevSpreadIndex] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [scale, setScale] = useState(1);

  // Security gate state
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [hasPassword, setHasPassword] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [verifying, setVerifying] = useState(false);

  const audioCtxRef = useRef(null);
  const wrapperRef = useRef(null);
  const musicRef = useRef(null);
  const hasUserInteracted = useRef(false);



  // Fetch story data from API if not provided as prop
  useEffect(() => {
    if (propStoryData) return; // skip fetch when data is passed via props
    if (!storyId) {
      setError("No story ID provided.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    const fetchStory = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await api.get(`/api/v1/story/sharing-story/${storyId}`);
        if (!cancelled) {
          setFetchedData(res.data.data); // { story, pages, hasPassword }
          const storyHasPassword = !!res.data.data.hasPassword;
          setHasPassword(storyHasPassword);
          // If no password, auto-unlock
          if (!storyHasPassword) {
            setIsUnlocked(true);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Failed to load story.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchStory();
    return () => { cancelled = true; };
  }, [storyId, propStoryData]);

  // Use prop data first, then fetched data
  const storyData = propStoryData ?? fetchedData;

  // Orientation is always driven by the story data — never user-controlled
  const orientation = storyData?.story?.orientation ?? dataOrientation;
  const dim = DIMENSIONS[orientation] ?? DIMENSIONS["Landscape"];
  const title = storyData?.story?.title;
  const author = storyData?.story?.user?.name;
  const genres = storyData?.story?.genres ?? [];




  // ─────────────────────────────────────────────
  // BACKGROUND MUSIC HANDLER
  // ─────────────────────────────────────────────
  useEffect(() => {
    if (!storyData?.story?.genres?.length) return;

    const genres = storyData.story.genres;

    let selectedMusic = GENRE_MUSIC_MAP[genres[0]];

    if (!selectedMusic && genres[1]) {
      selectedMusic = GENRE_MUSIC_MAP[genres[1]];
    }

    if (!selectedMusic) {
      selectedMusic = DEFAULT_MUSIC;
    }

    if (musicRef.current) {
      musicRef.current.pause();
    }

    const audio = new Audio(selectedMusic);
    audio.loop = true;
    audio.volume = 0.5;

    musicRef.current = audio;

    if (musicEnabled && hasUserInteracted.current) {
      audio.play().catch(() => { });
    }
    return () => {
      audio.pause();
    };
  }, [storyData, musicEnabled]);






  // ── Responsive scale ──
  useEffect(() => {
    const recalc = () => {
      if (!wrapperRef.current) return;
      const spreadW = dim.w * 2 + 22;
      const spreadH = dim.h + 48;
      const isMobile = window.innerWidth < 768;
      // Increase subtraction to account for container padding and give a visual margin
      const availW = wrapperRef.current.offsetWidth - (isMobile ? 32 : 48);
      const availH = window.innerHeight * (isMobile ? 0.65 : 0.62);
      const s = Math.min(1, availW / spreadW, availH / spreadH);
      setScale(parseFloat(s.toFixed(3)));
    };
    recalc();
    window.addEventListener("resize", recalc);
    return () => window.removeEventListener("resize", recalc);
  }, [dim]);

  // ── Build page spreads ──
  // Each DB page gets its own spread (image half + text half), matching FlipBook.jsx
  const buildSpreads = useCallback(() => {
    if (!storyData) return [];
    const { story, pages } = storyData;
    const spreads = [];

    // 0: Cover spread (blank inside-front + cover)
    spreads.push({
      label: "Cover",
      leftJsx: <BlankPage side="left" />,
      rightJsx: <CoverPage story={story} dim={dim} />,
    });

    // Story spreads: one page per spread (image side + text side)
    pages.forEach((page, index) => {
      const isImageLeft = index % 2 === 0;

      // Resolve design from DB (same logic as FlipBook.jsx)
      const d = resolveDesign(page.design, story.genre);

      const imageHalf = (
        <SpreadHalf
          characterUrl={page.characterImage?.s3Url}
          backgroundUrl={page.backgroundImage?.s3Url}
          text={page.text}
          html={page.html}
          isImageSide={true}
          dim={dim}
          design={d}
        />
      );

      const textHalf = (
        <SpreadHalf
          characterUrl={page.characterImage?.s3Url}
          backgroundUrl={page.backgroundImage?.s3Url}
          text={page.text}
          html={page.html}
          isImageSide={false}
          dim={dim}
          design={d}
        />
      );

      spreads.push({
        label: `Page ${page.pageNumber || index + 1}`,
        leftJsx: isImageLeft ? imageHalf : textHalf,
        rightJsx: isImageLeft ? textHalf : imageHalf,
      });
    });

    // Last: Back cover spread
    spreads.push({
      label: "Back Cover",
      leftJsx: <BackCoverPage story={story} dim={dim} />,
      rightJsx: <BlankPage side="right" />,
    });

    return spreads;
  }, [storyData, dim]);

  const spreads = buildSpreads();
  const totalSpreads = spreads.length;

  // ── Sound ──
  const triggerSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume();
      playPageTurnSound(ctx);
    } catch (_) {
      // Web Audio not supported
    }
  }, [soundEnabled]);

  // ── Navigation (ALL gated by isUnlocked) ──
  const goNext = useCallback(() => {
    if (!isUnlocked) return;
    if (isFlipping || spreadIndex >= totalSpreads - 1) return;
    setPrevSpreadIndex(spreadIndex);
    setFlipDirection("forward");
    triggerSound();
    setIsFlipping(true);
    setTimeout(() => {
      setSpreadIndex((p) => p + 1);
      setIsFlipping(false);
    }, FLIP_DURATION_MS);
  }, [isUnlocked, isFlipping, spreadIndex, totalSpreads, triggerSound]);

  const goPrev = useCallback(() => {
    if (!isUnlocked) return;
    if (isFlipping || spreadIndex <= 0) return;
    setPrevSpreadIndex(spreadIndex);
    setFlipDirection("back");
    triggerSound();
    setIsFlipping(true);
    setTimeout(() => {
      setSpreadIndex((p) => p - 1);
      setIsFlipping(false);
    }, FLIP_DURATION_MS);
  }, [isUnlocked, isFlipping, spreadIndex, triggerSound]);

  const goTo = useCallback(
    (idx) => {
      if (!isUnlocked) return;
      if (isFlipping || idx === spreadIndex) return;
      setPrevSpreadIndex(spreadIndex);
      setFlipDirection(idx > spreadIndex ? "forward" : "back");
      triggerSound();
      setIsFlipping(true);
      setTimeout(() => {
        setSpreadIndex(idx);
        setIsFlipping(false);
      }, FLIP_DURATION_MS);
    },
    [isUnlocked, isFlipping, spreadIndex, triggerSound]
  );

  // Keyboard navigation (also gated by isUnlocked)
  useEffect(() => {
    const onKey = (e) => {
      if (!isUnlocked) return;
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev, isUnlocked]);

  // Password verification handler
  const handlePasswordSubmit = async () => {
    if (verifying) return;
    setPasswordError("");
    setVerifying(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/api/v1/story/verify-password/${storyId}`, {
        password: passwordInput,
      });
      if (res.data.verified) {
        setIsUnlocked(true);
      } else {
        setPasswordError("Incorrect password. Please try again.");
      }
    } catch {
      setPasswordError("Verification failed. Please try again.");
    } finally {
      setVerifying(false);
    }
  };


  // Unlock autoplay after first interaction
  useEffect(() => {
    const unlock = () => {
      if (hasUserInteracted.current) return;

      hasUserInteracted.current = true;

      if (musicRef.current && musicEnabled) {
        musicRef.current.play().catch(() => { });
      }

      window.removeEventListener("click", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("touchstart", unlock);
    };

    window.addEventListener("click", unlock);
    window.addEventListener("keydown", unlock);
    window.addEventListener("touchstart", unlock);

    return () => {
      window.removeEventListener("click", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("touchstart", unlock);
    };
  }, [musicEnabled]);


  // Cleanup background music on unmount
  useEffect(() => {
    return () => {
      if (musicRef.current) {
        musicRef.current.pause();
      }
    };
  }, []);


  // ── Loading state ──
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0d0d1f] via-[#141428] to-[#1e0f3a] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <img src={logo} alt="Ghost Logo" className="w-24 h-24 animate-bounce" />
          </div>
          <p className="text-white/60 text-sm">Loading story…</p>
        </div>
      </div>
    );
  }

  // ── Error state ──
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0d0d1f] via-[#141428] to-[#1e0f3a] flex items-center justify-center">
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6 max-w-md text-center">
          <p className="text-red-400 font-medium mb-2">Error</p>
          <p className="text-white/70 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  // ── No data ──
  if (!storyData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0d0d1f] via-[#141428] to-[#1e0f3a] flex items-center justify-center">
        <p className="text-white/50 text-sm">No story data available.</p>
      </div>
    );
  }

  // ── Determine what the FlipLayer animates ──
  const currentSpread = spreads[spreadIndex];
  const prevSpread = spreads[prevSpreadIndex];

  // While flipping, show the previous spread beneath the animation
  const displayedSpread = isFlipping ? prevSpread : currentSpread;

  const leavingContent =
    flipDirection === "forward" ? prevSpread?.rightJsx : prevSpread?.leftJsx;

  const arrivingContent =
    flipDirection === "forward" ? currentSpread?.leftJsx : currentSpread?.rightJsx;

  const spreadW = dim.w * 2 + 22;


  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0d0d1f] via-[#141428] to-[#1e0f3a] flex flex-col">

      {/* ── SECURITY GATE OVERLAY ── */}
      {hasPassword && !isUnlocked && (
        <SecurityGateOverlay
          passwordInput={passwordInput}
          setPasswordInput={setPasswordInput}
          passwordVisible={passwordVisible}
          setPasswordVisible={setPasswordVisible}
          passwordError={passwordError}
          setPasswordError={setPasswordError}
          handlePasswordSubmit={handlePasswordSubmit}
          verifying={verifying}
        />
      )}

      {/* ── HEADER ── */}
      <header className="flex flex-wrap items-center justify-between px-3 md:px-5 py-3 border-b border-white/10 shrink-0 gap-y-2 md:gap-y-0">
        <div className="flex items-center">
          <img src={logo} alt="logo" className="w-8 h-8 md:w-10 md:h-10" />
          <span className="text-white font-bold text-xl md:text-3xl mt-1 md:mt-2 tracking-wide">
            hostverse
          </span>
        </div>

        {/* Orientation tag (read-only from data) */}
        <div className="flex items-center w-full md:w-auto order-3 md:order-none justify-center">
          <span className="text-white text-[10px] sm:text-xs md:text-lg uppercase tracking-widest text-center truncate px-2">
            <span className="text-purple-400 tracking-widest mr-1">
              Book -
            </span>
            {title}
            <span className="text-purple-400 tracking-widest ml-1 mr-1">
              by
            </span>
            {author}
          </span>
        </div>
        <button
          onClick={() => {
            setMusicEnabled((prev) => {
              const newState = !prev;

              if (musicRef.current) {
                if (newState) {
                  musicRef.current.play().catch(() => { });
                } else {
                  musicRef.current.pause();
                }
              }

              return newState;
            });
          }}
          className="text-white/50 hover:text-white transition p-2 rounded-lg hover:bg-white/10"
          title={musicEnabled ? "Mute music" : "Play music"}
        >
          {musicEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>

      </header>

      {/* ── BOOK STAGE ── */}
      <main
        ref={wrapperRef}
        className="flex-1 flex flex-col items-center justify-center py-4 md:py-6 px-2 md:px-4 select-none overflow-hidden w-full max-w-full"
      >
        {/* Page label */}
        <p className="text-white/35 text-xs uppercase tracking-widest mb-5 font-medium">
          {spreadIndex === 0
            ? "Cover"
            : spreadIndex === totalSpreads - 1
              ? "Back Cover"
              : `Page ${spreadIndex} / ${totalSpreads - 2}`}
        </p>

        {/* ── BOOK ── */}
        <div
          style={{
            transform: `scale(${scale})`,
            transformOrigin: "top center",
            marginBottom: scale < 1 ? `${(scale - 1) * dim.h}px` : 0,
          }}
        >
          <div
            className="relative"
            style={{
              width: spreadW,
              height: dim.h,
              filter:
                "drop-shadow(0 28px 56px rgba(0,0,0,0.85)) drop-shadow(0 0 24px rgba(139,92,246,0.18))",
              transition: "filter 0.3s ease",
            }}
          >
            {/* ── LEFT PAGE ── */}
            <div
              className="absolute top-0 left-0 overflow-hidden"
              style={{
                width: dim.w,
                height: dim.h,
                borderRadius: "4px 0 0 4px",
                boxShadow: "inset -3px 0 10px rgba(0,0,0,0.20)",
              }}
            >
              {displayedSpread?.leftJsx}
              {/* Paper texture overlay */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='4'%3E%3Crect width='4' height='4' fill='%23f5f0e8' fill-opacity='0.03'/%3E%3Crect x='0' y='0' width='1' height='1' fill='%23000' fill-opacity='0.015'/%3E%3C/svg%3E\")",
                  mixBlendMode: "multiply",
                }}
              />
            </div>

            {/* ── RIGHT PAGE ── */}
            <div
              className="absolute top-0 right-0 overflow-hidden"
              style={{
                width: dim.w,
                height: dim.h,
                borderRadius: "0 4px 4px 0",
                boxShadow: "inset 3px 0 10px rgba(0,0,0,0.20)",
              }}
            >
              {displayedSpread?.rightJsx}
              {/* Paper texture overlay */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='4'%3E%3Crect width='4' height='4' fill='%23f5f0e8' fill-opacity='0.03'/%3E%3Crect x='0' y='0' width='1' height='1' fill='%23000' fill-opacity='0.015'/%3E%3C/svg%3E\")",
                  mixBlendMode: "multiply",
                }}
              />
            </div>

            {/* ── PAGE EDGES (stacked pages texture) ── */}
            <PageEdges side="left" height={dim.h} />
            <PageEdges side="right" height={dim.h} />

            {/* ── SPINE ── */}
            <Spine />

            {/* ── 3D FLIP LAYER ── */}
            {isFlipping && (
              <FlipLayer
                direction={flipDirection}
                active={isFlipping}
                leavingContent={leavingContent}
                arrivingContent={arrivingContent}
                pageW={dim.w}
                pageH={dim.h}
              />
            )}

            {/* ── INVISIBLE CLICK ZONES ── */}
            <button
              onClick={goPrev}
              disabled={spreadIndex <= 0 || isFlipping}
              aria-label="Previous page"
              className="absolute top-0 left-0 bottom-0 z-40 cursor-pointer"
              style={{
                width: "28%",
                background: "transparent",
                border: "none",
                outline: "none",
              }}
            />
            <button
              onClick={goNext}
              disabled={spreadIndex >= totalSpreads - 1 || isFlipping}
              aria-label="Next page"
              className="absolute top-0 right-0 bottom-0 z-40 cursor-pointer"
              style={{
                width: "28%",
                background: "transparent",
                border: "none",
                outline: "none",
              }}
            />
          </div>
        </div>

        {/* ── DOT INDICATORS ── */}
        <div className="flex gap-1.5 md:gap-2 mt-6 md:mt-10 flex-wrap justify-center px-2 md:px-4">
          {spreads.map((_, idx) => (
            <button
              key={idx}
              onClick={() => goTo(idx)}
              className="transition-all duration-300 rounded-full"
              style={{
                width: idx === spreadIndex ? 24 : 8,
                height: 8,
                background:
                  idx === spreadIndex
                    ? "#a855f7"
                    : "rgba(255,255,255,0.18)",
              }}
              aria-label={`Go to spread ${idx + 1}`}
            />
          ))}
        </div>

        {/* ── NAV BUTTONS ── */}
        <div className="flex flex-col md:flex-row items-center gap-3 md:gap-5 mt-4 md:mt-5">
          <span className="text-white/30 text-[11px] md:text-sm tabular-nums order-first md:order-none mb-2 md:mb-0 mt-2 md:mt-0">
            {spreadIndex === 0
              ? "Cover"
              : spreadIndex === totalSpreads - 1
                ? "Back Cover"
                : `Page ${spreadIndex} / ${totalSpreads - 2}`}
          </span>

          <div className="flex items-center gap-3 md:gap-5">
            <button
              onClick={goPrev}
              disabled={spreadIndex <= 0 || isFlipping}
              className={`flex items-center gap-1 md:gap-2 px-3 md:px-5 py-2 md:py-2.5 rounded-xl text-xs md:text-sm font-medium transition-all duration-200 ${spreadIndex <= 0 || isFlipping
                  ? "bg-white/5 text-white/20 cursor-not-allowed"
                  : "bg-white/10 text-white hover:bg-purple-600 hover:shadow-lg hover:shadow-purple-900/40"
                }`}
            >
              <ChevronLeft size={16} className="w-4 h-4 md:w-5 md:h-5" />
              Previous
            </button>

            <button
              onClick={goNext}
              disabled={spreadIndex >= totalSpreads - 1 || isFlipping}
              className={`flex items-center gap-1 md:gap-2 px-3 md:px-5 py-2 md:py-2.5 rounded-xl text-xs md:text-sm font-medium transition-all duration-200 ${spreadIndex >= totalSpreads - 1 || isFlipping
                  ? "bg-white/5 text-white/20 cursor-not-allowed"
                  : "bg-white/10 text-white hover:bg-purple-600 hover:shadow-lg hover:shadow-purple-900/40"
                }`}
            >
              Next
              <ChevronRight size={16} className="w-4 h-4 md:w-5 md:h-5" />
            </button>
          </div>
        </div>

        <p className="text-white/20 text-[9px] md:text-[11px] mt-3 md:mt-4 tracking-wide text-center">
          Click the book edges or use ← → Button to turn pages
        </p>
      </main>

      {/* ── KEYFRAME ANIMATIONS ── */}
      <style>{`
        /* ── Core page rotation with translateZ lift (page lifts off the book) ── */
        @keyframes flipForward {
          0%   { transform: rotateY(0deg) translateZ(0px); }
          10%  { transform: rotateY(-18deg) translateZ(30px); }
          25%  { transform: rotateY(-55deg) translateZ(50px); }
          40%  { transform: rotateY(-85deg) translateZ(45px); }
          55%  { transform: rotateY(-115deg) translateZ(35px); }
          70%  { transform: rotateY(-145deg) translateZ(22px); }
          85%  { transform: rotateY(-168deg) translateZ(8px); }
          95%  { transform: rotateY(-177deg) translateZ(2px); }
          100% { transform: rotateY(-180deg) translateZ(0px); }
        }
        @keyframes flipBack {
          0%   { transform: rotateY(0deg) translateZ(0px); }
          10%  { transform: rotateY(18deg) translateZ(30px); }
          25%  { transform: rotateY(55deg) translateZ(50px); }
          40%  { transform: rotateY(85deg) translateZ(45px); }
          55%  { transform: rotateY(115deg) translateZ(35px); }
          70%  { transform: rotateY(145deg) translateZ(22px); }
          85%  { transform: rotateY(168deg) translateZ(8px); }
          95%  { transform: rotateY(177deg) translateZ(2px); }
          100% { transform: rotateY(180deg) translateZ(0px); }
        }

        /* ── Angled fold shadow (simulates curved paper surface) ── */
        @keyframes foldShadowFwd {
          0%   { background: linear-gradient(105deg, transparent 45%, rgba(0,0,0,0) 45%); }
          15%  { background: linear-gradient(105deg, transparent 30%, rgba(0,0,0,0.15) 30%, rgba(0,0,0,0.04) 55%, transparent 85%); }
          35%  { background: linear-gradient(105deg, transparent 10%, rgba(0,0,0,0.35) 10%, rgba(0,0,0,0.12) 35%, transparent 65%); }
          55%  { background: linear-gradient(105deg, rgba(0,0,0,0.30) 0%, rgba(0,0,0,0.10) 25%, transparent 55%); }
          80%  { background: linear-gradient(105deg, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.03) 15%, transparent 40%); }
          100% { background: linear-gradient(105deg, rgba(0,0,0,0) 0%, transparent 20%); }
        }
        @keyframes foldShadowBack {
          0%   { background: linear-gradient(255deg, transparent 45%, rgba(0,0,0,0) 45%); }
          15%  { background: linear-gradient(255deg, transparent 30%, rgba(0,0,0,0.15) 30%, rgba(0,0,0,0.04) 55%, transparent 85%); }
          35%  { background: linear-gradient(255deg, transparent 10%, rgba(0,0,0,0.35) 10%, rgba(0,0,0,0.12) 35%, transparent 65%); }
          55%  { background: linear-gradient(255deg, rgba(0,0,0,0.30) 0%, rgba(0,0,0,0.10) 25%, transparent 55%); }
          80%  { background: linear-gradient(255deg, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.03) 15%, transparent 40%); }
          100% { background: linear-gradient(255deg, rgba(0,0,0,0) 0%, transparent 20%); }
        }

        /* ── Fold crease line sweeps across the page (the key fold visual) ── */
        @keyframes foldCreaseFwd {
          0%   { left: 92%; opacity: 0; }
          8%   { left: 80%; opacity: 0.4; }
          25%  { left: 55%; opacity: 0.9; }
          45%  { left: 30%; opacity: 1; }
          65%  { left: 15%; opacity: 0.8; }
          85%  { left: 5%; opacity: 0.4; }
          100% { left: 0%; opacity: 0; }
        }
        @keyframes foldCreaseBack {
          0%   { right: 92%; opacity: 0; left: auto; }
          8%   { right: 80%; opacity: 0.4; left: auto; }
          25%  { right: 55%; opacity: 0.9; left: auto; }
          45%  { right: 30%; opacity: 1; left: auto; }
          65%  { right: 15%; opacity: 0.8; left: auto; }
          85%  { right: 5%; opacity: 0.4; left: auto; }
          100% { right: 0%; opacity: 0; left: auto; }
        }

        /* ── Light highlight just ahead of the fold crease ── */
        @keyframes foldHighlightFwd {
          0%   { left: 94%; opacity: 0; }
          8%   { left: 82%; opacity: 0.3; }
          25%  { left: 57%; opacity: 0.7; }
          45%  { left: 32%; opacity: 0.9; }
          65%  { left: 17%; opacity: 0.6; }
          85%  { left: 7%;  opacity: 0.2; }
          100% { left: 2%;  opacity: 0; }
        }
        @keyframes foldHighlightBack {
          0%   { right: 94%; opacity: 0; left: auto; }
          8%   { right: 82%; opacity: 0.3; left: auto; }
          25%  { right: 57%; opacity: 0.7; left: auto; }
          45%  { right: 32%; opacity: 0.9; left: auto; }
          65%  { right: 17%; opacity: 0.6; left: auto; }
          85%  { right: 7%;  opacity: 0.2; left: auto; }
          100% { right: 2%;  opacity: 0; left: auto; }
        }

        /* ── Paper thickness edge flash ── */
        @keyframes pageEdgeAppear {
          0%   { opacity: 0; }
          15%  { opacity: 0.6; }
          40%  { opacity: 1; }
          70%  { opacity: 0.8; }
          100% { opacity: 0; }
        }

        /* ── Paper tint fades away as page settles ── */
        @keyframes paperTintFade {
          0%   { opacity: 0.5; }
          35%  { opacity: 0.25; }
          100% { opacity: 0; }
        }

        /* ── Back face edge shadow fades ── */
        @keyframes backShadowFade {
          0%   { opacity: 0; }
          25%  { opacity: 1; }
          100% { opacity: 0; }
        }

        /* ── Cast shadow projected onto underlying page ── */
        @keyframes castShadow {
          0%   { opacity: 0; transform: scaleX(0.2); }
          20%  { opacity: 0.4; transform: scaleX(0.7); }
          40%  { opacity: 0.7; transform: scaleX(1); }
          60%  { opacity: 0.6; transform: scaleX(0.9); }
          80%  { opacity: 0.3; transform: scaleX(0.5); }
          100% { opacity: 0; transform: scaleX(0.1); }
        }
      `}</style>
    </div>
  );
}
