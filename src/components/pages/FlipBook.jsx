
import { lazy, Suspense, useState, useEffect, useRef, useContext } from "react";
import {
  ChevronLeft, ChevronRight, Edit, Sparkles, Users, Loader,
  RefreshCcw, History, Undo, X, BookOpen, Share2, Download,
  Maximize, Minimize, Image as ImageIcon, ChevronDown, Wand2, Type,
  Palette, Layers, RotateCcw, ArrowLeft, Monitor, PenTool
} from "lucide-react";
import api from "../../services/axiosInstance";
import { io } from "socket.io-client";
import { useParams } from "react-router-dom";
import FaceSwapModal from "../helperComponents/FaceSwapModel.jsx";
import EditModal from "../helperComponents/EditModel.jsx";
import ImageHistoryModal from "../helperComponents/ImageHistoryModal.jsx";
import { AppContext } from "../../context/AppContext";
import "../../styles/story-content.css";
import "../../styles/flipbook.css";
import Logo from "../../assets/images/Ghostlogo1.png";
import logoImg from "../../assets/images/Ghostlogo1.png";
import { TITLE_FONTS, getPrimaryBodyFont } from "../../utils/typography";
import { exportCoverTitlePng } from "../../utils/exportCoverPng";
import SubscriptionErrorModal from '../helperComponents/SubscriptionErrorModal';
import { decryptId, encryptId } from '../../utils/cryptoHelpers';
import SharingPasswordInput from '../helperComponents/SharedBookSecurity/SharingPasswordInput';
import ShareBookModal from '../helperComponents/SharedBookSecurity/ShareBookModal';
import CreditBubble from '../helperComponents/CreditBubble';
import {
  createDefaultPageDesign, DEFAULT_PAGE_DESIGN, createDefaultBackCoverDesign,
  DEFAULT_BACK_COVER_DESIGN, FONT_PRESETS, getCoverTitleFontOptions, stripHtml,
  COVER_TITLE_SCALE, COVER_PRESETS, TRANSLUCENT_BAR_PRESETS,
} from './flipbook/flipbookConstants';
import FullscreenBookModal from './flipbook/FullscreenBookModal';
import FlipbookTour from './flipbook/FlipbookTour';
import CoverImagePickerModal from './flipbook/CoverImagePickerModal';
import { BOOK_GENRE_STYLES } from '../../utils/bookTypography';
import { GENRE_DISPLAY_MAP } from '../GenerateStory/questionsData';

const CanvasEditorModal = lazy(() => import("../helperComponents/CanvasEditorModal"));

