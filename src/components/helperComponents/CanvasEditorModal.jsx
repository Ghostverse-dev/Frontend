import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlignCenter, AlignLeft, AlignRight, Bold, ChevronDown, ChevronUp, Circle,
  Copy, Eye, EyeOff, Italic, Layers, Loader, Lock, Redo2, Save, Square,
  Star, Trash2, Type, Underline, Undo2, Unlock, Upload, X
} from "lucide-react";
import * as fabric from "fabric";
import api from "../../services/axiosInstance";
import "../../styles/canvas-editor.css";
import { FONT_PRESETS, createDefaultPageDesign } from "../pages/flipbook/flipbookConstants";

const EDITOR_VERSION = "1.1.0";
const SCHEMA_VERSION = 3;
const MAX_HISTORY = 30;
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const MAX_UPLOAD_PIXELS = 24_000_000;
const EXPORT_QUALITY = 0.92;
const EXPORT_MULTIPLIER = 2;
const THUMBNAIL_WIDTH = 480;
const STICKERS = ["⭐", "❤️", "🌟", "🔥", "👑", "🎉", "🦋", "🌈", "💎", "🎭", "🌸", "✨"];
const SHAPE_COLORS = ["#7c3aed", "#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#ec4899", "#ffffff", "#111827"];
const TEXT_COLORS = ["#ffffff", "#111827", "#7c3aed", "#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#ec4899"];
const CUSTOM_PROPS = ["id", "name", "selectable", "evented", "locked", "visible", "assetId"];

const imageCache = new Map();

