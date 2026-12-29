/**
 * Local Demo Video Media Store (IndexedDB)
 *
 * Stores teacher-uploaded MP4/WebM recorded lectures, live-session recordings,
 * and optional thumbnail images in browser IndexedDB so large media files do
 * not overflow `localStorage` (~5 MB limit).
 *
 * Production Note:
 * Replace these helpers with backend object storage (e.g., S3/GCS/Azure Blob)
 * and signed streaming endpoints when connecting the live ERP server.
 */

const DB_NAME = 'streamline_demo_media_v1';
const DB_VERSION = 1;
const STORE_NAME = 'media_blobs';

const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm']);
const ALLOWED_VIDEO_EXTS = ['.mp4', '.webm'];
const MAX_DEMO_VIDEO_BYTES = 150 * 1024 * 1024; // 150 MB local browser demo safety cap

// In-memory fallback for non-browser / SSR / restricted-IndexedDB environments
const memoryFallback = new Map();
const objectUrlCache = new Map();

function hasIndexedDb() {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      resolve(null);
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open local media storage.'));
  });
}

export function validateVideoFile(file) {
  if (!file) return 'Please choose an MP4 or WebM video file.';
  const name = String(file.name || '').toLowerCase();
  const extOk = ALLOWED_VIDEO_EXTS.some((ext) => name.endsWith(ext));
  const mimeOk = !file.type || ALLOWED_VIDEO_TYPES.has(file.type.toLowerCase());
  if (!extOk && !mimeOk) {
    return 'Unsupported video format. Please upload an MP4 (.mp4) or WebM (.webm) file.';
  }
  if (file.size > MAX_DEMO_VIDEO_BYTES) {
    return 'Video exceeds the 150 MB browser demo storage limit. Please upload a smaller MP4/WebM file.';
  }
  return '';
}

export function readVideoDurationFromFile(file) {
  return new Promise((resolve) => {
    if (typeof document === 'undefined' || !file) {
      resolve(0);
      return;
    }
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    const done = (val) => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(val) && val > 0 ? Math.round(val) : 0);
    };
    video.onloadedmetadata = () => done(video.duration);
    video.onerror = () => done(0);
    video.src = url;
  });
}

export async function saveMediaBlob(key, blob, metadata = {}, onProgress = null) {
  if (!key || !blob) throw new Error('Media key and file are required.');
  if (typeof onProgress === 'function') {
    onProgress(15);
    await new Promise((r) => setTimeout(r, 90));
    onProgress(55);
  }

  const record = {
    key,
    blob,
    mimeType: blob.type || metadata.mimeType || 'video/mp4',
    fileName: metadata.fileName || blob.name || key,
    size: blob.size || 0,
    savedAt: new Date().toISOString()
  };

  try {
    const db = await openDb();
    if (db) {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error('Failed to store video in browser storage.'));
      });
    } else {
      memoryFallback.set(key, record);
    }
  } catch {
    memoryFallback.set(key, record);
  }

  // Refresh cached object URL for this key
  const prevUrl = objectUrlCache.get(key);
  if (prevUrl && typeof URL !== 'undefined') {
    URL.revokeObjectURL(prevUrl);
  }
  const url =
    typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
      ? URL.createObjectURL(blob)
      : '';
  if (url) objectUrlCache.set(key, url);

  if (typeof onProgress === 'function') {
    onProgress(100);
  }
  return { key, url, fileName: record.fileName, mimeType: record.mimeType, size: record.size };
}

export async function getMediaBlobUrl(key) {
  if (!key) return '';
  if (objectUrlCache.has(key)) return objectUrlCache.get(key);

  let record = memoryFallback.get(key) || null;
  if (!record) {
    try {
      const db = await openDb();
      if (db) {
        record = await new Promise((resolve) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(key);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        });
      }
    } catch {
      record = null;
    }
  }

  if (!record?.blob || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return '';
  }
  const url = URL.createObjectURL(record.blob);
  objectUrlCache.set(key, url);
  return url;
}

export async function deleteMediaBlob(key) {
  if (!key) return;
  const prevUrl = objectUrlCache.get(key);
  if (prevUrl && typeof URL !== 'undefined') {
    URL.revokeObjectURL(prevUrl);
  }
  objectUrlCache.delete(key);
  memoryFallback.delete(key);
  try {
    const db = await openDb();
    if (db) {
      await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  } catch {
    // Ignore cleanup errors
  }
}

export const SAMPLE_DEMO_VIDEO_URL = '/samples/videos/streamline_demo_lecture.mp4';
