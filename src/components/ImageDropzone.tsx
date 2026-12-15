import { useRef, useState, type ClipboardEvent, type DragEvent, type ReactNode } from 'react';
import { Box, Image as ImageIcon, Loader2, Upload } from 'lucide-react';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { auth, storage } from '../lib/firebase';
import { extractRobloxAssetId } from '../lib/robloxAsset';
import type { Rarity } from '../types/wiki';
import { AssetArtwork } from './AssetArtwork';

interface ImageDropzoneProps {
  label: string;
  imageUrl: string;
  alt: string;
  rarity: Rarity;
  onChange: (nextUrl: string) => void;
  extraActions?: ReactNode;
}

const MAX_BYTES = 5 * 1024 * 1024;

const ALLOWED_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function buildUploadPath(file: File, ext: string): string {
  const base = file.name.replace(/\.[^.]+$/, '');
  const slug =
    base
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || 'upload';
  const rand = Math.random().toString(16).slice(2, 8);
  return `uploads/${slug}_${Date.now()}_${rand}.${ext}`;
}

export function ImageDropzone({
  label,
  imageUrl,
  alt,
  rarity,
  onChange,
  extraActions,
}: ImageDropzoneProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [resolvingRoblox, setResolvingRoblox] = useState(false);
  const [robloxBoxOpen, setRobloxBoxOpen] = useState(false);
  const [robloxInput, setRobloxInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const detectedRawRobloxId = extractRobloxAssetId(imageUrl);
  const isAlreadyProxyUrl = /^\/api\/roblox-asset\/\d{4,16}$/i.test(imageUrl.trim());
  const pendingRobloxId =
    detectedRawRobloxId && !isAlreadyProxyUrl ? detectedRawRobloxId : null;

  const resolveRobloxAsset = async (rawValue: string) => {
    const assetId = extractRobloxAssetId(rawValue);
    if (!assetId) {
      setErrorMsg(
        'กรุณากรอก Roblox Asset ID ที่ถูกต้อง (เช่น 18341578042, rbxassetid://18341578042 หรือลิงก์ Roblox)',
      );
      return;
    }

    setErrorMsg(null);
    setResolvingRoblox(true);
    try {
      const res = await fetch(
        `/api/roblox-asset/resolve?input=${encodeURIComponent(assetId)}`,
      );
      const payload = (await res.json()) as {
        assetId?: string;
        url?: string;
        error?: string;
      };
      if (!res.ok || !payload.url) {
        throw new Error(
          payload.error || 'ไม่พบรูปภาพสำหรับ Roblox Asset ID นี้',
        );
      }
      onChange(payload.url);
      setRobloxInput('');
      setRobloxBoxOpen(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถดึงรูปภาพจาก Roblox Asset ID ได้',
      );
    } finally {
      setResolvingRoblox(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    setErrorMsg(null);
    if (!file.type.startsWith('image/')) {
      setErrorMsg('กรุณาเลือกไฟล์รูปภาพ (PNG, JPG, WEBP หรือ GIF)');
      return;
    }
    if (file.size > MAX_BYTES) {
      setErrorMsg('ไฟล์รูปภาพต้องมีขนาดไม่เกิน 5 MB');
      return;
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      setErrorMsg('รองรับเฉพาะไฟล์ PNG, JPG, WEBP หรือ GIF');
      return;
    }

    setUploading(true);
    try {
      if (!auth.currentUser) {
        throw new Error('กรุณาเข้าสู่ระบบผู้ดูแลก่อนอัปโหลดรูป');
      }

      const fileRef = storageRef(storage, buildUploadPath(file, ext));
      await uploadBytes(fileRef, file, { contentType: file.type });
      const url = await getDownloadURL(fileRef);
      onChange(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'อัปโหลดรูปภาพไม่สำเร็จ');
    } finally {
      setUploading(false);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileUpload(file);
      return;
    }

    const droppedText = (
      e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain')
    ).trim();
    if (!droppedText) return;

    const rbxId = extractRobloxAssetId(droppedText);
    if (rbxId) {
      void resolveRobloxAsset(rbxId);
      return;
    }

    if (
      droppedText.startsWith('https://') ||
      droppedText.startsWith('http://') ||
      droppedText.startsWith('/')
    ) {
      setErrorMsg(null);
      onChange(droppedText);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void handleFileUpload(file);
          return;
        }
      }
    }
  };

  const busy = uploading || resolvingRoblox;

  return (
    <div className="space-y-2" onPaste={handlePaste}>
      <div
        onDragOver={handleDragOver}
        onDragEnter={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed p-3.5 transition-colors ${
          isDragging
            ? 'border-[#3B82F6] bg-[#3B82F6]/10'
            : 'border-[#293957] bg-[#0B1020] hover:border-[#3B82F6]/60'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void handleFileUpload(file);
          }}
        />

        <div className="flex flex-col sm:flex-row gap-3 items-start">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
            title="คลิกเพื่อเลือกรูป หรือลากรูปมาวาง"
            className="relative group shrink-0 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          >
            <AssetArtwork
              imageUrl={imageUrl || undefined}
              alt={alt}
              rarity={rarity}
              className="w-20 h-20 rounded-xl border border-[#293957]"
            />
            <span className="absolute inset-0 rounded-xl bg-[#0B1020]/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-[#F1F5F9]">
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#60A5FA]" />
              ) : (
                <>
                  <Upload className="w-4 h-4 text-[#60A5FA]" />
                  <span>เลือกรูป</span>
                </>
              )}
            </span>
          </button>

          <div className="flex-1 min-w-0 w-full space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#F1F5F9] font-medium inline-flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
                {label}
              </span>
              <span className="text-[11px] text-[#94A3B8]">
                {uploading
                  ? 'กำลังอัปโหลด...'
                  : resolvingRoblox
                    ? 'กำลังดึงรูปจาก Roblox...'
                    : isDragging
                      ? 'วางรูปลงที่นี่ได้เลย'
                      : 'ลากวาง / กดเลือกรูป / Roblox ID'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                value={imageUrl}
                onChange={(e) => {
                  setErrorMsg(null);
                  onChange(e.target.value);
                }}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData('text/plain').trim();
                  const rbxId = extractRobloxAssetId(pasted);
                  if (rbxId && !/^\/api\/roblox-asset\/\d+$/i.test(pasted)) {
                    e.preventDefault();
                    onChange(pasted);
                    void resolveRobloxAsset(rbxId);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && pendingRobloxId) {
                    e.preventDefault();
                    void resolveRobloxAsset(pendingRobloxId);
                  }
                }}
                placeholder="วางลิงก์รูป, Roblox Asset ID (เช่น 18341578042) หรือ rbxassetid://..."
                className="flex-1 min-w-0 px-3 py-1.5 bg-[#111A30] border border-[#293957] rounded-lg text-[#F1F5F9] font-mono text-xs focus:outline-none focus:border-[#3B82F6]"
              />

              {pendingRobloxId && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void resolveRobloxAsset(pendingRobloxId)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-lg disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                >
                  {resolvingRoblox && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  ดึงรูป Roblox
                </button>
              )}
            </div>

            {isAlreadyProxyUrl && detectedRawRobloxId && (
              <p className="text-[11px] text-emerald-400 font-mono">
                Roblox Asset ID: {detectedRawRobloxId}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#1C2947] hover:bg-[#243459] text-[#F1F5F9] border border-[#293957] rounded-lg disabled:opacity-50 transition-colors"
              >
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#60A5FA]" />
                ) : (
                  <Upload className="w-3.5 h-3.5 text-[#60A5FA]" />
                )}
                {uploading ? 'กำลังอัปโหลด...' : 'อัปโหลดรูปจากเครื่อง'}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setErrorMsg(null);
                  setRobloxBoxOpen((prev) => !prev);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border rounded-lg disabled:opacity-50 transition-colors ${
                  robloxBoxOpen
                    ? 'bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/50'
                    : 'bg-[#1C2947] hover:bg-[#243459] text-[#F1F5F9] border-[#293957]'
                }`}
              >
                <Box className="w-3.5 h-3.5 text-[#8B5CF6]" />
                Roblox Asset ID
              </button>

              {extraActions}

              {imageUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    onChange('');
                  }}
                  className="px-2.5 py-1.5 text-[11px] bg-[#111A30] hover:bg-[#1C2947] border border-[#293957] rounded-lg text-[#94A3B8] hover:text-[#F1F5F9] transition-colors"
                >
                  ล้างรูป
                </button>
              )}
            </div>

            {robloxBoxOpen && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                <input
                  value={robloxInput}
                  onChange={(e) => {
                    setErrorMsg(null);
                    setRobloxInput(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void resolveRobloxAsset(robloxInput);
                    }
                  }}
                  placeholder="กรอกเลข ID เช่น 18341578042 หรือ rbxassetid://18341578042"
                  className="flex-1 min-w-0 px-3 py-1.5 bg-[#111A30] border border-[#3B82F6]/40 rounded-lg text-[#F1F5F9] font-mono text-xs focus:outline-none focus:border-[#3B82F6]"
                />
                <button
                  type="button"
                  disabled={busy || !robloxInput.trim()}
                  onClick={() => void resolveRobloxAsset(robloxInput)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded-lg disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  {resolvingRoblox && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  นำเข้ารูป Roblox
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {errorMsg && <p className="text-[11px] text-rose-400">{errorMsg}</p>}
    </div>
  );
}