const createId = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `canvas-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const getDraftKey = (storyId, pageId) => `ghost-canvas-draft:${storyId}:${pageId}`;

const normalizeCanvasEnvelope = (state) => {
  if (!state) return null;
  if (state.fabricJson) {
    return {
      version: state.version || 1,
      fabricJson: state.fabricJson,
      editorVersion: state.editorVersion || "1.0.0",
      updatedAt: state.updatedAt,
    };
  }
  return { version: 1, fabricJson: state, editorVersion: "legacy", updatedAt: null };
};

const migrateCanvasState = (state) => {
  const envelope = normalizeCanvasEnvelope(state);
  if (!envelope?.fabricJson) return null;
  const json = structuredClone(envelope.fabricJson);
  json.objects = (json.objects || []).map((object) => ({
    ...object,
    id: object.id || createId(),
    visible: object.visible !== false,
  }));
  return {
    version: SCHEMA_VERSION,
    fabricJson: json,
    editorVersion: EDITOR_VERSION,
    updatedAt: envelope.updatedAt || new Date().toISOString(),
  };
};

const waitForFonts = async () => {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      return;
    }
  }
};

const fetchImageAsBlobUrl = async (s3Url) => {
  if (!s3Url) return null;
  if (imageCache.has(s3Url)) return imageCache.get(s3Url);
  console.debug("[CanvasEditor] proxying image URL:", s3Url);
  try {
    const res = await api.get("/api/v1/story/proxy-image", {
      params: { url: s3Url },
      responseType: "blob",
    });
    const blobUrl = URL.createObjectURL(res.data);
    imageCache.set(s3Url, blobUrl);
    console.debug("[CanvasEditor] proxy fetch succeeded for:", s3Url);
    return blobUrl;
  } catch (e) {
    // Provide richer debug info
    console.warn("[CanvasEditor] Proxy fetch failed for:", s3Url, "error:", e && e.response ? e.response.status : e.message || e);
    imageCache.set(s3Url, s3Url);
    return s3Url;
  }
};

const normalizeCanvasJsonImageSources = async (fabricJson) => {
  if (!fabricJson || typeof fabricJson !== 'object') return fabricJson;
  const json = structuredClone(fabricJson);
  const queue = [];

  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'image' && node.src) {
      // Preserve the original source so we don't save a transient blob: URL
      node.originalSrc = node.originalSrc || node.src;
      node.crossOrigin = 'anonymous';
      queue.push((async () => {
        try {
          // Proxy using the original S3 URL (not a blob URL)
          node.src = await fetchImageAsBlobUrl(node.originalSrc);
        } catch (e) {
          console.warn('Failed to proxy canvas image source:', node.originalSrc, e);
        }
      })());
    }
    Object.values(node).forEach(walk);
  };

  walk(json);
  await Promise.all(queue);
  return json;
};

const loadCanvasFromJson = async (canvas, fabricJson) => {
  const proxiedJson = await normalizeCanvasJsonImageSources(fabricJson);

  if (proxiedJson?.objects?.length) {
    proxiedJson.objects.forEach((obj) => {
      if (obj?.type === 'image') obj.crossOrigin = 'anonymous';
    });
  }

  try {
    // Fabric v6 supports async loadFromJSON
    await canvas.loadFromJSON(proxiedJson);

    // Ensure restored image objects have crossOrigin and are ready
    canvas.getObjects().forEach((obj) => {
      if (obj.type === 'image') {
        try { obj.set('crossOrigin', 'anonymous'); } catch (e) {}
      }
    });

    // Use requestRenderAll for Fabric v6
    if (typeof canvas.requestRenderAll === 'function') canvas.requestRenderAll();
    else canvas.renderAll();

    return true;
  } catch (err) {
    console.error('Fabric JSON load failed:', err);
    return false;
  }
};

const readImageDimensions = (file) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    resolve({ width: img.naturalWidth, height: img.naturalHeight });
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    reject(new Error("Could not read image dimensions"));
  };
  img.src = url;
});

const validateUpload = async (file) => {
  const allowedTypes = ["image/png", "image/jpeg", "image/webp", "image/gif"];
  if (!allowedTypes.includes(file.type)) throw new Error("Use PNG, JPG, WebP, or GIF images only.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Image must be smaller than 8 MB.");
  const dims = await readImageDimensions(file);
  if (dims.width * dims.height > MAX_UPLOAD_PIXELS) throw new Error("Image dimensions are too large.");
};

const dataUrlToBlob = async (dataUrl) => {
  const response = await fetch(dataUrl);
  return response.blob();
};

const canvasToBlob = async (canvas, options) => {
  if (typeof canvas.toCanvasElement === "function") {
    const exportCanvas = canvas.toCanvasElement(options.multiplier || 1);
    return new Promise((resolve) => {
      exportCanvas.toBlob((blob) => resolve(blob), `image/${options.format || "webp"}`, options.quality ?? EXPORT_QUALITY);
    });
  }
  return dataUrlToBlob(canvas.toDataURL(options));
};

const uploadBlobToSignedUrl = async (uploadUrl, blob) => {
  const response = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": "image/webp",
      "x-amz-acl": "public-read",
    },
    body: blob,
  });
  if (!response.ok) throw new Error(`S3 upload failed with ${response.status}`);
};

const hashJson = async (json) => {
  const body = JSON.stringify(json);
  if (!crypto?.subtle) return body.length.toString(16);
  const bytes = new TextEncoder().encode(body);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
};

export default function CanvasEditorModal({ page, storyId, orientation, onClose, onSaved }) {
  const canvasRef = useRef(null);
  const fabricRef = useRef(null);
  const wrapperRef = useRef(null);
  const historyRef = useRef([]);
  const historyIndexRef = useRef(-1);
  const skipHistoryRef = useRef(false);
  const autosaveTimerRef = useRef(null);
  const resizeObserverRef = useRef(null);
  const initialHashRef = useRef("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeObject, setActiveObject] = useState(null);
  const [activeTab, setActiveTab] = useState("elements");
  const [toast, setToast] = useState("");
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [autosaveState, setAutosaveState] = useState("idle");
  const [layerTick, setLayerTick] = useState(0);

  const dims = useMemo(() => {
    if (orientation === "Landscape") return { width: 1100, height: 800 };
    if (orientation === "Square") return { width: 800, height: 800 };
    return { width: 624, height: 936 };
  }, [orientation]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  }, []);

  const markLayerChange = useCallback(() => setLayerTick((value) => value + 1), []);

  const assignObjectDefaults = useCallback((object, defaults = {}) => {
    object.set({
      id: object.id || createId(),
      name: object.name || defaults.name || object.type || "Object",
      visible: object.visible !== false,
      ...defaults,
    });
    return object;
  }, []);

  const serialize = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas) return null;
    canvas.getObjects().forEach((object) => assignObjectDefaults(object));

    // Include originalSrc when serializing so we can restore proper S3 URLs
    const json = canvas.toJSON([...CUSTOM_PROPS, 'originalSrc']);

    // Avoid saving transient blob: URLs. If an object has originalSrc, ensure src is the original.
    if (json?.objects && Array.isArray(json.objects)) {
      json.objects.forEach((obj) => {
        if (obj?.type === 'image' && obj.originalSrc) {
          obj.src = obj.originalSrc;
        }
      });
    }

    return {
      version: SCHEMA_VERSION,
      fabricJson: json,
      editorVersion: EDITOR_VERSION,
      updatedAt: new Date().toISOString(),
    };
  }, [assignObjectDefaults]);

  const pushHistory = useCallback(() => {
    if (skipHistoryRef.current || !fabricRef.current) return;
    const snapshot = JSON.stringify(fabricRef.current.toJSON([...CUSTOM_PROPS, 'originalSrc']));
    if (historyRef.current[historyIndexRef.current] === snapshot) return;
    historyRef.current = [...historyRef.current.slice(0, historyIndexRef.current + 1), snapshot].slice(-MAX_HISTORY);
    historyIndexRef.current = historyRef.current.length - 1;
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(false);
  }, []);

  const loadSnapshot = useCallback(async (snapshot) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    skipHistoryRef.current = true;
    await loadCanvasFromJson(canvas, JSON.parse(snapshot));
    canvas.getObjects().forEach((object) => assignObjectDefaults(object));
    canvas.renderAll();
    skipHistoryRef.current = false;
    markLayerChange();
  }, [assignObjectDefaults, loadCanvasFromJson, markLayerChange]);

  const undo = useCallback(async () => {
    if (historyIndexRef.current <= 0) return;
    historyIndexRef.current -= 1;
    await loadSnapshot(historyRef.current[historyIndexRef.current]);
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
  }, [loadSnapshot]);

  const redo = useCallback(async () => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current += 1;
    await loadSnapshot(historyRef.current[historyIndexRef.current]);
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
  }, [loadSnapshot]);

  const saveDraftLocally = useCallback((state) => {
    try {
      localStorage.setItem(getDraftKey(storyId, page._id), JSON.stringify(state));
    } catch {
      setAutosaveState("error");
    }
  }, [page._id, storyId]);

  const scheduleAutosave = useCallback(() => {
    const state = serialize();
    if (!state) return;
    saveDraftLocally(state);
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    setAutosaveState("pending");
    autosaveTimerRef.current = setTimeout(async () => {
      try {
        setAutosaveState("saving");
        const canvasHash = await hashJson(state.fabricJson);
        await api.put(`/api/v1/story/${storyId}/page/${page._id}/canvas`, { canvasState: state, canvasHash });
        initialHashRef.current = canvasHash;
        setAutosaveState("saved");
      } catch {
        setAutosaveState("error");
      }
    }, 4000);
  }, [page._id, saveDraftLocally, serialize, storyId]);

  const fitCanvas = useCallback(() => {
    const canvas = fabricRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;
    const availableWidth = wrapper.clientWidth - 32;
    const availableHeight = wrapper.clientHeight - 32;
    const scale = Math.min(availableWidth / dims.width, availableHeight / dims.height, 1);
    const lower = canvas.lowerCanvasEl;
    const upper = canvas.upperCanvasEl;
    [lower, upper].filter(Boolean).forEach((el) => {
      el.style.width = `${Math.floor(dims.width * scale)}px`;
      el.style.height = `${Math.floor(dims.height * scale)}px`;
    });
    canvas.calcOffset();
  }, [dims.height, dims.width]);

  const addBackgroundImage = useCallback(async (canvas, url, options) => {
    if (!url) {
      console.debug('[CanvasEditor] addBackgroundImage skipped: no URL', options?.name);
      return;
    }
    const imageUrl = await fetchImageAsBlobUrl(url);
    try {
      const img = await fabric.FabricImage.fromURL(imageUrl, { crossOrigin: "anonymous" });
      if (!img) throw new Error('Fabric image creation returned empty object');
      const scale = Math.max(options.width / img.width, options.height / img.height);
      assignObjectDefaults(img, {
        left: options.left,
        top: options.top,
        scaleX: scale,
        scaleY: scale,
        selectable: false,
        evented: false,
        locked: true,
        name: options.name,
      });
      canvas.add(img);
      canvas.sendObjectToBack(img);
      console.debug('[CanvasEditor] addBackgroundImage added', options?.name, 'objects:', canvas.getObjects().length, 'internal:', canvas._objects?.length);
    } catch (error) {
      console.error('[CanvasEditor] addBackgroundImage failed:', error, url, options?.name);
      throw error;
    }
  }, [assignObjectDefaults]);

  const createInitialPage = useCallback(async (canvas) => {
    console.debug('[CanvasEditor] createInitialPage started', { width: canvas.width, height: canvas.height, internalObjects: canvas._objects?.length });
    const halfW = dims.width / 2;
    const design = page.design || createDefaultPageDesign("Default");

    const safeAddBackgroundImage = async (url, options) => {
      if (!url) {
        console.debug('[CanvasEditor] safeAddBackgroundImage skipped empty URL', options?.name);
        return;
      }
      try {
        await addBackgroundImage(canvas, url, options);
      } catch (error) {
        console.warn("Canvas background layer failed to load", error, url, options?.name);
      }
    };

    console.debug('[CanvasEditor] createInitialPage setting background color');
    canvas.setBackgroundColor("#1a1a2e", canvas.renderAll.bind(canvas));

    // If the page has a flattened edited image, use it as the page background
    if (page.editedImageUrl) {
      console.debug('[CanvasEditor] createInitialPage using editedImageUrl');
      await safeAddBackgroundImage(page.editedImageUrl, { left: 0, top: 0, width: dims.width, height: dims.height, name: "Page background" });
    } else if (page.finalCompositeImage?.s3Url) {
      console.debug('[CanvasEditor] createInitialPage using finalCompositeImage');
      await safeAddBackgroundImage(page.finalCompositeImage.s3Url, { left: 0, top: 0, width: dims.width, height: dims.height, name: "Page background" });
    } else {
      console.debug('[CanvasEditor] createInitialPage using fallback source images');
      await safeAddBackgroundImage(page.characterImage?.s3Url, { left: 0, top: 0, width: halfW, height: dims.height, name: "Locked image layer" });
      await safeAddBackgroundImage(page.backgroundImage?.s3Url, { left: halfW, top: 0, width: halfW, height: dims.height, name: "Locked background layer" });
    }
    console.debug('[CanvasEditor] createInitialPage after background objects', canvas.getObjects().length, canvas._objects?.length);

    const panelBg = design.palette?.panelBg || "rgba(0,0,0,0.55)";
    if (panelBg !== "none") {
      console.debug('[CanvasEditor] createInitialPage adding text panel');
      const panelW = halfW * ((design.container?.widthPercent || 85) / 100);
      const panelH = dims.height * ((design.container?.minHeightPercent || 60) / 100);
      canvas.add(assignObjectDefaults(new fabric.Rect({
        left: halfW + (halfW - panelW) / 2,
        top: (dims.height - panelH) / 2,
        width: panelW,
        height: panelH,
        fill: panelBg,
        rx: design.container?.radius || 12,
        ry: design.container?.radius || 12,
        opacity: 0.85,
      }), { name: "Text panel" }));
    }
    const plainText = (page.html || page.text || "").replace(/<[^>]+>/g, "").trim();
    if (plainText) {
      console.debug('[CanvasEditor] createInitialPage adding story text');
      canvas.add(assignObjectDefaults(new fabric.Textbox(plainText, {
        left: halfW + 40,
        top: dims.height * 0.15,
        width: halfW - 80,
        fontSize: orientation === "Landscape" ? 16 : orientation === "Square" ? 15 : 14,
        fontFamily: design.typography?.fontFamily || "Georgia, serif",
        fill: design.palette?.text || "#ffffff",
        textAlign: design.alignment?.textAlign || "center",
        lineHeight: design.typography?.lineHeight || 1.6,
      }), { name: "Story text" }));
    }
    console.debug('[CanvasEditor] createInitialPage done; objects count', canvas.getObjects().length, canvas._objects?.length);
  }, [addBackgroundImage, assignObjectDefaults, dims.height, dims.width, orientation, page]);

  useEffect(() => {
    let cancelled = false;
    const initCanvas = async () => {
      setLoading(true);
      try {
        await waitForFonts();
        if (cancelled) return;
        const canvasElement = canvasRef.current;
        if (!canvasElement) {
          console.error("Canvas element not found");
          showToast("Canvas element not found");
          onClose();
          return;
        }
        const canvas = new fabric.Canvas(canvasElement, {
          width: dims.width,
          height: dims.height,
          backgroundColor: "#1a1a2e",
          preserveObjectStacking: true,
          selection: true,
        });
        fabricRef.current = canvas;
        console.debug('[CanvasEditor] canvas created', { width: canvas.width, height: canvas.height, dims });
        const serverState = migrateCanvasState(page.canvasState);
        const draftRaw = localStorage.getItem(getDraftKey(storyId, page._id));
        const draftState = draftRaw ? migrateCanvasState(JSON.parse(draftRaw)) : null;
        const chosenState = draftState && (!serverState?.updatedAt || new Date(draftState.updatedAt) > new Date(serverState.updatedAt))
          ? draftState
          : serverState;
        // wait one frame to ensure canvas DOM is ready and measurements stable
        await new Promise((r) => requestAnimationFrame(r));

        if (canvas.width !== dims.width || canvas.height !== dims.height) {
          console.debug('[CanvasEditor] canvas dimensions were off, resetting', { currentWidth: canvas.width, currentHeight: canvas.height, expected: dims });
          canvas.setDimensions({ width: dims.width, height: dims.height });
        }

        const hasValidObjects = Array.isArray(chosenState?.fabricJson?.objects) && chosenState.fabricJson.objects.length > 0;
        if (hasValidObjects) {
          skipHistoryRef.current = true;
          try {
            const ok = await loadCanvasFromJson(canvas, chosenState.fabricJson);
            console.debug('[CanvasEditor] JSON load completed', { ok, canvasObjects: canvas.getObjects().length, internalObjects: canvas._objects?.length });
            // if load failed or produced no objects, fallback to initial page
            if (!ok || !canvas.getObjects() || canvas.getObjects().length === 0) {
              console.warn('Canvas JSON load empty or failed, creating initial page fallback');
              await createInitialPage(canvas);
            }
          } catch (err) {
            console.error('Error loading canvas JSON, falling back to initial page:', err);
            await createInitialPage(canvas);
          }
          canvas.getObjects().forEach((object) => assignObjectDefaults(object));
          skipHistoryRef.current = false;
        } else {
          console.debug('[CanvasEditor] no valid canvas JSON found; using initial page fallback', { chosenStateHasObjects: hasValidObjects, chosenState });
          skipHistoryRef.current = true;
          await createInitialPage(canvas);
          skipHistoryRef.current = false;
        }
        canvas.renderAll();
        const currentState = serialize();
        initialHashRef.current = currentState ? await hashJson(currentState.fabricJson) : "";
        pushHistory();
      } catch (error) {
        console.error("Canvas initialization failed:", error);
        showToast("Failed to load canvas editor");
        onClose();
        return;
      }
      if (!cancelled) {
        setLoading(false);
        requestAnimationFrame(fitCanvas);
      }
    };
    initCanvas();
    return () => {
      cancelled = true;
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
      resizeObserverRef.current?.disconnect();
      const canvas = fabricRef.current;
      if (canvas) {
        canvas.off();
        canvas.dispose();
        fabricRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!wrapperRef.current) return;
    resizeObserverRef.current = new ResizeObserver(fitCanvas);
    resizeObserverRef.current.observe(wrapperRef.current);
    window.addEventListener("resize", fitCanvas);
    return () => {
      resizeObserverRef.current?.disconnect();
      window.removeEventListener("resize", fitCanvas);
    };
  }, [fitCanvas]);

  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const onSelect = () => setActiveObject(canvas.getActiveObject());
    const onDeselect = () => setActiveObject(null);
    const onChange = (event) => {
      if (event?.target) assignObjectDefaults(event.target);
      pushHistory();
      scheduleAutosave();
      markLayerChange();
    };
    const onMoving = (event) => {
      const object = event.target;
      if (!object) return;
      const centerX = dims.width / 2;
      const centerY = dims.height / 2;
      if (Math.abs(object.getCenterPoint().x - centerX) < 8) object.set({ left: centerX - object.getScaledWidth() / 2 });
      if (Math.abs(object.getCenterPoint().y - centerY) < 8) object.set({ top: centerY - object.getScaledHeight() / 2 });
    };
    canvas.on("selection:created", onSelect);
    canvas.on("selection:updated", onSelect);
    canvas.on("selection:cleared", onDeselect);
    canvas.on("object:modified", onChange);
    canvas.on("object:added", onChange);
    canvas.on("object:removed", onChange);
    canvas.on("object:moving", onMoving);
    return () => {
      canvas.off("selection:created", onSelect);
      canvas.off("selection:updated", onSelect);
      canvas.off("selection:cleared", onDeselect);
      canvas.off("object:modified", onChange);
      canvas.off("object:added", onChange);
      canvas.off("object:removed", onChange);
      canvas.off("object:moving", onMoving);
    };
  }, [assignObjectDefaults, dims.height, dims.width, markLayerChange, pushHistory, scheduleAutosave]);

  const deleteSelected = useCallback(() => {
    const canvas = fabricRef.current;
    const obj = canvas?.getActiveObject();
    if (!canvas || !obj || obj.locked) return;
    canvas.remove(obj);
    canvas.discardActiveObject();
    canvas.renderAll();
  }, []);

  const duplicateSelected = useCallback(() => {
    const canvas = fabricRef.current;
    const obj = canvas?.getActiveObject();
    if (!canvas || !obj || obj.locked) return;
    obj.clone(CUSTOM_PROPS).then((cloned) => {
      assignObjectDefaults(cloned, { id: createId(), name: `${obj.name || obj.type} copy` });
      cloned.set({ left: (obj.left || 0) + 22, top: (obj.top || 0) + 22 });
      canvas.add(cloned);
      canvas.setActiveObject(cloned);
      canvas.renderAll();
    });
  }, [assignObjectDefaults]);

  useEffect(() => {
    const handler = (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target?.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) { e.preventDefault(); redo(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") { e.preventDefault(); duplicateSelected(); }
      if (e.key === "Delete" || e.key === "Backspace") {
        const obj = fabricRef.current?.getActiveObject();
        if (obj && !(obj instanceof fabric.IText && obj.isEditing)) { e.preventDefault(); deleteSelected(); }
      }
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        const obj = fabricRef.current?.getActiveObject();
        if (!obj || obj.locked) return;
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        obj.set({
          left: (obj.left || 0) + (e.key === "ArrowRight" ? step : e.key === "ArrowLeft" ? -step : 0),
          top: (obj.top || 0) + (e.key === "ArrowDown" ? step : e.key === "ArrowUp" ? -step : 0),
        });
        fabricRef.current.renderAll();
        pushHistory();
        scheduleAutosave();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [deleteSelected, duplicateSelected, pushHistory, redo, scheduleAutosave, undo]);

  const addText = () => {
    const canvas = fabricRef.current; if (!canvas) return;
    const text = assignObjectDefaults(new fabric.IText("Double-click to edit", {
      left: dims.width / 2 - 120,
      top: dims.height / 2 - 20,
      fontSize: 28,
      fontFamily: "Georgia, serif",
      fill: "#ffffff",
      shadow: new fabric.Shadow({ color: "rgba(0,0,0,0.45)", blur: 4, offsetX: 1, offsetY: 1 }),
    }), { name: "Text" });
    canvas.add(text); canvas.setActiveObject(text); canvas.renderAll();
  };

  const addShape = (type) => {
    const canvas = fabricRef.current; if (!canvas) return;
    const opts = { left: dims.width / 2 - 45, top: dims.height / 2 - 45, fill: "#7c3aed", opacity: 0.9 };
    const shape = type === "circle"
      ? new fabric.Circle({ ...opts, radius: 50 })
      : type === "triangle"
        ? new fabric.Triangle({ ...opts, width: 100, height: 86 })
        : new fabric.Rect({ ...opts, width: 110, height: 82, rx: 8, ry: 8 });
    assignObjectDefaults(shape, { name: type === "rect" ? "Rectangle" : type[0].toUpperCase() + type.slice(1) });
    canvas.add(shape); canvas.setActiveObject(shape); canvas.renderAll();
  };

  const addSticker = (emoji) => {
    const canvas = fabricRef.current; if (!canvas) return;
    const sticker = assignObjectDefaults(new fabric.IText(emoji, {
      left: dims.width / 2 - 28,
      top: dims.height / 2 - 28,
      fontSize: 56,
    }), { name: `Sticker ${emoji}` });
    canvas.add(sticker); canvas.setActiveObject(sticker); canvas.renderAll();
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const canvas = fabricRef.current; if (!canvas) return;
    try {
      await validateUpload(file);
      const objectUrl = URL.createObjectURL(file);
      const img = await fabric.FabricImage.fromURL(objectUrl, { crossOrigin: "anonymous" });
      URL.revokeObjectURL(objectUrl);
      const maxDim = Math.min(dims.width, dims.height) * 0.42;
      const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
      assignObjectDefaults(img, {
        left: dims.width / 2 - (img.width * scale) / 2,
        top: dims.height / 2 - (img.height * scale) / 2,
        scaleX: scale,
        scaleY: scale,
        name: file.name,
      });
      canvas.add(img); canvas.setActiveObject(img); canvas.renderAll();
    } catch (err) {
      showToast(err.message || "Failed to load image");
    }
  };

  const updateProp = (key, value) => {
    const canvas = fabricRef.current;
    const obj = canvas?.getActiveObject();
    if (!canvas || !obj || obj.locked) return;
    obj.set(key, value);
    canvas.renderAll();
    setActiveObject(obj);
    pushHistory();
    scheduleAutosave();
    markLayerChange();
  };

  const bringForward = () => {
    const c = fabricRef.current; const o = c?.getActiveObject();
    if (c && o && !o.locked) { c.bringObjectForward(o); c.renderAll(); pushHistory(); scheduleAutosave(); markLayerChange(); }
  };

  const sendBackward = () => {
    const c = fabricRef.current; const o = c?.getActiveObject();
    if (c && o && !o.locked) { c.sendObjectBackwards(o); c.renderAll(); pushHistory(); scheduleAutosave(); markLayerChange(); }
  };

  const toggleLock = () => {
    const obj = fabricRef.current?.getActiveObject(); if (!obj) return;
    const locked = !obj.locked;
    obj.set({
      locked,
      selectable: !locked,
      evented: !locked,
      lockMovementX: locked,
      lockMovementY: locked,
      lockRotation: locked,
      lockScalingX: locked,
      lockScalingY: locked,
    });
    fabricRef.current.renderAll();
    setActiveObject(obj);
    pushHistory();
    scheduleAutosave();
    markLayerChange();
  };

  const toggleVisibility = (object) => {
    object.set({ visible: object.visible === false });
    fabricRef.current.renderAll();
    pushHistory();
    scheduleAutosave();
    markLayerChange();
  };

  const handleSave = async () => {
    const canvas = fabricRef.current; if (!canvas) return;
    // guard: do not allow saving an empty canvas (prevents persisting blank states)
    if (!canvas.getObjects || canvas.getObjects().length === 0) {
      console.warn('[CanvasEditor] Save blocked: canvas has no objects');
      showToast('Canvas failed to initialize — nothing to save');
      return;
    }
    setSaving(true);
    try {
      await waitForFonts();
      const state = serialize();
      const canvasHash = await hashJson(state.fabricJson);
      const savePayload = { canvasState: state, canvasHash };
      if (canvasHash !== initialHashRef.current || !page.editedImageUrl) {
        const renderBlob = await canvasToBlob(canvas, { format: "webp", quality: EXPORT_QUALITY, multiplier: EXPORT_MULTIPLIER });
        if (!renderBlob || renderBlob.size === 0) {
          console.error('[CanvasEditor] Render produced empty blob; aborting save.');
          showToast('Render failed — blank image produced');
          setSaving(false);
          return;
        }
        const thumbMultiplier = THUMBNAIL_WIDTH / dims.width;
        const thumbnailBlob = await canvasToBlob(canvas, { format: "webp", quality: 0.82, multiplier: thumbMultiplier });
        if (!thumbnailBlob || thumbnailBlob.size === 0) {
          console.error('[CanvasEditor] Thumbnail render produced empty blob; aborting save.');
          showToast('Thumbnail generation failed');
          setSaving(false);
          return;
        }
        try {
          const uploadRes = await api.post(`/api/v1/story/${storyId}/page/${page._id}/canvas/upload-url`, {
            renderContentType: "image/webp",
            thumbnailContentType: "image/webp",
          });
          const uploadData = uploadRes.data?.data;
          await Promise.all([
            uploadBlobToSignedUrl(uploadData.render.uploadUrl, renderBlob),
            uploadBlobToSignedUrl(uploadData.thumbnail.uploadUrl, thumbnailBlob),
          ]);
          savePayload.editedImageUrl = uploadData.render.publicUrl;
          savePayload.editedThumbnailUrl = uploadData.thumbnail.publicUrl;
        } catch (signedUploadError) {
          console.warn("Signed canvas upload failed, falling back to API upload:", signedUploadError);
          const formData = new FormData();
          formData.append("canvasState", JSON.stringify(state));
          formData.append("canvasHash", canvasHash);
          formData.append("render", renderBlob, `page-${page.pageNumber || page._id}.webp`);
          formData.append("thumbnail", thumbnailBlob, `page-${page.pageNumber || page._id}-thumb.webp`);
          await api.put(`/api/v1/story/${storyId}/page/${page._id}/canvas`, formData);
          localStorage.removeItem(getDraftKey(storyId, page._id));
          showToast("Saved successfully");
          onSaved?.();
          setTimeout(onClose, 450);
          return;
        }
      }
      await api.put(`/api/v1/story/${storyId}/page/${page._id}/canvas`, savePayload);
      localStorage.removeItem(getDraftKey(storyId, page._id));
      showToast("Saved successfully");
      onSaved?.();
      setTimeout(onClose, 450);
    } catch (err) {
      showToast(err.response?.data?.message || err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const getLayers = () => {
    void layerTick;
    const canvas = fabricRef.current;
    if (!canvas) return [];
    return [...canvas.getObjects()].reverse().map((obj) => ({
      id: obj.id || createId(),
      name: obj.name || obj.type,
      type: obj.type,
      obj,
      locked: !!obj.locked,
      visible: obj.visible !== false,
    }));
  };

  const isTextObject = activeObject instanceof fabric.IText || activeObject instanceof fabric.Textbox;

  return (
    <div className="ce-overlay">
      <div className="ce-topbar">
        <div className="ce-topbar-left">
          <button className="ce-icon-btn" onClick={onClose} title="Close"><X size={18} /></button>
          <span className="ce-topbar-title">Canvas Editor</span>
          <span className="ce-topbar-page">Page {page.pageNumber}</span>
          <span className={`ce-autosave ce-autosave-${autosaveState}`}>{autosaveState === "idle" ? "Ready" : autosaveState}</span>
        </div>
        <div className="ce-topbar-right">
          <button className="ce-icon-btn" onClick={undo} disabled={!canUndo} title="Undo"><Undo2 size={16} /></button>
          <button className="ce-icon-btn" onClick={redo} disabled={!canRedo} title="Redo"><Redo2 size={16} /></button>
          <button className="ce-btn ce-btn-ghost" onClick={deleteSelected} disabled={!activeObject || activeObject.locked}><Trash2 size={14} />Delete</button>
          <button className="ce-btn ce-btn-primary" onClick={handleSave} disabled={saving}>{saving ? <Loader size={14} className="animate-spin" /> : <Save size={14} />}{saving ? "Saving..." : "Save & Apply"}</button>
        </div>
      </div>

      <div className="ce-main">
        <div className="ce-toolbar">
          <div className="ce-tabs">
            {["elements", "text", "layers"].map((tab) => (
              <button key={tab} className={activeTab === tab ? "active" : ""} onClick={() => setActiveTab(tab)}>{tab}</button>
            ))}
          </div>

          {activeTab === "elements" && (
            <>
              <div className="ce-tool-section">
                <div className="ce-tool-section-title">Add Elements</div>
                <div className="ce-tool-grid">
                  <button className="ce-tool-item" onClick={addText}><Type size={18} /><span>Text</span></button>
                  <button className="ce-tool-item" onClick={() => addShape("rect")}><Square size={18} /><span>Rectangle</span></button>
                  <button className="ce-tool-item" onClick={() => addShape("circle")}><Circle size={18} /><span>Circle</span></button>
                  <button className="ce-tool-item" onClick={() => addShape("triangle")}><Star size={18} /><span>Triangle</span></button>
                </div>
              </div>
              <div className="ce-tool-section">
                <div className="ce-tool-section-title">Upload Image</div>
                <label className="ce-tool-item ce-upload-tile">
                  <Upload size={18} /><span>Choose File</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={handleImageUpload} />
                </label>
              </div>
              <div className="ce-tool-section">
                <div className="ce-tool-section-title">Stickers</div>
                <div className="ce-sticker-grid">{STICKERS.map((s) => <button key={s} className="ce-sticker-item" onClick={() => addSticker(s)}>{s}</button>)}</div>
              </div>
              <div className="ce-tool-section">
                <div className="ce-tool-section-title">Shape Fill</div>
                <div className="ce-color-row">
                  {SHAPE_COLORS.map((c) => <button key={c} className={`ce-color-swatch ${activeObject?.fill === c ? "active" : ""}`} style={{ backgroundColor: c }} onClick={() => updateProp("fill", c)} />)}
                  <input type="color" className="ce-color-input" value={activeObject?.fill || "#7c3aed"} onChange={(e) => updateProp("fill", e.target.value)} />
                </div>
              </div>
            </>
          )}

          {activeTab === "text" && (
            <>
              <div className="ce-tool-section">
                <div className="ce-tool-section-title">Text Properties</div>
                <label className="ce-field-label">Font Family</label>
                <select className="ce-select" value={activeObject?.fontFamily || ""} onChange={(e) => updateProp("fontFamily", e.target.value)} disabled={!isTextObject}>
                  {FONT_PRESETS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              </div>
              <div className="ce-tool-section">
                <label className="ce-field-label">Font Size</label>
                <div className="ce-range-row">
                  <input type="range" className="ce-range" min="10" max="96" value={activeObject?.fontSize || 24} disabled={!isTextObject} onChange={(e) => updateProp("fontSize", parseInt(e.target.value, 10))} />
                  <span className="ce-range-value">{activeObject?.fontSize || 24}px</span>
                </div>
              </div>
              <div className="ce-tool-section">
                <label className="ce-field-label">Text Color</label>
                <div className="ce-color-row">
                  {TEXT_COLORS.map((c) => <button key={c} className={`ce-color-swatch ${activeObject?.fill === c ? "active" : ""}`} style={{ backgroundColor: c }} onClick={() => updateProp("fill", c)} />)}
                  <input type="color" className="ce-color-input" value={activeObject?.fill || "#ffffff"} onChange={(e) => updateProp("fill", e.target.value)} />
                </div>
              </div>
              <div className="ce-tool-section">
                <label className="ce-field-label">Style</label>
                <div className="ce-inline-actions">
                  <button className={`ce-icon-btn ${activeObject?.fontWeight === "bold" ? "active" : ""}`} disabled={!isTextObject} onClick={() => updateProp("fontWeight", activeObject?.fontWeight === "bold" ? "normal" : "bold")}><Bold size={14} /></button>
                  <button className={`ce-icon-btn ${activeObject?.fontStyle === "italic" ? "active" : ""}`} disabled={!isTextObject} onClick={() => updateProp("fontStyle", activeObject?.fontStyle === "italic" ? "normal" : "italic")}><Italic size={14} /></button>
                  <button className={`ce-icon-btn ${activeObject?.underline ? "active" : ""}`} disabled={!isTextObject} onClick={() => updateProp("underline", !activeObject?.underline)}><Underline size={14} /></button>
                </div>
              </div>
              <div className="ce-tool-section">
                <label className="ce-field-label">Alignment</label>
                <div className="ce-inline-actions">
                  <button className={`ce-icon-btn ${activeObject?.textAlign === "left" ? "active" : ""}`} disabled={!isTextObject} onClick={() => updateProp("textAlign", "left")}><AlignLeft size={14} /></button>
                  <button className={`ce-icon-btn ${activeObject?.textAlign === "center" ? "active" : ""}`} disabled={!isTextObject} onClick={() => updateProp("textAlign", "center")}><AlignCenter size={14} /></button>
                  <button className={`ce-icon-btn ${activeObject?.textAlign === "right" ? "active" : ""}`} disabled={!isTextObject} onClick={() => updateProp("textAlign", "right")}><AlignRight size={14} /></button>
                </div>
              </div>
            </>
          )}

          {activeTab === "layers" && (
            <div className="ce-tool-section ce-layer-section">
              <div className="ce-tool-section-title">Layers</div>
              {getLayers().map((layer) => (
                <div key={layer.id} className={`ce-layer-item ${fabricRef.current?.getActiveObject() === layer.obj ? "active" : ""}`} onClick={() => { fabricRef.current?.setActiveObject(layer.obj); fabricRef.current?.renderAll(); setActiveObject(layer.obj); }}>
                  <div className="ce-layer-thumb">{layer.type === "i-text" || layer.type === "textbox" ? "T" : layer.type === "image" ? "IMG" : "OBJ"}</div>
                  <span className="ce-layer-name">{layer.name}</span>
                  <button className="ce-layer-icon" onClick={(e) => { e.stopPropagation(); toggleVisibility(layer.obj); }}>{layer.visible ? <Eye size={12} /> : <EyeOff size={12} />}</button>
                  {layer.locked && <Lock size={12} />}
                </div>
              ))}
              {getLayers().length === 0 && <div className="ce-props-empty">No objects yet</div>}
            </div>
          )}
        </div>

        <div className="ce-canvas-area" ref={wrapperRef}>
          {loading && <div className="ce-loading"><div className="ce-spinner" /><span>Loading canvas...</span></div>}
          <div className="ce-canvas-wrapper" style={{ display: loading ? "none" : "block" }}><canvas ref={canvasRef} /></div>
          {saving && <div className="ce-saving-overlay"><div className="ce-spinner" /><span className="ce-saving-text">Saving your design...</span></div>}
        </div>

        <div className="ce-props-panel">
          {activeObject ? (
            <>
              <div className="ce-tool-section">
                <div className="ce-tool-section-title">Selected Object</div>
                <p className="ce-object-name">{activeObject.name || activeObject.type}</p>
                <div className="ce-inline-actions">
                  <button className="ce-icon-btn" onClick={duplicateSelected} title="Duplicate" disabled={activeObject.locked}><Copy size={14} /></button>
                  <button className="ce-icon-btn" onClick={bringForward} title="Bring Forward" disabled={activeObject.locked}><ChevronUp size={14} /></button>
                  <button className="ce-icon-btn" onClick={sendBackward} title="Send Backward" disabled={activeObject.locked}><ChevronDown size={14} /></button>
                  <button className="ce-icon-btn" onClick={toggleLock} title={activeObject.locked ? "Unlock" : "Lock"}>{activeObject.locked ? <Unlock size={14} /> : <Lock size={14} />}</button>
                  <button className="ce-icon-btn ce-danger-icon" onClick={deleteSelected} title="Delete" disabled={activeObject.locked}><Trash2 size={14} /></button>
                </div>
              </div>
              <div className="ce-tool-section">
                <label className="ce-field-label">Opacity</label>
                <div className="ce-range-row">
                  <input type="range" className="ce-range" min="0" max="1" step="0.05" value={activeObject?.opacity ?? 1} disabled={activeObject.locked} onChange={(e) => updateProp("opacity", parseFloat(e.target.value))} />
                  <span className="ce-range-value">{Math.round((activeObject?.opacity ?? 1) * 100)}%</span>
                </div>
              </div>
            </>
          ) : (
            <div className="ce-props-empty"><Layers size={24} /><span>Select an object to edit its properties</span></div>
          )}
        </div>
      </div>

      {toast && <div className="ce-toast">{toast}</div>}
    </div>
  );
}
