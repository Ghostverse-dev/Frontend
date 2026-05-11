import { useEffect, useState, useContext, useRef, useCallback, useMemo } from "react";
import api from "../../services/axiosInstance";
import { AppContext } from "../../context/AppContext";
import { useParams } from "react-router-dom";
import {
  ChevronLeft, ChevronRight, BadgeCheck, Upload, X, Loader2,
  Trash2, ImagePlus, Sparkles, BookOpen, Palette, Users, FileText, Wand2,
} from "lucide-react";
import { ProgressStep3 } from '../helperComponents/Steps.jsx';
import storyImage from "../../assets/images/story-image-1.jpg";
import GhostLogo from "../../assets/images/Ghostlogo1.png";
import { decryptId, encryptId } from '../../utils/cryptoHelpers';
import { trackViewContent } from '../../utils/metaPixel';
import Joyride from 'react-joyride';
import { useTour } from '../../hooks/useTour';
import { templateSelectionTourSteps, tourStyles } from '../../config/tourSteps';
import ArtStyleSelector from '../helperComponents/ArtStyleSelector.jsx';

// ─── Constants (hoisted outside component to avoid recreation on every render) ───

const TEMPLATES = [
  { name: "Landscape", size: "6×9", aspect: "landscape", icon: "🖼️" },
  { name: "Portrait",  size: "9×6", aspect: "portrait",  icon: "📱" },
  { name: "Square",    size: "8×8", aspect: "square",    icon: "⬜" },
];

const PAGE_OPTIONS = [11, 17, 23];

const GENRE_DESCRIPTIONS = {
  "Fantasy":            "A magical world ✨",
  "Adventure":          "Full of wonder & discovery 🌍",
  "Family":             "Warm & close to home ❤️",
  "Mystery":            "With a little intrigue 🌙",
  "Housewarming":       "A new beginning 🏡",
  "Corporate Promotion":"Ambition & achievement 🏆",
  "Marriage":           "A love story 💫",
  "Baby Shower":        "New life, new love 🌸",
  "Birthday":           "A celebration of them 🎂",
  "Sci-Fi":             "Boundless & imaginative 🚀",
};

const EMPTY_CHAR = () => ({ name: "", details: "", imageUrl: null, imageFile: null });

// ─── Utilities ───────────────────────────────────────────────────────────────

// Simple word-level diff: returns array of { word, type: 'same'|'added' }
const computeWordDiff = (oldText = "", newText = "") => {
  const oldWords = oldText.split(/\s+/).filter(Boolean);
  const newWords = newText.split(/\s+/).filter(Boolean);
  let oi = 0;
  return newWords.map((word) => {
    let found = false;
    for (let s = oi; s < oldWords.length && s < oi + 5; s++) {
      if (oldWords[s] === word) { oi = s + 1; found = true; break; }
    }
    return { word, type: found ? "same" : "added" };
  });
};

// ─── SectionCard ─────────────────────────────────────────────────────────────

