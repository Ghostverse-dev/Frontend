import React, { useState, useRef, useEffect, useCallback } from "react";
import * as faceapi from "face-api.js";
import api from "../../services/axiosInstance";
import { X, Sparkles } from "lucide-react";
import Logo from "../../assets/images/Ghostlogo1.png";

// Load models once globally
let modelsLoaded = false;
const loadModels = async () => {
  if (modelsLoaded) return;
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri("/models"),
    faceapi.nets.ssdMobilenetv1.loadFromUri("/models"),
  ]);
  modelsLoaded = true;
};

// Face Swap Modal Component
const FaceSwapModal = ({ storyId, page, usageLeft, onClose, onUpdated, onSubscriptionError }) => {
  const [file, setFile] = useState(null);
  const [targetIndex, setTargetIndex] = useState(null);
  const [loading, setLoading] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [detectedFaces, setDetectedFaces] = useState([]);
  const [error, setError] = useState("");
  const [imgReady, setImgReady] = useState(false);

  const imgRef = useRef(null);
  const canvasRef = useRef(null);

  const handleFileChange = (e) => {
    setFile(e.target.files[0] || null);
    setError("");
  };

  // Multi-model face detection with retry logic
  const detectFaces = useCallback(async () => {
    const imgEl = imgRef.current;
    const imageId = page.characterImage?._id;
    if (!imgEl || !imageId) return;

    try {
      setDetecting(true);
      setImgReady(true);
      await loadModels();

      // Fetch image through backend proxy to bypass S3 CORS restrictions
      const response = await api.get(`/api/v1/images/proxy/${imageId}`, {
        responseType: "blob",
      });
      const objectUrl = URL.createObjectURL(response.data);

      // Create a hidden image element from the blob for face detection
      const hiddenImg = new window.Image();
      hiddenImg.src = objectUrl;
      await new Promise((resolve, reject) => {
        hiddenImg.onload = resolve;
        hiddenImg.onerror = reject;
      });

      let detections = [];

      // 1st pass: TinyFaceDetector with multiple input sizes
      const inputSizes = [608, 512, 416, 320];
      for (const size of inputSizes) {
        detections = await faceapi.detectAllFaces(
          hiddenImg,
          new faceapi.TinyFaceDetectorOptions({ inputSize: size, scoreThreshold: 0.3 })
        );
        if (detections.length > 0) break;
      }

      // 2nd pass: SSD MobilenetV1 (more accurate, heavier) as fallback
      if (detections.length === 0) {
        detections = await faceapi.detectAllFaces(
          hiddenImg,
          new faceapi.SsdMobilenetv1Options({ minConfidence: 0.3 })
        );
      }

      // Clean up the object URL
      URL.revokeObjectURL(objectUrl);

      // Sort faces left-to-right by x position, assign index
      const sorted = [...detections]
        .sort((a, b) => a.box.x - b.box.x)
        .map((d, i) => ({
          box: d.box,
          score: d.score,
          faceIndex: i,
          naturalWidth: hiddenImg.naturalWidth,
          naturalHeight: hiddenImg.naturalHeight,
        }));

      setDetectedFaces(sorted);
      setTargetIndex(null);
      drawFaceBoxes(sorted, null);
    } catch (err) {
      console.error("Face detection failed:", err);
      setDetectedFaces([]);
    } finally {
      setDetecting(false);
    }
  }, [page.characterImage?._id]);

  // Draw face bounding boxes on canvas
  const drawFaceBoxes = useCallback((faces, selectedIdx) => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    const displayW = img.clientWidth;
    const displayH = img.clientHeight;

    canvas.width = displayW;
    canvas.height = displayH;

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, displayW, displayH);

    if (faces.length === 0) return;

    // Scale factor from natural to displayed size
    const naturalW = faces[0].naturalWidth;
    const naturalH = faces[0].naturalHeight;
    const scaleX = displayW / naturalW;
    const scaleY = displayH / naturalH;

    faces.forEach((face) => {
      const { x, y, width, height } = face.box;
      const dx = x * scaleX;
      const dy = y * scaleY;
      const dw = width * scaleX;
      const dh = height * scaleY;

      // Highlight if this face is selected either via click OR manual input
      const isSelected = face.faceIndex === selectedIdx;

      // Draw box
      ctx.strokeStyle = isSelected ? "#a855f7" : "rgba(255,255,255,0.7)";
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.strokeRect(dx, dy, dw, dh);

      // Highlight fill for selected
      if (isSelected) {
        ctx.fillStyle = "rgba(168, 85, 247, 0.15)";
        ctx.fillRect(dx, dy, dw, dh);
      }

      // Draw label badge
      const label = `${face.faceIndex}`;
      const fontSize = Math.max(14, Math.min(20, dw * 0.2));
      ctx.font = `bold ${fontSize}px Inter, sans-serif`;
      const textW = ctx.measureText(label).width;
      const badgePad = 4;
      const badgeW = textW + badgePad * 2;
      const badgeH = fontSize + badgePad * 2;

      // Badge background
      ctx.fillStyle = isSelected ? "#a855f7" : "rgba(0,0,0,0.7)";
      const badgeX = dx;
      const badgeY = dy - badgeH - 2;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 4);
        ctx.fill();
      } else {
        ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
      }

      ctx.fillStyle = "#fff";
      ctx.fillText(label, badgeX + badgePad, dy - badgePad - 2);
    });
  }, []);

  // Handle click on the canvas to select a face
  const handleCanvasClick = useCallback(
    (e) => {
      if (detecting || detectedFaces.length === 0) return;

      const canvas = canvasRef.current;
      const img = imgRef.current;
      if (!canvas || !img) return;

      const rect = canvas.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

      const naturalW = detectedFaces[0].naturalWidth;
      const naturalH = detectedFaces[0].naturalHeight;
      const scaleX = img.clientWidth / naturalW;
      const scaleY = img.clientHeight / naturalH;

      for (const face of detectedFaces) {
        const { x, y, width, height } = face.box;
        const dx = x * scaleX;
        const dy = y * scaleY;
        const dw = width * scaleX;
        const dh = height * scaleY;

        if (clickX >= dx && clickX <= dx + dw && clickY >= dy && clickY <= dy + dh) {
          setTargetIndex(face.faceIndex);
          // Don't need to call drawFaceBoxes here, useEffect handles it
          return;
        }
      }
    },
    [detectedFaces, detecting]
  );

  // Re-draw when targetIndex changes (syncs manual input with visual selection)
  useEffect(() => {
    if (detectedFaces.length > 0) {
      drawFaceBoxes(detectedFaces, targetIndex);
    }
  }, [targetIndex, detectedFaces, drawFaceBoxes]);

  // Re-draw on window resize
  useEffect(() => {
    const handleResize = () => {
      if (detectedFaces.length > 0) {
        drawFaceBoxes(detectedFaces, targetIndex);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [detectedFaces, targetIndex, drawFaceBoxes]);

  const handleApply = async () => {
    if (!file) {
      setError("Please choose a face image to upload.");
      return;
    }
    if (targetIndex === null || targetIndex === "") {
      setError("Please select a target face number.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      // if (import.meta.env.DEV) console.log("🎯 FaceSwapModal - UI values before submit:", {
      //   sourceIndex: 0,
      //   targetIndex,
      //   file: file?.name
      // });

      const formData = new FormData();
      formData.append("source", file);
      formData.append("characterImageId", page.characterImage._id);
      formData.append("source_index", 0);
      formData.append("target_index", targetIndex);

      // if (import.meta.env.DEV) console.log("🎯 FaceSwapModal - FormData being sent:", {
      //   source_index: 0,
      //   target_index: targetIndex
      // });
      formData.append("upscale", 0);
      formData.append("codeformer_fidelity", 0.5);
      formData.append("background_enhance", "true");
      formData.append("face_restore", "true");
      formData.append("face_upsample", "false");
      formData.append("output_format", "PNG");

      const res = await api.post("/api/v1/images/faceswap", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      if (res.data?.success) {
        await onUpdated?.();
        onClose();
      } else {
        setError(res.data?.message);
      }
    } catch (err) {
      console.error(err);
      if (err.response?.status === 402 && err.response?.data?.subscriptionState) {
        onSubscriptionError?.({
          message: err.response.data.message,
          subscriptionState: err.response.data.subscriptionState,
        });
      } else {
        setError("Face swap failed");
      }
    } finally {
      setLoading(false);
    }
  };

  const currentImageUrl = page.characterImage?.s3Url;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-gray-900 text-white rounded-2xl w-full max-w-2xl p-6 relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white z-10">
          <X size={20} />
        </button>

        <h2 className="text-2xl font-bold mb-4">
          Face Swap (Page {page.pageNumber})
        </h2>

        {/* Current image with face detection overlay */}
        <div className="mb-4">
          <p className="mb-2 text-sm text-gray-300">
            Current image:{" "}
            {detectedFaces.length > 0 && (
              <span className="text-purple-400 font-medium">
                {detectedFaces.length} face{detectedFaces.length !== 1 ? "s" : ""} detected
                {targetIndex !== null && ` — Face #${targetIndex} selected`}
              </span>
            )}
          </p>
          {currentImageUrl ? (
            <div className="relative inline-block w-full">
              <img
                ref={imgRef}
                src={currentImageUrl}
                alt={`Page ${page.pageNumber}`}
                className="w-full max-h-64 object-contain rounded-lg bg-black/40"
                onLoad={detectFaces}
              />
              {/* Canvas overlay for face boxes */}
              <canvas
                ref={canvasRef}
                onClick={handleCanvasClick}
                className="absolute top-0 left-0 w-full h-full rounded-lg"
                style={{ cursor: detectedFaces.length > 0 ? "pointer" : "default" }}
              />
              {/* Detecting spinner */}
              {detecting && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-lg">
                <div className="flex items-center gap-2 bg-gray-900/90 px-4 py-2 rounded-lg">
                    <img src={Logo} alt="Loading" className="w-5 h-5 animate-bounce" />
                    <span className="text-sm text-gray-300">Detecting faces…</span>
                  </div>
                </div>
              )}
              {/* Apply loading overlay */}
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/70 rounded-lg">
                  <img
                    src={Logo}
                    alt="Loading..."
                    className="w-24 h-24 animate-bounce"
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="w-full h-48 rounded-lg bg-gray-800 flex items-center justify-center text-gray-500">
              No character image on this page.
            </div>
          )}
        </div>

        {/* Manual Input (Always Visible) */}
        {!detecting && imgReady && (
          <div className="mb-4">
            <label className="block text-xs text-gray-400 mb-1">
              Target Face Number <span className="text-gray-500">(Auto-detected or enter manually)</span>
            </label>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={0}
                value={targetIndex ?? ""}
                onChange={(e) => setTargetIndex(e.target.value !== "" ? Number(e.target.value) : null)}
                className="w-24 bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm focus:border-purple-500 focus:outline-none"
                placeholder="0"
              />
              <p className="text-xs text-gray-300">
                Type <code className="bg-gray-800 px-1 rounded">0</code> for the 1st face (leftmost), <code className="bg-gray-800 px-1 rounded">1</code> for the 2nd, etc.
              </p>
              <p className="text-xs text-gray-500">
                <b className="text-red-500 underline">Note :</b> sometime face detection may not be accurate so please verify the face number.
              </p>
            </div>
          </div>
        )}

        {/* File upload */}
        <div className="mb-4 pt-4 border-t border-gray-800">
          <label className="block text-sm mb-2 font-medium text-gray-200">
            Upload Single Face Image
          </label>
          <p className="text-xs text-gray-400 mb-2">
            Upload an image containing <strong>only one person's face</strong> for best results.
          </p>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-purple-600 file:text-white hover:file:bg-purple-700"
          />
          {file && (
            <p className="mt-1 text-xs text-gray-400">Selected: {file.name}</p>
          )}
        </div>

        {error && <p className="text-sm text-red-400 mb-3">{error}</p>}

        <div className="flex justify-between items-center mt-6 pt-4 border-t border-gray-800">
          <div className="w-1/2 pr-4">
            <p className="text-xs text-blue-400/80 leading-relaxed">
              💡 <strong>Tip:</strong> Click a face box above OR type the number manually.
              <br />
              Ensure your uploaded image has a clear, single face.
            </p>
          </div>
          <div className="flex justify-end gap-3 w-1/2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-sm font-medium"
              disabled={loading || !currentImageUrl || (targetIndex === null && detectedFaces.length === 0 && targetIndex === "")}>
              Cancel
            </button>
            <button
              onClick={handleApply}
              className="px-5 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-sm font-semibold disabled:opacity-60"
              disabled={loading || !currentImageUrl || (targetIndex === null && detectedFaces.length === 0 && targetIndex === "")}>
              {loading ? (
                "Applying..."
              ) : (
                <span className="flex items-center gap-1.5">
                  Apply Face Swap {!usageLeft?.unlimited && <><Sparkles size={16} />{usageLeft?.creditCost?.faceSwaps ?? 1}</>}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FaceSwapModal;