const StoryFlipbook = ({ storyId: storyIdProp, onAddToCart, onOrderNow }) => {
  const { navigateTo, usageLeft, fetchUsageLeft } = useContext(AppContext);

  useEffect(() => { fetchUsageLeft(); }, [fetchUsageLeft]);

  const [currentPage, setCurrentPage] = useState(0);
  const [storyData, setStoryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFlipping, setIsFlipping] = useState(false);
  const [error, setError] = useState(null);
  const [showFaceSwap, setShowFaceSwap] = useState(false);
  const [faceSwapPage, setFaceSwapPage] = useState(null);
  const [regenerateLoading, setRegenerateLoading] = useState(false);
  const [regenerateTextLoading, setRegenerateTextLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [historyPage, setHistoryPage] = useState(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editPage, setEditPage] = useState(null);
  const [showRegenerateConfirm, setShowRegenerateConfirm] = useState(false);
  const [subscriptionError, setSubscriptionError] = useState(null);
  const [showDesignPanel, setShowDesignPanel] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [showFullscreen, setShowFullscreen] = useState(false);
  const [fullscreenPage, setFullscreenPage] = useState(0);
  const [showCoverPicker, setShowCoverPicker] = useState(false);
  const [showRegenerateTextConfirm, setShowRegenerateTextConfirm] = useState(false);
  const [showCanvasEditor, setShowCanvasEditor] = useState(false);
  const [canvasEditPage, setCanvasEditPage] = useState(null);
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth <= 768 : false
  );

  const wrapperRef = useRef(null);
  const [scale, setScale] = useState(1);
  const designHistoryRef = useRef({});
  const coverTitleSvgRef = useRef(null);

  const params = useParams();
  const storyId = storyIdProp ?? (params.storyId ? decryptId(params.storyId) : undefined);

  // ── all original logic preserved verbatim ──────────────────────────────

  const downloadPDF = async () => {
    try {
      if (!storyData) { alert("Story data not ready"); return; }
      const checkRes = await api.get(`/api/v1/digital-copy/check/${storyId}`);
      if (!checkRes.data?.hasAccess) {
        setIsDownloadingPdf(false);
        navigateTo(`/digital-copy/${encryptId(storyId)}`);
        return;
      }
      setIsDownloadingPdf(true);
      const response = await api.get(`/api/v1/story/${storyId}/download-pdf`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const filename = `${(storyData.story.title || 'storybook').replace(/[^a-z0-9\-_. ]/gi, '')}.pdf`;
      const link = document.createElement('a');
      link.href = downloadUrl; link.download = filename;
      document.body.appendChild(link); link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
      await api.put(`/api/v1/digital-copy/downloaded/${storyId}`);
    } catch (error) {
      alert(`Failed to download PDF: ${error.response?.data?.message || error.message}`);
    } finally { setIsDownloadingPdf(false); }
  };

  const pushDesignHistory = (pageId, currentDesign) => {
    if (!designHistoryRef.current[pageId]) designHistoryRef.current[pageId] = [];
    const stack = designHistoryRef.current[pageId];
    stack.push(JSON.parse(JSON.stringify(currentDesign)));
    if (stack.length > 20) stack.shift();
  };

  let historyTimeout;
  const updatePageDesign = (pageId, newDesign) => {
    setStoryData((prev) => {
      const updatedPages = prev.pages.map((p) => {
        if (p._id !== pageId) return p;
        const currentDesign = p.design || DEFAULT_PAGE_DESIGN;
        clearTimeout(historyTimeout);
        historyTimeout = setTimeout(() => { pushDesignHistory(pageId, currentDesign); }, 300);
        return { ...p, design: { ...currentDesign, ...newDesign } };
      });
      return { ...prev, pages: updatedPages };
    });
  };

  const undoPageDesign = (pageId) => {
    const stack = designHistoryRef.current[pageId];
    if (!stack || stack.length === 0) return;
    const previousDesign = stack.pop();
    setStoryData((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => p._id === pageId ? { ...p, design: previousDesign } : p),
    }));
  };

  const getActiveDesignTarget = () => {
    if (currentPage === 0) return { type: "cover", key: "cover" };
    if (currentPage === pages.length - 1) return { type: "backCover", key: "backCover" };
    const mongoIndex = currentPage - 1;
    const pageDoc = storyData.pages[mongoIndex];
    if (!pageDoc) return null;
    return { type: "page", key: pageDoc._id };
  };

  const getDesignForTarget = (target) => {
    if (!target) return DEFAULT_PAGE_DESIGN;
    if (target.type === "cover") return storyData.story.coverDesign || DEFAULT_PAGE_DESIGN;
    if (target.type === "backCover") return storyData.story.backCoverDesign || DEFAULT_BACK_COVER_DESIGN;
    const page = storyData.pages.find(p => p._id === target.key);
    return page?.design || DEFAULT_PAGE_DESIGN;
  };

  const updateDesign = (updates) => {
    const target = getActiveDesignTarget();
    if (!target) return;
    const current = resolveDesign(getDesignForTarget(target), storyData?.story?.genre || "Default");
    const next = { ...current, ...updates };
    persistDesign(target, next);
    if (target.type === "cover") {
      setStoryData((prev) => ({ ...prev, story: { ...prev.story, coverDesign: next } }));
    } else if (target.type === "backCover") {
      setStoryData((prev) => ({ ...prev, story: { ...prev.story, backCoverDesign: next } }));
    } else {
      setStoryData((prev) => ({ ...prev, pages: prev.pages.map((p) => p._id === target.key ? { ...p, design: next } : p) }));
    }
  };

  const resetDesignToDefault = async () => {
    const target = getActiveDesignTarget();
    if (!target) return;
    await persistDesign(target, null);
    if (target.type === "cover") {
      setStoryData((prev) => ({ ...prev, story: { ...prev.story, coverDesign: null } }));
    } else if (target.type === "backCover") {
      setStoryData((prev) => ({ ...prev, story: { ...prev.story, backCoverDesign: null } }));
    } else {
      setStoryData((prev) => ({ ...prev, pages: prev.pages.map((p) => p._id === target.key ? { ...p, design: null } : p) }));
    }
  };

  const applyDesignToAllPages = async () => {
    const target = getActiveDesignTarget();
    if (!target || target.type !== "page") { alert("This feature only works on story pages"); return; }
    const currentDesign = getDesignForTarget(target);
    if (!window.confirm("Apply this design to all story pages? This will overwrite existing designs.")) return;
    try {
      setStoryData((prev) => ({ ...prev, pages: prev.pages.map((p) => ({ ...p, design: { ...currentDesign } })) }));
      for (const page of storyData.pages) await persistDesign({ type: "page", key: page._id }, currentDesign);
      alert("Design applied to all pages successfully!");
    } catch (err) { alert("Failed to apply design to all pages"); }
  };

  const isCoverActive = () => currentPage === 0;
  const isBackCoverActive = () => pages.length > 0 && currentPage === pages.length - 1;

  const resolveDesign = (storedDesign, genre = storyData?.story?.genre || "Default") => {
    const genreDefault = createDefaultPageDesign(genre);
    return storedDesign ? structuredClone({ ...genreDefault, ...storedDesign }) : structuredClone(genreDefault);
  };

  const resolveBackCoverDesign = (storedDesign, genre = storyData?.story?.genre || "Default") => {
    const genreDefault = createDefaultBackCoverDesign(genre);
    return storedDesign ? structuredClone({ ...genreDefault, ...storedDesign }) : structuredClone(genreDefault);
  };

  const getSafeFrameInset = () => "8%";
  const getObjectPosition = (orientation, isCover = false) =>
    isCover && orientation === "Portrait" ? "65% center" : "center center";

  const persistDesign = async (target, design) => {
    try {
      await api.put(`/api/v1/story/${storyId}/design`, {
        target: target.type,
        pageId: target.type === "page" ? target.key : null,
        design,
      });
    } catch (err) { console.error("Failed to save design", err); }
  };

  const getCurrentPageDoc = () => {
    const story = storyData?.story || storyData;
    const rawPages = storyData?.pages || [];
    if (currentPage === 0) {
      if (!story.coverImage?.s3Url) return null;
      return { _id: story.coverImage._id || 'cover', pageNumber: 0, characterImage: story.coverImage };
    }
    if (currentPage === pages.length - 1) {
      if (!story.backCoverImage?.s3Url) return null;
      return { _id: story.backCoverImage._id || 'backcover', pageNumber: pages.length - 1, characterImage: story.backCoverImage };
    }
    return rawPages[currentPage - 1] || null;
  };

  const openFaceSwap = () => {
    const pageDoc = getCurrentPageDoc();
    if (!pageDoc) { setErrorMessage("Could not find page data"); return; }
    if (!pageDoc.characterImage?.s3Url) { setErrorMessage("This page has no character image for face swapping."); return; }
    setFaceSwapPage(pageDoc); setShowFaceSwap(true);
  };

  const openEdit = () => {
    const pageDoc = getCurrentPageDoc();
    if (!pageDoc) { setErrorMessage("Could not find page data"); return; }
    if (!pageDoc.characterImage?.s3Url) { setErrorMessage("This page has no character image for editing."); return; }
    setEditPage(pageDoc); setShowEdit(true);
  };

  const handleRegenerateConfirm = async () => {
    try {
      setRegenerateLoading(true);
      const isCover = currentPage === 0;
      const isBackCover = currentPage === pages.length - 1;
      let endpoint, payload;
      if (isCover || isBackCover) {
        endpoint = "/api/v1/images/regenerate-cover";
        payload = { storyId, coverType: isCover ? "cover" : "backCover" };
      } else {
        const pageDoc = getCurrentPageDoc();
        if (!pageDoc) { setErrorMessage("Could not find page data."); setShowRegenerateConfirm(false); setRegenerateLoading(false); return; }
        endpoint = "/api/v1/images/regenerate";
        payload = { storyId, pageId: pageDoc._id, characterDetails: storyData.story.characterDetails, orientation: storyData.story.orientation };
      }
      const res = await api.post(endpoint, payload);
      if (res.data?.success) {
        if (res.data?.imageUnchanged) { setErrorMessage("Image generation failed — only text was updated. Please try again."); setRegenerateLoading(false); setShowRegenerateConfirm(false); return; }
        const refreshed = await api.get(`/api/v1/story/${storyId}`);
        setStoryData(refreshed.data.data);
        fetchUsageLeft();
        setErrorMessage("");
      }
    } catch (err) {
      if (err.response?.status === 402 && err.response?.data?.subscriptionState) {
        setSubscriptionError({ message: err.response.data.message, subscriptionState: err.response.data.subscriptionState, returnTo: `/flipbook/${encryptId(storyId)}` });
      } else {
        setErrorMessage(err.response?.data?.message || "Regeneration failed. Please try again later.");
      }
    } finally { setRegenerateLoading(false); setShowRegenerateConfirm(false); }
  };

  const handleRegenerateTextConfirm = async () => {
    if (regenerateTextLoading) return;
    if (currentPage === 0 || currentPage === pages.length - 1) { setErrorMessage("Text regeneration is only available on story pages."); return; }
    setShowRegenerateTextConfirm(false);
    try {
      setRegenerateTextLoading(true);
      const page = storyData.pages[currentPage - 1];
      if (!page) { setErrorMessage("Could not find page data."); return; }
      const payload = {
        storyId,
        pages: [{ page: page.pageNumber, text: page.text?.trim() ? page.text : stripHtml(page.html || ""), prompt: page.prompt, character_details: storyData.story.characterDetails }],
        genre: Array.isArray(storyData.story.genres) ? storyData.story.genres.join(", ") : storyData.story.genre,
        orientation: storyData.story.orientation,
      };
      const res = await api.post('/api/v1/story/regenerate', payload);
      if (res.data?.success && res.data.data?.pages?.length) {
        const regenerated = res.data.data.pages[0];
        setStoryData(prev => ({
          ...prev,
          pages: prev.pages.map(p => p.pageNumber === regenerated.page ? { ...p, text: regenerated.new_story || regenerated.text || p.text, html: regenerated.new_html || regenerated.html || p.html } : p),
        }));
      } else { setErrorMessage(res.data?.message || 'Text regeneration failed'); }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Text regeneration failed. Please try again later.');
    } finally { setRegenerateTextLoading(false); setShowRegenerateTextConfirm(false); }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/api/v1/story/${storyId}`);
        setStoryData(res.data.data);
        setLoading(false);
      } catch (err) { setError(err.message); setLoading(false); }
    };
    fetchData();
  }, [storyId]);

  useEffect(() => {
    if (!storyId) return;
    const socketUrl = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || "https://api.ghostverse.ai";
    const socket = io(socketUrl, { withCredentials: true, transports: ["websocket"] });
    socket.on("connect", () => { try { socket.emit("join-story", storyId); socket.emit("subscribe", storyId); } catch (e) {} });
    const refreshStory = async () => {
      try { const res = await api.get(`/api/v1/story/${storyId}`); setStoryData(res.data.data); } catch (err) {}
    };
    ["story-updated","image-regenerated","image-update","job-update","jobUpdate"].forEach(e => socket.on(e, refreshStory));
    return () => { try { socket.emit("unsubscribe", storyId); } catch (e) {} socket.disconnect(); };
  }, [storyId]);

  const getSinglePageDimensions = () => {
    if (!storyData?.story) return { width: 900, height: 500 };
    const o = storyData.story.orientation;
    if (o === "Landscape") return { width: 550, height: 400 };
    if (o === "Portrait")  return { width: 312, height: 468 };
    if (o === "Square")    return { width: 400, height: 400 };
    return { width: 900, height: 500 };
  };

  const singlePageDimensions = getSinglePageDimensions();
  const spreadDimensions = { width: singlePageDimensions.width * 2, height: singlePageDimensions.height };
  const mobilePageDimensions = { width: 360, height: 520 };
  const getFrameDimensions = (page = pages[currentPage]) => {
    if (page?.type === "mobile") return mobilePageDimensions;
    return page?.type === "spread" ? spreadDimensions : singlePageDimensions;
  };

  useEffect(() => {
    const handleResize = () => {
      if (!wrapperRef.current) return;
      const isMobile = window.innerWidth <= 768;
      setIsMobileView(isMobile);
      // On mobile, nav arrows are overlaid inside the frame, so use smaller allowance
      const navAllowance = isMobile ? 0 : 120;
      const maxWidth = Math.max(wrapperRef.current.offsetWidth - navAllowance, 1);
      const maxHeight = window.innerHeight * (isMobile ? 0.72 : 0.78);
      const dims = getFrameDimensions();
      const scaleX = maxWidth / dims.width;
      const scaleY = maxHeight / dims.height;
      setScale(Math.min(scaleX, scaleY, 1));
    };
    window.addEventListener("resize", handleResize);
    setTimeout(handleResize, 120);
    return () => window.removeEventListener("resize", handleResize);
  });

  const generatePages = () => {
    if (!storyData) return [];
    const allPages = [];
    const story = storyData.story;
    const rawPages = storyData.pages || [];
    const genreStyle = BOOK_GENRE_STYLES[story.genre] || BOOK_GENRE_STYLES.Default;
    const getPageFontSize = () => "14px";

    const getCoverVerticalTop = (design) => {
      const pos = design.typography.titlePosition || "center";
      if (pos === "top") return "18%"; if (pos === "bottom") return "82%"; return "50%";
    };

    const getCoverTitleFontSize = (baseSize, title, fontFamily) => {
      let size = baseSize;
      if (!title) return size;
      if (title.length > 40) size = baseSize * 0.75;
      else if (title.length > 30) size = baseSize * 0.85;
      if (fontFamily === "the_darling" || fontFamily === "The Darling") size = Math.min(size, 100);
      return size;
    };

    // COVER
    const coverDesign = resolveDesign(story.coverDesign, story.genre);
    allPages.push({
      type: isMobileView ? "mobile" : "single",
      jsx: (
        <div className="w-full h-full relative overflow-hidden bg-black">
          <img src={story.coverImage?.s3Url} className="absolute inset-0 w-full h-full"
            style={{ objectFit: isMobileView ? "contain" : "cover", objectPosition: getObjectPosition(story.orientation, true) }} />
          {!isMobileView && (
            <div className="absolute" style={{ top:"8%",left:"8%",right:"8%",bottom:"8%",overflow:"visible" }}>
              {(() => {
                const SVG_WIDTH = (story.title||'').length > 35 ? 1900 : 1500;
                const titleFontSize = getCoverTitleFontSize(coverDesign.typography.fontSize * COVER_TITLE_SCALE, story.title, coverDesign.typography.titleFontFamily);
                const svgHeight = titleFontSize * 2.2 + coverDesign.typography.titleCurve * 3;
                const centerY = svgHeight / 2;
                const MAX_CURVE = svgHeight * 0.45;
                const effectiveCurve = (coverDesign.typography.titleCurve / 100) * MAX_CURVE;
                return (
                  <div className="absolute left-1/2" style={{ top: getCoverVerticalTop(coverDesign), transform:"translate(-50%,-50%)", maxWidth:"98%", textAlign:"center", overflow:"visible" }}>
                    <svg ref={coverTitleSvgRef} width="100%" height={svgHeight} viewBox={`0 0 ${SVG_WIDTH} ${svgHeight}`} preserveAspectRatio="xMidYMid meet" style={{ display:"block", overflow:"visible" }}>
                      <defs><path id="coverTitleCurve" d={`M 40 ${centerY} Q ${SVG_WIDTH/2} ${centerY-effectiveCurve} ${SVG_WIDTH-40} ${centerY}`}/></defs>
                    </svg>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      ),
    });

    // STORY PAGES
    rawPages.forEach((page, index) => {
      const isImageLeft = index % 2 === 0;
      const d = resolveDesign(page.design, story.genre);
      const verticalAlignItems = d.alignment.vertical === "top" ? "flex-start" : d.alignment.vertical === "bottom" ? "flex-end" : "center";
      const hasGlassEffect = d.palette.panelBg !== "none";
      const getDynamicWidth = (text, base = 88) => {
        if (!text) return base;
        const l = text.length;
        if (l < 40) return Math.min(base,45); if (l < 80) return Math.min(base,55);
        if (l < 150) return Math.min(base,65); if (l < 300) return Math.min(base,75);
        return base;
      };
      const textContent = page.html || page.text || "";
      const dynamicWidth = getDynamicWidth(textContent, d.container.widthPercent);

      const displayImageForCharacter = page.editedImageUrl || page.finalCompositeImage?.s3Url || page.characterImage?.s3Url;

      const ImageBlock = (
        <div style={{ width:"50%",height:"100%", position:"relative", overflow:"hidden" }}>
          <img src={displayImageForCharacter} style={{ position:"absolute", inset:0, width:"100%", height:"100%", objectFit:"cover" }} draggable={false} />
          <div style={{ position:"absolute", inset:0, pointerEvents:"none", background: isImageLeft ? "linear-gradient(to right, transparent 80%, rgba(0,0,0,0.18) 100%)" : "linear-gradient(to left, transparent 80%, rgba(0,0,0,0.18) 100%)" }} />
        </div>
      );
      const displayImageForBackground = page.editedImageUrl || page.finalCompositeImage?.s3Url || page.backgroundImage?.s3Url;

      const TextBlock = (
        <div className="relative" style={{ width:"50%",height:"100%" }}>
          <img src={displayImageForBackground} className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 flex justify-center px-6 py-6" style={{ alignItems: verticalAlignItems }}>
            <div style={{ background: d.palette.panelBg==="none"?"transparent":d.palette.panelBg, padding:`${d.container.padding}px`, width:`${dynamicWidth}%`, height:d.container.autoHeight?"auto":undefined, minHeight:d.container.autoHeight?undefined:`${d.container.minHeightPercent}%`, maxHeight:"100%", overflow:"hidden", borderRadius:`${d.container.radius}px`, boxSizing:"border-box", ...(hasGlassEffect&&{backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)",border:"1px solid rgba(255,255,255,0.15)"}) }}>
              {page.html
                ? <div className="story-html-content" style={{ fontFamily:d.typography.fontFamily, fontSize:getPageFontSize(story.orientation), lineHeight:d.typography.lineHeight, letterSpacing:`${d.typography.letterSpacing}em`, color:d.palette.text, textAlign:d.alignment.textAlign, wordBreak:"break-word", overflowWrap:"break-word" }} dangerouslySetInnerHTML={{ __html:page.html }} />
                : <p style={{ fontFamily:d.typography.fontFamily, fontSize:getPageFontSize(story.orientation), lineHeight:d.typography.lineHeight, letterSpacing:`${d.typography.letterSpacing}em`, color:d.palette.text, textAlign:d.alignment.textAlign, wordBreak:"break-word", overflowWrap:"break-word", margin:0 }}>{page.text}</p>
              }
            </div>
          </div>
        </div>
      );

      // If page has been canvas-edited, show the flattened render instead
      if (page.editedImageUrl) {
        allPages.push(isMobileView
          ? {
              type: "mobile",
              jsx: (
                <div className="sf-mobile-story-page">
                  <div style={{width:"100%",height:"100%",position:"relative"}}>
                    <img src={page.editedImageUrl} alt="" style={{width:"100%",height:"100%",objectFit:"contain"}} />
                  </div>
                </div>
              ),
            }
          : { type:"spread", jsx:(
              <div className="flex w-full h-full overflow-hidden" style={{background:"#0a0a0f"}}>
                <img src={page.editedImageUrl} alt="" style={{width:"100%",height:"100%",objectFit:"contain"}} />
              </div>
            ) }
        );
      } else {
        allPages.push(isMobileView
          ? {
              type: "mobile",
              jsx: (
                <div className="sf-mobile-story-page">
                  <div className="sf-mobile-story-image">
                    <img src={page.characterImage?.s3Url} alt="" />
                  </div>
                  <div className="sf-mobile-story-text">
                    <img src={page.backgroundImage?.s3Url} alt="" />
                    <div className="sf-mobile-story-copy" style={{ alignItems: verticalAlignItems }}>
                      <div style={{ background: d.palette.panelBg==="none"?"transparent":d.palette.panelBg, padding:`${Math.max(d.container.padding - 2, 8)}px`, width:`${Math.min(dynamicWidth + 8, 94)}%`, maxHeight:"100%", overflowY:"auto", borderRadius:`${d.container.radius}px`, boxSizing:"border-box", ...(hasGlassEffect&&{backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)",border:"1px solid rgba(255,255,255,0.15)"}) }}>
                        {page.html
                          ? <div className="story-html-content" style={{ fontFamily:d.typography.fontFamily, fontSize:"10px", lineHeight:d.typography.lineHeight, letterSpacing:`${d.typography.letterSpacing}em`, color:d.palette.text, textAlign:d.alignment.textAlign, wordBreak:"break-word", overflowWrap:"break-word" }} dangerouslySetInnerHTML={{ __html:page.html }} />
                          : <p style={{ fontFamily:d.typography.fontFamily, fontSize:"10px", lineHeight:d.typography.lineHeight, letterSpacing:`${d.typography.letterSpacing}em`, color:d.palette.text, textAlign:d.alignment.textAlign, wordBreak:"break-word", overflowWrap:"break-word", margin:0 }}>{page.text}</p>
                        }
                      </div>
                    </div>
                  </div>
                </div>
              ),
            }
          : { type:"spread", jsx:(<div className="flex w-full h-full overflow-hidden">{isImageLeft?ImageBlock:TextBlock}{isImageLeft?TextBlock:ImageBlock}</div>) }
        );
      }
    });

    // BACK COVER
    allPages.push({
      type: isMobileView ? "mobile" : "single",
      jsx: (
        <div className="w-full h-full relative overflow-hidden bg-black">
          <img src={story.backCoverImage?.s3Url} className="absolute inset-0 w-full h-full"
            style={{ objectFit: isMobileView ? "contain" : "cover", objectPosition: getObjectPosition(story.orientation) }} alt="Back cover" />
        </div>
      ),
    });
    return allPages;
  };

  const pages = generatePages();

  const getPageLabel = () => {
    if (!pages.length) return "";
    if (currentPage === 0) return "Cover";
    if (currentPage === pages.length - 1) return "Back";
    return `${currentPage}/${pages.length - 2}`;
  };

  // ── LOADING STATES ──────────────────────────────────────────────────────

  if (loading) return (
    <div className="sf-loading sf-root">
      <img src={Logo} alt="" style={{ width:96,height:96,animation:"bounce 1s infinite" }} />
      <p style={{ color:"rgba(255,255,255,0.55)",letterSpacing:"0.1em",fontSize:"0.85rem" }}>Loading your story…</p>
    </div>
  );

  if (regenerateLoading) return (
    <div className="sf-regen-overlay">
      <img src={Logo} alt="" style={{ width:96,height:96,animation:"bounce 1s infinite" }} />
      <p className="sf-regen-text">Recreating image…</p>
    </div>
  );

  if (error) return (
    <div className="sf-loading sf-root">
      <p style={{ color:"#fca5a5",fontSize:"1rem" }}>Error loading story</p>
      <p style={{ color:"rgba(255,255,255,0.4)",fontSize:"0.82rem" }}>{error}</p>
    </div>
  );

  if (!storyData || !storyData.pages || storyData.pages.length === 0) return (
    <div className="sf-loading sf-root">
      <img src={Logo} alt="" style={{ width:80,height:80,opacity:0.5 }} />
      <p style={{ color:"rgba(255,255,255,0.55)" }}>Story is being generated…</p>
      <p style={{ color:"rgba(255,255,255,0.3)",fontSize:"0.78rem" }}>Status: {storyData?.story?.status || 'Unknown'}</p>
    </div>
  );

  // ── NAV ──────────────────────────────────────────────────────────────────
  const nextPage = () => { if (currentPage < pages.length-1 && !isFlipping) { setIsFlipping(true); setCurrentPage(p=>p+1); setErrorMessage(""); setTimeout(()=>setIsFlipping(false),500); } };
  const prevPage = () => { if (currentPage > 0 && !isFlipping) { setIsFlipping(true); setCurrentPage(p=>p-1); setErrorMessage(""); setTimeout(()=>setIsFlipping(false),500); } };

  const handleAddToCartClick = () => { if (!storyData?.story) return; navigateTo(`/add-to-cart/${encryptId(storyId)}`); };
  const handleOrderNowClick = () => { if (!storyData?.story) return; navigateTo(`/checkout/${encryptId(storyId)}`); };

  // ── DESIGN PANEL HELPERS ─────────────────────────────────────────────────
  const activeTarget = storyData ? getActiveDesignTarget() : null;
  const activeDesign = activeTarget ? getDesignForTarget(activeTarget) : DEFAULT_PAGE_DESIGN;

  // Compact dot counter (max 9 dots)
  const MAX_DOTS = 9;
  const dotCount = Math.min(pages.length, MAX_DOTS);

  // ── RENDER ───────────────────────────────────────────────────────────────
  return (
    <div className="sf-root">

      {/* ── HEADER ── */}
      <header className="sf-header">
        <div className="sf-logo-row">
          <button className="sf-icon-btn" onClick={() => navigateTo(-1)} title="Go Back" style={{ marginRight: 4 }}><ArrowLeft size={19} /></button>
          <img src={logoImg} alt="Ghostverse" className="sf-logo-img" />
          <span className="sf-logo-word">hostverse</span>
        </div>

        <div className="sf-header-actions">
          <CreditBubble />
          <button className="sf-icon-btn" onClick={() => setShowShareModal(true)} title="Share Book"><Share2 size={17} /></button>
          <button className="sf-icon-btn" onClick={() => navigateTo(`/flipbook-mockup/${encryptId(storyId)}`)} title="Book Mockup"><BookOpen size={17} /></button>
          <button className="sf-icon-btn" onClick={() => { if (showFullscreen) { setShowFullscreen(false); } else { setFullscreenPage(currentPage); setShowFullscreen(true); } }} title={showFullscreen ? "Exit Fullscreen" : "Fullscreen"}>{showFullscreen ? <Minimize size={17} /> : <Maximize size={17} />}</button>
        </div>
      </header>

      {/* ── TITLE BAND ── */}
      {storyData?.story?.title && (
        <div className="sf-page-band">
          <h1 className="sf-story-title">{storyData.story.title}</h1>
          <p className="sf-story-subtitle">
            {(storyData.story.genres && storyData.story.genres.length > 0 ? storyData.story.genres.join(', ') : 'Story')} · {storyData.story.genres?.[0] && GENRE_DISPLAY_MAP[storyData.story.genres[0]] ? GENRE_DISPLAY_MAP[storyData.story.genres[0]] + ' · ' : ''}{pages.length - 2} pages
          </p>
        </div>
      )}

      {errorMessage && <div className="sf-error-badge">{errorMessage}</div>}

      {/* ── MAIN LAYOUT ── */}
      <div className="sf-layout">

        {/* ── SIDEBAR ── */}
        <aside className="sf-sidebar">
          <div className="sf-tool-card">
            {/* Page label */}
            <div className="sf-page-chip">
              <div className="sf-page-chip-label">Viewing</div>
              <div className="sf-page-chip-value">{getPageLabel()}</div>
            </div>

            <button id="tour-btn-recreate" className="sf-tool-btn" onClick={() => setShowRegenerateConfirm(true)}>
              <Wand2 size={16} /><span>Recreate</span>
            </button>

            <div className="sf-divider" />

            <button id="tour-btn-rewrite" className="sf-tool-btn"
              onClick={() => setShowRegenerateTextConfirm(true)}
              disabled={regenerateTextLoading || currentPage === 0 || currentPage === pages.length - 1}>
              <Type size={16} /><span>Rewrite</span>
            </button>

            <div className="sf-divider" />

            <button id="tour-btn-design" className="sf-tool-btn" onClick={() => setShowDesignPanel(true)}
              disabled={currentPage === 0 || currentPage === pages.length - 1}>
              <Palette size={16} /><span>Design</span>
            </button>

            <div className="sf-divider" />

            <button className="sf-tool-btn" onClick={() => {
              if (currentPage === 0 || currentPage === pages.length - 1) { setErrorMessage('Canvas editor is available for story pages only'); return; }
              const mongoPage = storyData.pages[currentPage - 1];
              if (!mongoPage) { setErrorMessage('Could not find page data'); return; }
              setCanvasEditPage(mongoPage);
              setShowCanvasEditor(true);
            }} disabled={currentPage === 0 || currentPage === pages.length - 1}>
              <PenTool size={16} /><span>Canvas&nbsp;Edit</span>
            </button>

            <div className="sf-divider" />

            <button id="tour-btn-edit-image" className="sf-tool-btn" onClick={openEdit}>
              <Edit size={16} /><span>Edit&nbsp;Image</span>
            </button>

            <div className="sf-divider" />

            <button id="tour-btn-faceswap" className="sf-tool-btn" onClick={openFaceSwap}>
              <Users size={16} /><span>Face&nbsp;Swap</span>
              <span className="beta-tag">Beta</span>
            </button>

            <div className="sf-divider" />

            <button id="tour-btn-revert" className="sf-tool-btn" onClick={() => { const d=getCurrentPageDoc(); if(d){setHistoryPage(d);setShowHistory(true);} }}>
              <History size={16} /><span>Revert</span>
            </button>

            <div className="sf-divider" />

            <button id="tour-btn-set-cover" className="sf-tool-btn" onClick={() => setShowCoverPicker(true)}>
              <ImageIcon size={16} /><span>Set&nbsp;Cover</span>
            </button>

            {storyData?.story?.originalCoverImage && (
              <>
                <div className="sf-divider" />
                <button className="sf-tool-btn" style={{ color:"rgba(251,146,60,0.8)" }}
                  onClick={async () => {
                    if (!window.confirm('Revert to the original cover image?')) return;
                    try {
                      const res = await api.put(`/api/v1/story/${storyId}/revert-cover`);
                      if (res.data?.success) { const r = await api.get(`/api/v1/story/${storyId}`); setStoryData(r.data.data); }
                    } catch (err) { alert(err.response?.data?.message || 'Failed to revert cover'); }
                  }}>
                  <Undo size={16} /><span>Revert&nbsp;Cover</span>
                </button>
              </>
            )}
          </div>

          {/* Password / PIN card — structured with label */}
          <div className="sf-security-card">
            <div className="sf-security-heading">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                stroke="rgba(147,51,234,0.9)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              <span>PIN Lock</span>
            </div>
            <SharingPasswordInput storyId={storyId} />
          </div>
        </aside>

        {/* ── BOOK ── */}
        <main className="sf-book-wrap" ref={wrapperRef}>

          {/* Rewrite text overlay */}
          {regenerateTextLoading && (
            <div className="sf-regen-overlay">
              <img src={Logo} alt="" style={{ width:96,height:96,animation:"bounce 1s infinite" }} />
              <p className="sf-regen-text">Rewriting story text…</p>
            </div>
          )}

          <div
            id="tour-book-area"
            className="sf-book-stage"
            style={{
              width: getFrameDimensions().width * scale,
              height: getFrameDimensions().height * scale,
            }}>
            {/* Left arrow */}
            <button
              id="tour-nav-arrows"
              className="sf-nav-btn left"
              onClick={prevPage}
              disabled={currentPage === 0}
              aria-label="Previous page">
              <ChevronLeft size={40} />
            </button>

            {/* Right arrow */}
            <button
              className="sf-nav-btn right"
              onClick={nextPage}
              disabled={currentPage === pages.length - 1}
              aria-label="Next page">
              <ChevronRight size={40} />
            </button>

            <div
              className="sf-book-frame"
              style={{
                transform: `scale(${scale})`,
                transformOrigin: "top center",
                marginBottom: scale < 1 ? `${(scale - 1) * getFrameDimensions().height}px` : 0,
                ...getFrameDimensions(),
                borderRadius: '6px',
              }}>
              {pages[currentPage]?.jsx}
            </div>
          </div>

          {/* Dot counter */}
          <div id="tour-page-counter" className="sf-counter">
            <span className="sf-counter-text">{currentPage + 1} / {pages.length}</span>
            {Array.from({ length: dotCount }).map((_, i) => {
              const pageIdx = Math.round((i / (dotCount - 1)) * (pages.length - 1));
              return (
                <button
                  key={i}
                  className={`sf-counter-dot ${Math.round((currentPage / (pages.length-1)) * (dotCount-1)) === i ? 'active' : ''}`}
                  onClick={() => setCurrentPage(pageIdx)}
                  aria-label={`Go to page ${pageIdx+1}`}
                />
              );
            })}
          </div>

          {/* CTA strip */}
          <div id="tour-commerce-buttons" className="sf-cta-strip">
            <button className="sf-btn-primary" onClick={handleOrderNowClick}>
              Order This Book
            </button>
            <button className="sf-btn-secondary" onClick={handleAddToCartClick}>
              or Add to Cart
            </button>
          </div>
        </main>

        {/* ── RIGHT SIDEBAR — Story Info ── */}
        <aside className="sf-sidebar sf-sidebar-right">
          <div className="sf-tool-card">
            <div className="sf-page-chip">
              <div className="sf-page-chip-label">Story Info</div>
            </div>

            {storyData?.story?.genres?.length > 0 && (
              <div className="sf-info-item">
                <BookOpen size={15} className="sf-info-icon-svg" />
                <div className="sf-info-content">
                  <span className="sf-info-label">Genre</span>
                  <span className="sf-info-value">{storyData.story.genres.map(g => GENRE_DISPLAY_MAP[g] || g).join(', ')}</span>
                </div>
              </div>
            )}

            <div className="sf-divider" />

            {storyData?.story?.artStyle && (
              <div className="sf-info-item">
                <Palette size={15} className="sf-info-icon-svg" />
                <div className="sf-info-content">
                  <span className="sf-info-label">Art Style</span>
                  <span className="sf-info-value">{storyData.story.artStyle}</span>
                </div>
              </div>
            )}

            <div className="sf-divider" />

            {storyData?.story?.orientation && (
              <div className="sf-info-item">
                <Monitor size={15} className="sf-info-icon-svg" />
                <div className="sf-info-content">
                  <span className="sf-info-label">Orientation</span>
                  <span className="sf-info-value">{storyData.story.orientation}</span>
                </div>
              </div>
            )}

            <div className="sf-divider" />

            {storyData?.story?.charNames?.length > 0 && (
              <div className="sf-info-item">
                <Users size={15} className="sf-info-icon-svg" />
                <div className="sf-info-content">
                  <span className="sf-info-label">Characters</span>
                  {storyData.story.charNames.map((n, i) => (
                    <span key={i} className="sf-info-value" style={{ textTransform: 'capitalize' }}>{n.replace(/_/g, ' ')}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* ── CTA STRIP ── */}
      {/* ══════════════════════════════════════════
          DESIGN PANEL (bottom sheet)
      ══════════════════════════════════════════ */}
      {showDesignPanel && (
        <div className="fixed inset-0 z-40">
          <div className="sf-sheet-overlay" onClick={() => setShowDesignPanel(false)} />
          <div className="sf-sheet">
            <div className="sf-sheet-handle">
              <div className="sf-drag-pill" />
              <div className="sf-sheet-heading-row">
                <h2 className="sf-sheet-title">Design Page</h2>
                <button className="sf-icon-btn" onClick={() => setShowDesignPanel(false)}><X size={17} /></button>
              </div>
            </div>

            <div className="sf-sheet-body">
              {/* Text Color */}
              <div>
                <label className="sf-field-label">Text Color</label>
                <div className="sf-color-row">
                  {['#111827','#ffffff','#ff6b6b','#4c6ef5','#12b886'].map(color => (
                    <button key={color} className={`sf-color-swatch ${activeDesign.palette?.text === color ? 'active' : ''}`}
                      style={{ backgroundColor: color }}
                      onClick={() => updateDesign({ palette: { ...activeDesign.palette, text: color } })} />
                  ))}
                  <input type="color" className="sf-color-swatch"
                    value={activeDesign.palette?.text || '#ffffff'}
                    onChange={(e) => updateDesign({ palette: { ...activeDesign.palette, text: e.target.value } })} />
                </div>
              </div>

              {/* Text Bar Style */}
              <div>
                <label className="sf-field-label">Text Bar Style</label>
                <div className="sf-preset-grid">
                  {TRANSLUCENT_BAR_PRESETS.map((preset) => (
                    <button key={preset.label}
                      className={`sf-preset-btn ${activeDesign.palette?.panelBg === preset.value ? 'active' : ''}`}
                      style={{ background: preset.preview, backdropFilter:'blur(6px)', WebkitBackdropFilter:'blur(6px)' }}
                      onClick={() => updateDesign({ palette: { ...activeDesign.palette, panelBg: preset.value } })}>
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cover title position */}
              {isCoverActive() && (
                <div>
                  <label className="sf-field-label">Title Position</label>
                  <div className="sf-pill-row">
                    {["top","center","bottom"].map(pos => (
                      <button key={pos} className={`sf-pill ${activeDesign.typography?.titlePosition === pos ? 'active' : ''}`}
                        onClick={() => updateDesign({ typography: { ...activeDesign.typography, titlePosition: pos } })}>
                        {pos.charAt(0).toUpperCase()+pos.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Text Alignment */}
              <div>
                <label className="sf-field-label">Text Alignment</label>
                <div className="sf-pill-row">
                  {["left","center","right","justify"].map(align => (
                    <button key={align} className={`sf-pill ${activeDesign.alignment?.textAlign === align ? 'active' : ''}`}
                      onClick={() => updateDesign({ alignment: { ...activeDesign.alignment, textAlign: align } })}>
                      {align.charAt(0).toUpperCase()+align.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Size */}
              <div>
                <label className="sf-field-label">
                  Font Size — <span style={{ color:'rgba(192,132,252,0.9)' }}>{activeDesign.typography?.fontSize}px</span>
                </label>
                <input type="range" className="sf-range"
                  min={isCoverActive()?12:isBackCoverActive()?8:12}
                  max={isCoverActive()?16:isBackCoverActive()?11:16}
                  value={activeDesign.typography?.fontSize || 14}
                  onChange={(e) => updateDesign({ typography: { ...activeDesign.typography, fontSize: parseInt(e.target.value) } })} />
              </div>

              {/* Font Family */}
              <div>
                <label className="sf-field-label">Font Style</label>
                <select className="sf-select"
                  value={activeDesign.typography?.fontFamily || ''}
                  onChange={(e) => updateDesign({ typography: { ...activeDesign.typography, fontFamily: e.target.value } })}>
                  {FONT_PRESETS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              </div>

              {/* Cover-only: Title Font */}
              {isCoverActive() && (
                <div>
                  <label className="sf-field-label">Title Font Style</label>
                  <select className="sf-select"
                    value={activeDesign.typography?.titleFontFamily || ''}
                    onChange={(e) => updateDesign({ typography: { ...activeDesign.typography, titleFontFamily: e.target.value } })}>
                    {getCoverTitleFontOptions().map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                </div>
              )}

              {/* Cover-only: Title Curve */}
              {isCoverActive() && (
                <div>
                  <label className="sf-field-label">
                    Title Curve — <span style={{ color:'rgba(192,132,252,0.9)' }}>{activeDesign.typography?.titleCurve}</span>
                  </label>
                  <input type="range" className="sf-range" min="0" max="100"
                    value={activeDesign.typography?.titleCurve || 0}
                    onChange={(e) => updateDesign({ typography: { ...activeDesign.typography, titleCurve: Number(e.target.value) } })} />
                </div>
              )}

              {/* Cover presets */}
              {isCoverActive() && (
                <div>
                  <label className="sf-field-label">Cover Presets</label>
                  <div className="sf-preset-grid">
                    {Object.entries(COVER_PRESETS).map(([key, preset]) => (
                      <button key={key} className="sf-preset-btn"
                        onClick={() => updateDesign({ ...activeDesign, ...preset })}>
                        {key.charAt(0).toUpperCase()+key.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Apply to all */}
              {!isCoverActive() && currentPage !== pages.length - 1 && (
                <button className="sf-btn-full" onClick={applyDesignToAllPages}>
                  Apply Design to All Pages
                </button>
              )}

              <button className="sf-btn-reset" onClick={resetDesignToDefault}>
                Reset to Default
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          MODALS
      ══════════════════════════════════════════ */}
      {showFaceSwap && faceSwapPage && (
        <FaceSwapModal storyId={storyId} page={faceSwapPage} usageLeft={usageLeft}
          onClose={() => setShowFaceSwap(false)}
          onSubscriptionError={(errData) => { setShowFaceSwap(false); setSubscriptionError({ message: errData.message, subscriptionState: errData.subscriptionState, returnTo:`/flipbook/${encryptId(storyId)}` }); }}
          onUpdated={async () => { try { const r=await api.get(`/api/v1/story/${storyId}`); setStoryData(r.data.data); fetchUsageLeft(); } catch(e){} }} />
      )}

      {showHistory && historyPage && (
        <ImageHistoryModal page={historyPage} onClose={() => setShowHistory(false)}
          onUpdated={async () => { try { const r=await api.get(`/api/v1/story/${storyId}`); setStoryData(r.data.data); } catch(e){} }} />
      )}

      {showEdit && editPage && (
        <EditModal page={editPage} usageLeft={usageLeft}
          isCoverPage={currentPage===0}
          isBackCoverPage={pages?.length>0&&currentPage===pages.length-1}
          storyId={storyId} currentTitle={storyData?.story?.title||""}
          onClose={() => setShowEdit(false)}
          onSubscriptionError={(errData) => { setShowEdit(false); setSubscriptionError({ message:errData.message, subscriptionState:errData.subscriptionState, returnTo:`/flipbook/${encryptId(storyId)}` }); }}
          onUpdated={async () => { try { const r=await api.get(`/api/v1/story/${storyId}`); setStoryData(r.data.data); fetchUsageLeft(); } catch(e){} }} />
      )}

      {showCanvasEditor && canvasEditPage && (
        <Suspense fallback={<div className="sf-regen-overlay"><Loader size={30} className="animate-spin" /><p className="sf-regen-text">Loading canvas editor...</p></div>}>
          <CanvasEditorModal
            page={canvasEditPage}
            storyId={storyId}
            orientation={storyData?.story?.orientation}
            onClose={() => { setShowCanvasEditor(false); setCanvasEditPage(null); }}
            onSaved={async () => { try { const r = await api.get(`/api/v1/story/${storyId}`); setStoryData(r.data.data); } catch(e){} }}
          />
        </Suspense>
      )}

      {/* ── CONFIRM: Recreate Image ── */}
      {showRegenerateConfirm && (
        <div className="sf-confirm-overlay">
          <div className="sf-confirm-card">
            <h2 className="sf-confirm-title">Recreate Image?</h2>
            <p className="sf-confirm-body">This will recreate the image for this page. The action cannot be undone.</p>
            <div className="sf-confirm-actions">
              <button className="sf-btn-cancel" onClick={() => setShowRegenerateConfirm(false)}>Cancel</button>
              <button className="sf-btn-danger" onClick={handleRegenerateConfirm}>
                Yes, Recreate
                {!usageLeft?.unlimited && <><Sparkles size={13} />{usageLeft?.creditCost?.regenerations ?? 1}</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CONFIRM: Rewrite Text ── */}
      {showRegenerateTextConfirm && (
        <div className="sf-confirm-overlay">
          <div className="sf-confirm-card">
            <h2 className="sf-confirm-title">Rewrite Story Text?</h2>
            <p className="sf-confirm-body">This will rewrite the story text for this page. Changes may alter page lengths or layout. This action cannot be undone.</p>
            <div className="sf-confirm-actions">
              <button className="sf-btn-cancel" onClick={() => setShowRegenerateTextConfirm(false)}>Cancel</button>
              <button className="sf-btn-danger" onClick={handleRegenerateTextConfirm}>Yes, Rewrite</button>
            </div>
          </div>
        </div>
      )}

      <SubscriptionErrorModal open={!!subscriptionError} onClose={() => setSubscriptionError(null)}
        message={subscriptionError?.message} subscriptionState={subscriptionError?.subscriptionState}
        returnTo={subscriptionError?.returnTo} />

      <ShareBookModal showModal={showShareModal} setShowModal={setShowShareModal}
        shareUrl={`${window.location.origin}/sharedbook/${encryptId(storyId)}`} />

      {isDownloadingPdf && (
        <div className="sf-toast">
          <Loader size={15} className="animate-spin" style={{ color:'#4ade80',flexShrink:0 }} />
          <div>
            <p style={{ fontWeight:600,lineHeight:1.3 }}>Generating your PDF…</p>
            <p style={{ fontSize:'0.73rem',color:'rgba(255,255,255,0.45)',marginTop:2 }}>This may take a moment.</p>
          </div>
        </div>
      )}

      {showFullscreen && (
        <FullscreenBookModal pages={pages} initialPage={fullscreenPage}
          singlePageDimensions={singlePageDimensions} spreadDimensions={spreadDimensions}
          onClose={() => setShowFullscreen(false)} />
      )}

      {showCoverPicker && (
        <CoverImagePickerModal storyData={storyData} storyId={storyId}
          onClose={() => setShowCoverPicker(false)}
          onUpdated={async () => { try { const r=await api.get(`/api/v1/story/${storyId}`); setStoryData(r.data.data); } catch(e){} }} />
      )}

      <FlipbookTour />
    </div>
  );
};

export default StoryFlipbook;