const SectionCard = ({ icon, title, subtitle, headerRight, children, className = "" }) => (
  <div
    className={`relative rounded-2xl border border-gray-800/80 bg-gradient-to-b from-gray-900/60 to-gray-950/80 backdrop-blur-sm p-5 md:p-6 ${className}`}
    style={{ boxShadow: "0 0 40px rgba(147,51,234,0.03), 0 1px 3px rgba(0,0,0,0.4)" }}
  >
    <div className="flex items-start justify-between mb-4">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-purple-600/15 flex items-center justify-center flex-shrink-0">
          {icon}
        </div>
        <div>
          <h2 className="text-base md:text-lg font-semibold text-white tracking-tight">{title}</h2>
          {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {headerRight && <div className="flex items-center gap-2">{headerRight}</div>}
    </div>
    {children}
  </div>
);

// ─── CharacterCard (extracted to prevent full-list re-renders) ────────────────

const CharacterCard = ({
  char, index, total, loading, uploadingIndex,
  cardErrors, onUpload, onRemoveImage, onRemoveCard, onNameChange, charImageRefs,
}) => {
  const isUploading = uploadingIndex === index;
  const err = cardErrors[index];
  const isLocked = !!(char.name.trim() && char.imageUrl);

  return (
    <div className={`group relative rounded-xl border p-2.5 flex flex-col items-center gap-2 transition-all ${
      isLocked
        ? 'border-purple-500/30 bg-purple-950/10'
        : 'border-gray-800/80 bg-gray-900/40 hover:border-gray-700'
    }`}>
      {total > 1 && (
        <button
          onClick={() => onRemoveCard(index)}
          disabled={loading}
          className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-600/90 hover:bg-red-500 rounded-full flex items-center justify-center transition z-10 opacity-0 group-hover:opacity-100"
          title="Remove character"
        >
          <X size={10} className="text-white" />
        </button>
      )}

      <div className="relative w-full">
        <input
          type="file"
          accept="image/*"
          className="hidden"
          ref={(el) => { charImageRefs.current[index] = el; }}
          onChange={(e) => onUpload(index, e.target.files)}
        />
        <button
          type="button"
          onClick={() => !isLocked && charImageRefs.current[index]?.click()}
          disabled={loading || isUploading || !char.name.trim() || isLocked}
          title={isLocked ? `${char.name} is set — remove image to change` : char.name.trim() ? `Upload photo for ${char.name}` : "Enter character name first"}
          className={`w-full aspect-square rounded-lg border transition-all flex flex-col items-center justify-center overflow-hidden ${
            isLocked
              ? 'border-purple-500/30 cursor-default'
              : 'border-dashed border-gray-700/60 hover:border-purple-500/50 bg-gray-950/40 disabled:opacity-40 disabled:cursor-not-allowed'
          }`}
        >
          {isUploading ? (
            <Loader2 size={24} className="text-purple-400 animate-spin" />
          ) : char.imageUrl ? (
            <img src={char.imageUrl} alt={char.name} className="w-full h-full object-cover" />
          ) : (
            <>
              <Upload size={20} className="text-gray-600 mb-1" />
              <span className="text-gray-600 text-[10px]">Upload Photo</span>
            </>
          )}
        </button>
        {char.imageUrl && (
          <button
            onClick={() => onRemoveImage(index)}
            className="absolute top-1 left-1 w-5 h-5 bg-red-600/80 rounded-full flex items-center justify-center hover:bg-red-500 transition opacity-0 group-hover:opacity-100"
            title="Remove image"
          >
            <X size={10} className="text-white" />
          </button>
        )}
      </div>

      <input
        type="text"
        placeholder={`Character ${index + 1}`}
        value={char.name}
        onChange={(e) => onNameChange(index, e.target.value)}
        disabled={loading || isLocked}
        className={`w-full border rounded-lg px-2.5 py-1.5 text-xs text-center focus:outline-none transition placeholder-gray-600 ${
          isLocked
            ? 'bg-purple-950/20 border-purple-500/20 text-purple-200 cursor-default'
            : 'bg-gray-950/40 border-gray-800/60 text-white focus:border-purple-500/50'
        }`}
      />

      {err && <p className="text-red-400 text-[9px] text-center w-full leading-tight">⚠️ {err}</p>}
      {!err && isLocked  && <p className="text-purple-400/70 text-[9px] text-center flex items-center gap-0.5"></p>}
      {!err && !isLocked && char.imageUrl  && <p className="text-green-500/70 text-[9px] truncate w-full text-center">✅ Uploaded</p>}
      {!err && !isLocked && !char.imageUrl && char.name.trim()  && <p className="text-gray-600 text-[9px] text-center">📷 Add photo</p>}
      {!err && !isLocked && !char.imageUrl && !char.name.trim() && <p className="text-yellow-600/60 text-[9px] text-center">✏️ Name first</p>}
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const TemplateSelection = () => {
  const { storyId: rawId } = useParams();
  const { navigateTo, usageLeft, fetchUsageLeft } = useContext(AppContext);

  const storyIdParam = useMemo(() => (rawId ? decryptId(rawId) : null), [rawId]);

  const [selectedTemplate, setSelectedTemplate] = useState(0);
  const [storyData, setStoryData]               = useState(null);
  const [loading, setLoading]                   = useState(false);
  const [previewImages, setPreviewImages]       = useState(null);
  const [error, setError]                       = useState(null);
  const [numPages, setNumPages]                 = useState(11);
  const [artStyles, setArtStyles]               = useState([]);
  const [selectedArtStyle, setSelectedArtStyle] = useState("");
  const [memoryText, setMemoryText]             = useState("");
  const [showMemory, setShowMemory]             = useState(false);
  const [blendingMemory, setBlendingMemory]     = useState(false);
  const [memoryBlended, setMemoryBlended]       = useState(false);
  const [preBlendGist, setPreBlendGist]         = useState(null);
  const [showHighlight, setShowHighlight]       = useState(false);

  // Characters
  const [characterEntries, setCharacterEntries] = useState([]);
  const [numCharacters, setNumCharacters]       = useState(0);
  const [uploadingIndex, setUploadingIndex]     = useState(-1);
  const [cardErrors, setCardErrors]             = useState({});
  const charImageRefs = useRef([]);

  // Reference library
  const [refCharacters, setRefCharacters]   = useState([]);
  // eslint-disable-next-line no-unused-vars
  const [refUploading, setRefUploading]     = useState(false);
  const [refUploadName, setRefUploadName]   = useState("");
  const [deletingKey, setDeletingKey]       = useState(null);
  const refFileInput = useRef(null);

  const { run, stepIndex, startTour, handleJoyrideCallback, shouldShowTour } = useTour("template_selection");

  // ── Initialisation ──────────────────────────────────────────────────────────

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { fetchUsageLeft?.(); }, []);

  useEffect(() => {
    trackViewContent({ content_type: "template_selection", content_name: "Template Selection" });
  }, []);

  useEffect(() => {
    if (!loading) {
      const t = setTimeout(() => { if (shouldShowTour()) startTour(); }, 800);
      return () => clearTimeout(t);
    }
  }, [shouldShowTour, startTour, loading]);

  // Fetch story
  useEffect(() => {
    const fetchStoryData = async () => {
      try {
        const { data } = await api.get(`/api/v1/story/${storyIdParam}`);
        const story = data.data.story;
        setStoryData(story);

        setNumPages(PAGE_OPTIONS.includes(story?.numOfPages) ? story.numOfPages : 11);
        if (story?.artStyle)  setSelectedArtStyle(story.artStyle);
        if (story?.memory)  { setMemoryText(story.memory); setShowMemory(true); }

        // Character entries - prioritized: 1. charNames, 2. characterDetails, 3. numCharacters
        const charNames = story?.charNames || [];
        const existingChars = story?.characterDetails || [];
        const numFromStory = story?.numCharacters || 0;

        let initialEntries = [];

        if (charNames.length > 0) {
          initialEntries = charNames.map(name => ({
            name: name.replace(/_/g, " "), // Convert syed_abdul_rahim -> syed abdul rahim
            details: "",
            imageUrl: null,
            imageFile: null
          }));
        } else if (existingChars.length > 0) {
          initialEntries = existingChars.map(c => ({
            name: (c.name || "").replace(/_/g, " "),
            details: c.details || "",
            imageUrl: c.imageUrl || null,
            imageFile: null
          }));
        } else if (numFromStory > 0) {
          initialEntries = Array.from({ length: numFromStory }, EMPTY_CHAR);
        }

        if (initialEntries.length > 0) {
          setNumCharacters(initialEntries.length);
          setCharacterEntries(initialEntries);
        }

        // Preview images
        if (story?.previewImages) {
          setPreviewImages(
            story.previewImages.reduce((acc, img) => {
              if (img.orientation) acc[img.orientation] = img;
              return acc;
            }, {})
          );
        }
      } catch (err) {
        console.error("Error fetching story data:", err);
      }
    };
    fetchStoryData();
  }, [storyIdParam]);

  // Fetch ref characters
  useEffect(() => {
    const fetchRefCharacters = async () => {
      try {
        const { data } = await api.get("/api/v1/characters/ref/list");
        setRefCharacters(
          (data.data?.characters || []).map((c) => ({
            name: c.name || c.character_name || "",
            url:  c.url  || c.image_url      || "",
            key:  c.key  || c.s3_object_key  || "",
            id:   c.id   || c.character_id   || "",
          }))
        );
      } catch (err) {
        console.error("Failed to fetch ref characters:", err);
      }
    };
    fetchRefCharacters();
  }, []);

  // Auto-fill character images from ref list
  useEffect(() => {
    if (!refCharacters.length || !characterEntries.length) return;
    setCharacterEntries((prev) => {
      let changed = false;
      const updated = prev.map((entry) => {
        if (!entry.name.trim() || entry.imageUrl) return entry;
        
        // Normalize names (remove underscores and multiple spaces) for matching
        const normalize = (s) => s.trim().toLowerCase().replace(/[_\s]+/g, ' ');
        const entryNameNorm = normalize(entry.name);
        
        const match = refCharacters.find(
          (rc) => normalize(rc.name) === entryNameNorm
        );
        if (!match) return entry;
        changed = true;
        return { ...entry, imageUrl: match.url, imageFile: null };
      });
      return changed ? updated : prev;
    });
  }, [refCharacters, characterEntries]);

  // Fetch art styles
  useEffect(() => {
    api.get("/api/v1/writing-style/art-styles")
      .then(({ data }) => setArtStyles(data.data?.art_styles || []))
      .catch((err) => console.error("Failed to load art styles", err));
  }, []);

  console.log("artStyles", artStyles);

  // ── Derived values ──────────────────────────────────────────────────────────

  const genreSubtitle = useMemo(() => {
    const genres = Array.isArray(storyData?.genres) && storyData.genres.length
      ? storyData.genres
      : storyData?.genre ? [storyData.genre] : [];
    return genres.length
      ? genres.map((g) => `${g} — ${GENRE_DESCRIPTIONS[g] || ""}`).join("  ·  ")
      : "—";
  }, [storyData?.genres, storyData?.genre]);

  const wordDiff = useMemo(
    () => (showHighlight && preBlendGist != null ? computeWordDiff(preBlendGist, storyData?.gist) : []),
    [showHighlight, preBlendGist, storyData?.gist]
  );

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleBlendMemory = useCallback(async () => {
    if (memoryText.trim().length < 5) { setError("Please enter a memory (at least 5 characters)."); return; }
    if ((storyData?.gist || "").trim().length < 10) { setError("Story draft is too short to blend a memory into."); return; }

    const oldGist = storyData.gist;
    setPreBlendGist(oldGist);
    setBlendingMemory(true);
    setError(null);
    setMemoryBlended(false);
    setShowHighlight(false);

    try {
      const { data } = await api.post(`/api/v1/story/${storyIdParam}/blend-memory`, { memory: memoryText.trim() });
      if (data?.data?.gist) {
        setStoryData((prev) => ({ ...prev, gist: data.data.gist }));
        setMemoryBlended(true);
        setShowHighlight(true);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to blend memory into story draft.");
    } finally {
      setBlendingMemory(false);
    }
  }, [memoryText, storyData?.gist, storyIdParam]);

  // eslint-disable-next-line no-unused-vars
  const handleRefUpload = useCallback(async (file) => {
    if (!file || !refUploadName.trim()) { setError("Please enter a character name before uploading."); return; }

    const nameLC = refUploadName.trim().toLowerCase();
    if (refCharacters.some((rc) => rc.name.trim().toLowerCase() === nameLC)) {
      setError(`A character named "${refUploadName}" already exists. Delete it first to re-upload.`);
      return;
    }

    setRefUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("character_name", refUploadName.trim());
      const res = await api.post("/api/v1/characters/ref/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      // Normalize and add to list
      const d = res.data.data;
      // if (import.meta.env.DEV) console.log("Ref upload response data:", d);
      setRefCharacters(prev => [...prev, {
        name: d.character_name || d.name || "",
        url: d.image_url || d.url || "",
        key: d.s3_object_key || d.key || d.s3_key || "",
        id: d.character_id || d.id || "",
      }]);
      setRefUploadName("");
      if (refFileInput.current) refFileInput.current.value = "";
    } catch (err) {
      setError(err.response?.data?.message || "Failed to upload character image.");
    } finally {
      setRefUploading(false);
    }
  }, [refUploadName, refCharacters]);

  // Delete a character reference image via API
  const handleRefDelete = useCallback(async (key) => {
    if (!key) {
      setError("Cannot delete: Image is still processing or missing key. Please refresh the page.");
      return;
    }
    if (deletingKey) return;
    
    // Find the character name before deleting so we can clear it from entries
    const deletedChar = refCharacters.find(c => c.key === key);
    setDeletingKey(key);
    try {
      await api.delete("/api/v1/characters/ref/delete", { params: { key } });
      setRefCharacters((prev) => prev.filter((c) => c.key !== key));
      if (deletedChar) {
        const nameLC = deletedChar.name.trim().toLowerCase();
        setCharacterEntries((prev) =>
          prev.map((entry) =>
            entry.name.trim().toLowerCase() === nameLC ? EMPTY_CHAR() : entry
          )
        );
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete character image.");
    } finally {
      setDeletingKey(null);
    }
  }, [deletingKey, refCharacters]);

  const handleSelectRefCharacter = useCallback((refChar) => {
    setCharacterEntries((prev) => {
      const normalize = (s) => s.trim().toLowerCase().replace(/[_\s]+/g, ' ');
      const nameNorm = normalize(refChar.name);

      // Update existing match
      const existIdx = prev.findIndex((c) => normalize(c.name) === nameNorm);
      if (existIdx >= 0) {
        const updated = [...prev];
        updated[existIdx] = { ...updated[existIdx], imageUrl: refChar.url, imageFile: null };
        return updated;
      }
      // Fill first empty slot
      const emptyIdx = prev.findIndex((c) => !c.name.trim());
      if (emptyIdx >= 0) {
        const updated = [...prev];
        updated[emptyIdx] = { ...updated[emptyIdx], name: refChar.name, imageUrl: refChar.url, imageFile: null };
        return updated;
      }
      // Append if under limit
      if (prev.length < 4) {
        setNumCharacters(prev.length + 1);
        return [...prev, { name: refChar.name, details: "", imageUrl: refChar.url, imageFile: null }];
      }
      return prev;
    });
    if (numCharacters === 0) setNumCharacters(1);
  }, [numCharacters]);

  const handleUnselectRefCharacter = useCallback((refChar) => {
    const normalize = (s) => s.trim().toLowerCase().replace(/[_\s]+/g, ' ');
    const nameNorm = normalize(refChar.name);
    setCharacterEntries((prev) => {
      const updated = prev.filter((c) => normalize(c.name) !== nameNorm);
      if (updated.length < prev.length) setNumCharacters(Math.max(updated.length, 0));
      return updated;
    });
  }, []);

  const handleCharacterImageUpload = useCallback(async (index, files) => {
    if (!files?.length) return;
    const file  = files[0];
    const entry = characterEntries[index];

    if (!entry.name.trim()) {
      setCardErrors((prev) => ({ ...prev, [index]: "Please enter a character name first." }));
      return;
    }

    const nameLC = entry.name.trim().toLowerCase();
    const existing = refCharacters.find((rc) => rc.name.trim().toLowerCase() === nameLC);
    if (existing) {
      setCharacterEntries((prev) => {
        const updated = [...prev];
        updated[index] = { ...updated[index], imageUrl: existing.url, imageFile: null };
        return updated;
      });
      setCardErrors((prev) => ({
        ...prev,
        [index]: `"${entry.name}" already exists in your character library. Click the card in the reference section to use it.`,
      }));
      return;
    }

    setUploadingIndex(index);
    setCardErrors((prev) => ({ ...prev, [index]: null }));
    setCharacterEntries((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], imageUrl: URL.createObjectURL(file), imageFile: file };
      return updated;
    });

    try {
      const refFd = new FormData();
      refFd.append("file", file);
      refFd.append("character_name", entry.name.trim());
      const refRes = await api.post("/api/v1/characters/ref/upload", refFd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const d = refRes.data.data;
      // if (import.meta.env.DEV) console.log("Inline character upload response data:", d);
      setRefCharacters(prev => [...prev, {
        name: d.character_name || d.name || entry.name.trim(),
        url: d.image_url || d.url || "",
        key: d.s3_object_key || d.key || d.s3_key || "",
        id: d.character_id || d.id || "",
      }]);
    } catch (err) { // eslint-disable-line no-unused-vars
      setCardErrors((prev) => ({ ...prev, [index]: "Failed to upload image. Please try again." }));
    } finally {
      setUploadingIndex(-1);
    }
  }, [characterEntries, refCharacters]);

  const handleCharNameChange = useCallback((index, newName) => {
    setCharacterEntries((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], name: newName };
      if (newName.trim() && !updated[index].imageUrl) {
        const match = refCharacters.find((rc) => rc.name.trim().toLowerCase() === newName.trim().toLowerCase());
        if (match) updated[index] = { ...updated[index], imageUrl: match.url, imageFile: null };
      }
      return updated;
    });
  }, [refCharacters]);

  const handleRemoveCharCard = useCallback((index) => {
    setCharacterEntries((prev) => prev.filter((_, i) => i !== index));
    setNumCharacters((prev) => Math.max(prev - 1, 1));
  }, []);

  const handleRemoveCharImage = useCallback((index) => {
    setCharacterEntries((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], imageUrl: null, imageFile: null, details: "" };
      return updated;
    });
  }, []);

  const handleSetNumCharacters = useCallback((count) => {
    setNumCharacters(count);
    setCharacterEntries((prev) => {
      if (prev.length === count) return prev;
      if (prev.length > count)  return prev.slice(0, count);
      return [...prev, ...Array.from({ length: count - prev.length }, EMPTY_CHAR)];
    });
  }, []);

  const handleAddCharacter = useCallback(() => {
    setCharacterEntries((prev) => [...prev, EMPTY_CHAR()]);
    setNumCharacters((prev) => prev + 1);
  }, []);

  // ── Submit ──────────────────────────────────────────────────────────────────

  const handleSubmit = useCallback(async () => {
    if (characterEntries.some((c) => !c.name.trim())) {
      setError("Please provide names for all characters.");
      return;
    }
    if (characterEntries.some((c) => !c.imageUrl)) {
      setError("Please upload an image for all characters.");
      return;
    }
    if (!selectedArtStyle) {
      setError("Please select an art style for your story.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1) Batch-save all fields in a single request
      const formattedCharNames = characterEntries
        .map((c) => c.name.trim().toLowerCase().replace(/\s+/g, '_'))
        .filter(Boolean);
      
      const charDetails = characterEntries.map((c) => ({
        name: c.name.trim().toLowerCase().replace(/\s+/g, '_'),
        details: ""
      }));

      const updates = {
        gist:             storyData?.gist || "",
        numOfPages:       numPages,
        characterDetails: charDetails,
        charNames:        formattedCharNames,
        numCharacters:    formattedCharNames.length,
      };

      if (selectedArtStyle) updates.artStyle = selectedArtStyle;
      if (memoryText.trim()) updates.memory = memoryText.trim();

      await api.patch(`/api/v1/story/${storyIdParam}/fields`, updates);

      // 2) Generate story
      await api.post("/api/v1/story/create", {
        storyId:       storyIdParam,
        genres:        storyData?.genres || (storyData?.genre ? [storyData.genre] : []),
        numCharacters: formattedCharNames.length,
        characterNames: formattedCharNames,
        numPages,
        artStyle:      selectedArtStyle,
        orientation:   TEMPLATES[selectedTemplate].name,
      });

      navigateTo(`/storypreview/${encryptId(storyIdParam)}`);
    } catch (err) {
      setError(err?.response?.data?.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [characterEntries, storyIdParam, storyData, selectedArtStyle, numPages, memoryText, selectedTemplate, navigateTo]);

  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-black relative overflow-hidden">
      {/* Background ambient effects */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(147,51,234,0.05) 0%, transparent 70%)" }} />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(168,85,247,0.04) 0%, transparent 70%)" }} />
      </div>

      <Joyride
        steps={templateSelectionTourSteps}
        run={run}
        stepIndex={stepIndex}
        continuous showProgress showSkipButton
        callback={handleJoyrideCallback}
        styles={tourStyles}
        locale={{ back: "Back", close: "Close", last: "Finish Tour", next: "Next", skip: "Skip Tour" }}
      />

      <div className="relative z-10 px-4 md:px-8 py-6 max-w-7xl mx-auto">
        <ProgressStep3 />

        <div className="text-center mt-6 mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
            Customize Your{" "}
            <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">Storybook</span>
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-6">

          {/* ── LEFT COLUMN ── */}
          <div className="flex flex-col gap-5">

            {/* Story Theme */}
            <SectionCard icon={<BookOpen size={18} className="text-purple-400" />} title="Story Theme" subtitle={genreSubtitle}>
              <div className="mt-2">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-300 flex items-center gap-1.5">
                    <FileText size={14} className="text-purple-400/70" />
                    Story Draft
                    <span className="text-[10px] text-gray-600 font-normal ml-1">
                      ({(storyData?.gist || "").trim() ? (storyData?.gist || "").trim().split(/\s+/).length : 0} words)
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowMemory((v) => !v)}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-medium transition-all border ${
                      showMemory
                        ? "bg-purple-600/20 border-purple-500/40 text-purple-300"
                        : "bg-gray-800/40 border-gray-700/60 text-gray-500 hover:text-purple-400 hover:border-purple-500/40"
                    }`}
                  >
                    💭 {showMemory ? "Hide Memory" : "+ Memory"}
                  </button>
                </div>

                {showHighlight && preBlendGist != null ? (
                  <div className="relative">
                    <div className="text-xs md:text-sm leading-relaxed border border-purple-500/30 rounded-xl w-full p-3 md:p-4 bg-gray-900/60 min-h-[100px] whitespace-pre-wrap" style={{ lineHeight: "1.8" }}>
                      {wordDiff.map((item, i) => (
                        <span key={i}>
                          {item.type === "added" ? (
                            <span className="text-white font-medium rounded px-0.5" style={{
                              background: "linear-gradient(135deg, rgba(147,51,234,0.35) 0%, rgba(236,72,153,0.25) 100%)",
                              boxShadow: "0 0 8px rgba(147,51,234,0.3)",
                              borderBottom: "2px solid rgba(168,85,247,0.6)",
                            }}>{item.word}</span>
                          ) : (
                            <span className="text-gray-300">{item.word}</span>
                          )}{" "}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                      <button
                        type="button"
                        onClick={() => { setShowHighlight(false); setPreBlendGist(null); }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-800/80 border border-gray-700 text-white hover:bg-gray-700 transition-all"
                      >
                        ✏️ Edit Draft
                      </button>
                      <span className="text-purple-400/70 text-[10px]">Highlighted = newly blended</span>
                    </div>
                  </div>
                ) : (
                  <textarea
                    className="text-gray-300 text-xs md:text-sm leading-relaxed border border-gray-800 rounded-xl w-full p-3 md:p-4 bg-gray-900/40 min-h-[100px] focus:outline-none focus:border-purple-500/50 transition-colors placeholder-gray-600 resize-none"
                    rows={4}
                    value={storyData?.gist ?? ""}
                    onChange={(e) => {
                      setStoryData((prev) => ({ ...prev, gist: e.target.value }));
                      e.target.style.height = "auto";
                      e.target.style.height = `${e.target.scrollHeight}px`;
                    }}
                  />
                )}

                {showMemory && (
                  <div className="mt-3 border border-purple-500/20 rounded-xl p-4 bg-purple-950/10">
                    <label className="block text-xs font-medium text-purple-300/80 mb-2">
                      💭 Your Memory
                      <span className="text-gray-600 font-normal text-[10px] ml-1">(blend into story)</span>
                    </label>
                    <textarea
                      className="text-gray-300 text-xs md:text-sm leading-relaxed border border-purple-700/30 rounded-xl w-full p-3 bg-gray-900/60 min-h-[80px] focus:outline-none focus:border-purple-500/50 transition-colors placeholder-gray-600 resize-none"
                      rows={3}
                      value={memoryText}
                      disabled={blendingMemory}
                      onChange={(e) => {
                        setMemoryText(e.target.value);
                        setMemoryBlended(false);
                        e.target.style.height = "auto";
                        e.target.style.height = `${e.target.scrollHeight}px`;
                      }}
                      placeholder="E.g. 'The first time we went to the beach and built sandcastles together'"
                    />
                    <div className="flex items-center gap-3 mt-2">
                      <button
                        type="button"
                        onClick={handleBlendMemory}
                        disabled={blendingMemory || !memoryText.trim() || loading}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                          blendingMemory
                            ? "bg-purple-800/40 border-purple-600/40 text-purple-300/60 cursor-wait"
                            : "bg-purple-600/20 border-purple-500/40 text-purple-300 hover:bg-purple-600/30 disabled:opacity-30 disabled:cursor-not-allowed"
                        }`}
                      >
                        {blendingMemory ? <><Loader2 size={12} className="animate-spin" /> Blending…</> : <><Wand2 size={12} /> Blend into Draft</>}
                      </button>
                      {memoryBlended && <span className="text-green-400/80 text-[10px] font-medium">✅ Blended!</span>}
                    </div>
                  </div>
                )}
              </div>
            </SectionCard>

            {/* Characters */}
            <SectionCard icon={<Users size={18} className="text-purple-400" />} title="Characters" subtitle="Who's coming along on this journey?">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-xs text-gray-500 mr-1">How many:</span>
                {[1, 2, 3, 4].map((count) => (
                  <button
                    key={count}
                    onClick={() => handleSetNumCharacters(count)}
                    disabled={loading}
                    className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all duration-200 border ${
                      numCharacters === count
                        ? "bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-500/20"
                        : "bg-gray-900/50 border-gray-800 text-gray-500 hover:bg-gray-800 hover:border-purple-500/50 hover:text-gray-300"
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>

              {numCharacters > 0 && (
                <>
                  {/* IP/Copyright Warning */}
                  <div className="flex items-start gap-2 bg-amber-900/20 border border-amber-500/30 rounded-lg px-3 py-2 mb-3">
                    <span className="text-amber-400 text-sm mt-0.5">⚠️</span>
                    <p className="text-[11px] sm:text-xs text-amber-300/90 leading-relaxed">
                      <span className="font-semibold">Only upload photos of real people you have permission to use.</span> Do not upload Marvel, Disney, anime, or any copyrighted/IP characters — they will be flagged and rejected.
                    </p>
                  </div>
                <div className="grid grid-cols-2 gap-3">
                  {characterEntries.map((char, index) => (
                    <CharacterCard
                      key={index}
                      char={char}
                      index={index}
                      total={characterEntries.length}
                      loading={loading}
                      uploadingIndex={uploadingIndex}
                      cardErrors={cardErrors}
                      onUpload={handleCharacterImageUpload}
                      onRemoveImage={handleRemoveCharImage}
                      onRemoveCard={handleRemoveCharCard}
                      onNameChange={handleCharNameChange}
                      charImageRefs={charImageRefs}
                    />
                  ))}
                  {characterEntries.length < 4 && (
                    <button
                      type="button"
                      onClick={handleAddCharacter}
                      disabled={loading}
                      className="rounded-xl border border-dashed border-gray-800/60 hover:border-purple-500/40 p-2.5 flex flex-col items-center justify-center gap-1.5 transition-all hover:bg-purple-950/10 min-h-[120px]"
                    >
                      <div className="w-8 h-8 rounded-full bg-purple-600/10 flex items-center justify-center">
                        <span className="text-purple-400 text-lg font-light">+</span>
                      </div>
                      <span className="text-purple-400/70 text-[10px] font-medium">Add Character</span>
                    </button>
                  )}
                </div>
                </>
              )}
            </SectionCard>

            {/* Art Style */}
            <SectionCard icon={<Palette size={18} className="text-purple-400" />} title="Art Style" subtitle={selectedArtStyle || "Select an illustration style"}>
              <ArtStyleSelector
                artStyles={artStyles}
                selectedArtStyle={selectedArtStyle}
                setSelectedArtStyle={setSelectedArtStyle}
                loading={loading}
              />
            </SectionCard>

            {/* Page Count */}
            <SectionCard
              icon={<FileText size={18} className="text-purple-400" />}
              title="Total Pages"
              headerRight={
                <div className="flex items-center gap-2 flex-wrap justify-end">
                  <span className="px-3 py-1.5 rounded-lg text-[11px] font-medium border border-purple-500/40 bg-purple-600/10 text-purple-300">
                    <span className="text-green-400 font-semibold mr-1">{numPages * 2}</span>pages
                  </span>
                  {usageLeft && !usageLeft.unlimited && (
                    <span className="px-3 py-1.5 rounded-lg text-[11px] font-medium border border-pink-500/30 bg-pink-900/20 text-pink-300 hide-mobile">
                      Requires: <span className="text-white font-bold">{
                        (usageLeft.creditCost?.cover ?? 3) * 2 + 
                        ((usageLeft.creditCost?.perPage ?? 3) * numPages) +
                        ((usageLeft.creditCost?.backgrounds ?? 0.25) * numPages)
                      }</span> credits
                    </span>
                  )}
                  <span className="px-3 py-1.5 rounded-lg text-[11px] font-medium border border-gray-700 bg-gray-900 text-gray-400">
                    <span className="text-purple-400 font-bold">{usageLeft?.unlimited ? "∞" : (usageLeft?.remainingCredits ?? 0)}</span> Credits left
                  </span>
                </div>
              }
            >
              <div className="flex flex-wrap gap-2">
                {PAGE_OPTIONS.map((count) => (
                  <button
                    key={count}
                    onClick={() => { setNumPages(count); setStoryData((prev) => ({ ...prev, numOfPages: count })); }}
                    disabled={loading}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 border ${
                      numPages === count
                        ? "bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-500/20"
                        : "bg-gray-900/50 border-gray-800 text-gray-400 hover:bg-gray-800 hover:border-purple-500/40 hover:text-gray-200"
                    }`}
                  >
                    {count * 2} pages
                  </button>
                ))}
              </div>

              <div className="mt-4">
                {(() => {
                  const totalPages = numPages * 2;
                  const wordCount = (storyData?.gist || "").trim() ? (storyData?.gist || "").trim().split(/\s+/).length : 0;
                  
                  // Rough estimation for required words: 24 pages -> ~250 words
                  const requiredWords = Math.round((totalPages - 24) * 12.5 + 250); 
                  const isSufficient = wordCount >= requiredWords;
                  
                  return (
                    <div className={`p-3 rounded-xl border flex items-start gap-2.5 transition-colors ${
                      isSufficient 
                        ? "bg-green-900/10 border-green-500/20" 
                        : "bg-yellow-900/10 border-yellow-500/30"
                    }`}>
                      <span className="mt-0.5 text-base">{isSufficient ? "✅" : "⚠️"}</span>
                      <div>
                        <p className={`text-xs font-semibold mb-0.5 ${isSufficient ? 'text-green-400' : 'text-yellow-400'}`}>
                         {isSufficient 
                            ? `Your story has enough depth to beautifully fill a ${totalPages}-page book.` 
                            : `Your story feels a bit short for a ${totalPages}-page book. Try adding more memories in gist to enrich it.`}
                        </p>
                        <p className="text-[11px] text-gray-400">
                          Current word count: <strong className="text-gray-300">{wordCount}</strong> / {requiredWords} recommended words
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </SectionCard>
          </div>

          {/* ── RIGHT COLUMN ── */}
          <div className="flex flex-col gap-5">

            {/* Template / Orientation */}
            <SectionCard
              icon={<Sparkles size={18} className="text-purple-400" />}
              title="Storybook Layout"
              subtitle={`Selected: ${TEMPLATES[selectedTemplate].name}`}
              className="template-carousel-area"
            >
              <div className="relative">
                <div className="overflow-hidden rounded-xl">
                  <div className="flex transition-transform duration-500 ease-out" style={{ transform: `translateX(-${selectedTemplate * 100}%)` }}>
                    {TEMPLATES.map((template, idx) => (
                      <div key={idx} className="w-full flex-shrink-0 px-1">
                        <div className={`border-2 rounded-xl overflow-hidden transition-all duration-300 ${
                          selectedTemplate === idx ? "border-purple-500/80 shadow-lg shadow-purple-500/10" : "border-gray-800/50"
                        } ${
                          template.aspect === "portrait" ? "aspect-[2/3]" : template.aspect === "square" ? "aspect-square" : "aspect-[3/2]"
                        } bg-gray-900 flex items-center justify-center mx-auto max-h-[45vh] md:max-h-[55vh] w-auto relative`}>
                          <img
                            src={previewImages?.[template.aspect]?.s3Url && previewImages[template.aspect].s3Url !== "reviewed"
                              ? previewImages[template.aspect].s3Url
                              : storyImage}
                            alt={template.name}
                            className="w-full h-full object-cover absolute inset-0"
                          />
                          <div className="text-center relative z-10 bg-black/50 px-4 py-2.5 rounded-lg backdrop-blur-md">
                            <div className="flex items-center justify-center gap-2">
                              <span className="text-lg">{template.icon}</span>
                              <p className="text-white font-semibold text-sm">{template.name}</p>
                              {selectedTemplate === idx && <BadgeCheck size={16} className="text-green-400" />}
                            </div>
                            <p className="text-gray-400 text-xs mt-0.5">{template.size}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => setSelectedTemplate((v) => (v - 1 + TEMPLATES.length) % TEMPLATES.length)}
                  disabled={loading}
                  className="absolute left-0 top-1/2 -translate-y-1/2 bg-black/70 text-white p-2 rounded-full hover:bg-black/90 disabled:opacity-30 transition backdrop-blur-sm border border-gray-800/50"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  onClick={() => setSelectedTemplate((v) => (v + 1) % TEMPLATES.length)}
                  disabled={loading}
                  className="absolute right-0 top-1/2 -translate-y-1/2 bg-black/70 text-white p-2 rounded-full hover:bg-black/90 disabled:opacity-30 transition backdrop-blur-sm border border-gray-800/50 template-nav-arrow-right"
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              <div className="flex justify-center gap-2 mt-4">
                {TEMPLATES.map((_, idx) => (
                  <button
                    key={idx}
                    disabled={loading}
                    onClick={() => setSelectedTemplate(idx)}
                    className={`w-2 h-2 rounded-full transition-all ${selectedTemplate === idx ? "bg-purple-400 scale-125" : "bg-gray-700 hover:bg-gray-500"}`}
                  />
                ))}
              </div>
            </SectionCard>

            {/* Character Library */}
            <SectionCard icon={<ImagePlus size={18} className="text-purple-400" />} title="Character Library" subtitle="Click to select · Click again to unselect">
              {refCharacters.length > 0 ? (
                <div className="overflow-y-auto max-h-[260px] pr-1 custom-scrollbar">
                  <div className="grid grid-cols-3 gap-2.5">
                    {refCharacters.map((char, idx) => {
                      const normalize = (s) => s.trim().toLowerCase().replace(/[_\s]+/g, ' ');
                      const charNameNorm = normalize(char.name);
                      const isSelected = characterEntries.some((c) => normalize(c.name) === charNameNorm);
                      return (
                        <div
                          key={char.key || idx}
                          onClick={() => isSelected ? handleUnselectRefCharacter(char) : handleSelectRefCharacter(char)}
                          className={`relative rounded-xl border p-1.5 group transition-all duration-200 cursor-pointer ${
                            isSelected
                              ? "border-purple-500/60 bg-purple-950/20 ring-1 ring-purple-500/20"
                              : "border-gray-800/60 bg-gray-900/30 hover:border-purple-500/40 hover:bg-gray-900/50"
                          }`}
                        >
                          <div className="aspect-square rounded-lg overflow-hidden bg-gray-950 mb-1.5 relative">
                            <img src={char.url} alt={char.name} className="w-full h-full object-cover" />
                            {!isSelected && (
                              <div className="absolute inset-0 bg-purple-600/0 group-hover:bg-purple-600/30 transition-all flex items-center justify-center">
                                <span className="text-white text-[10px] font-medium opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 px-2 py-0.5 rounded-full">+ Select</span>
                              </div>
                            )}
                            {isSelected && (
                              <>
                                <div className="absolute inset-0 bg-purple-600/0 group-hover:bg-red-600/20 transition-all flex items-center justify-center">
                                  <span className="text-white text-[10px] font-medium opacity-0 group-hover:opacity-100 transition-opacity bg-red-600/80 px-2 py-0.5 rounded-full">− unselect</span>
                                </div>
                                <div className="absolute top-1 left-1 bg-purple-600 rounded-full w-4 h-4 flex items-center justify-center shadow-lg group-hover:hidden">
                                  <span className="text-white text-[8px] font-bold">✓</span>
                                </div>
                              </>
                            )}
                          </div>
                          <p className="text-gray-300 text-[10px] text-center font-medium truncate px-0.5" title={char.name}>
                            {char.name}{isSelected && <span className="text-purple-400 ml-0.5 text-[8px]">✓</span>}
                          </p>
                          {!isSelected && (
                            <button
                              onClick={(e) => { e.stopPropagation(); handleRefDelete(char.key); }}
                              disabled={deletingKey === char.key}
                              className="absolute -top-1 -right-1 w-5 h-5 bg-red-600/90 hover:bg-red-500 rounded-full flex items-center justify-center z-10 shadow-md disabled:opacity-50 opacity-0 group-hover:opacity-100 transition-opacity"
                              title="Delete"
                            >
                              {deletingKey === char.key
                                ? <Loader2 size={10} className="text-white animate-spin" />
                                : <Trash2 size={10} className="text-white" />}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 border border-dashed border-gray-800/60 rounded-xl bg-gray-950/20">
                  <ImagePlus size={24} className="text-gray-700 mx-auto mb-2" />
                  <p className="text-gray-600 text-xs">No character images yet</p>
                  <p className="text-gray-700 text-[10px] mt-0.5">Upload a photo in the Characters section to get started</p>
                </div>
              )}
            </SectionCard>

            {/* Error */}
            {error && (
              <div className="p-3 bg-red-900/20 border border-red-800/40 rounded-xl backdrop-blur-sm">
                <p className="text-red-300 text-xs">{error}</p>
              </div>
            )}

            {loading && (
              <div className="fixed inset-0 bg-black/80 flex flex-col items-center justify-center z-50 backdrop-blur-sm">
                <img
                  src={GhostLogo}
                  alt="Loading..."
                  className="w-24 h-24 animate-bounce mb-4"
                />
                <p className="text-purple-300 text-sm font-medium animate-pulse">Bringing your story to life…</p>
                <div className="w-48 h-1 bg-gray-800 rounded-full overflow-hidden mt-3">
                  <div className="h-full bg-gradient-to-r from-purple-500 via-pink-500 to-purple-500 rounded-full" style={{ animation: "scroll 1.5s linear infinite" }} />
                </div>
              </div>
            )}

            {/* Submit */}
            <button
              className="w-full relative overflow-hidden rounded-xl py-3.5 md:py-4 text-white font-semibold text-sm md:text-base transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed group"
              onClick={handleSubmit}
              disabled={loading}
              style={{
                background:  loading ? "linear-gradient(135deg, #374151, #1f2937)" : "linear-gradient(135deg, #9333ea 0%, #7c3aed 50%, #6d28d9 100%)",
                boxShadow:   loading ? "none" : "0 4px 20px rgba(147,51,234,0.3), 0 0 40px rgba(147,51,234,0.1)",
              }}
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                {loading ? (
                  <><img src={GhostLogo} alt="Loading" className="w-5 h-5 animate-bounce" /> Creating…</>
                ) : (
                  <><Sparkles size={18} className="group-hover:rotate-12 transition-transform" /> Bring My Story to Life</>
                )}
              </span>
              {!loading && (
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TemplateSelection;