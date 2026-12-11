import React, { useEffect, useRef, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import {
  createProfilePhotoDataUrl,
  getProfilePhotoSourceCrop,
  type ProfilePhotoCrop,
} from '../utils/profilePhoto';
import { useTheme } from '../context/ThemeContext';

const PREVIEW_SIZE = 256;

interface ProfilePhotoCropperProps {
  file: File;
  onCancel: () => void;
  onSave: (avatarDataUrl: string) => Promise<{ ok: boolean; error?: string }>;
  onComplete: () => void;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  position: ProfilePhotoCrop;
  overflowX: number;
  overflowY: number;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export const ProfilePhotoCropper: React.FC<ProfilePhotoCropperProps> = ({
  file,
  onCancel,
  onSave,
  onComplete,
}) => {
  const { theme } = useTheme();
  const [previewUrl, setPreviewUrl] = useState('');
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState<ProfilePhotoCrop>({ zoom: 1, x: 0.5, y: 0.5 });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const dragRef = useRef<DragState | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    let active = true;

    setPreviewUrl(url);
    setImageSize(null);
    setIsLoading(true);
    setZoom(1);
    setPosition({ zoom: 1, x: 0.5, y: 0.5 });
    setError('');

    image.onload = () => {
      if (!active) return;
      setImageSize({ width: image.naturalWidth, height: image.naturalHeight });
      setIsLoading(false);
    };
    image.onerror = () => {
      if (!active) return;
      setError('Could not preview this image. Choose a different file.');
      setIsLoading(false);
    };
    image.src = url;

    return () => {
      active = false;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  useEffect(() => {
    const preview = previewRef.current;
    if (!preview) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (isSaving) return;

      const deltaMultiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? PREVIEW_SIZE : 1;
      const zoomDelta = event.deltaY * deltaMultiplier * 0.001;
      setZoom((current) => Math.min(3, Math.max(1, Math.round((current - zoomDelta) * 100) / 100)));
    };

    preview.addEventListener('wheel', handleWheel, { passive: false });
    return () => preview.removeEventListener('wheel', handleWheel);
  }, [isSaving]);

  const sourceCrop = imageSize
    ? getProfilePhotoSourceCrop(imageSize.width, imageSize.height, { ...position, zoom })
    : null;
  const renderedWidth = imageSize && sourceCrop
    ? (imageSize.width / sourceCrop.size) * PREVIEW_SIZE
    : 0;
  const renderedHeight = imageSize && sourceCrop
    ? (imageSize.height / sourceCrop.size) * PREVIEW_SIZE
    : 0;
  const overflowX = Math.max(0, renderedWidth - PREVIEW_SIZE);
  const overflowY = Math.max(0, renderedHeight - PREVIEW_SIZE);
  const imageLeft = sourceCrop ? -(sourceCrop.x / sourceCrop.size) * PREVIEW_SIZE : 0;
  const imageTop = sourceCrop ? -(sourceCrop.y / sourceCrop.size) * PREVIEW_SIZE : 0;

  const changePosition = (x: number, y: number) => {
    setPosition((current) => ({ ...current, x: clamp(x), y: clamp(y) }));
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!imageSize || isSaving) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      position,
      overflowX,
      overflowY,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const x = drag.overflowX > 0
      ? drag.position.x - (event.clientX - drag.startX) / drag.overflowX
      : drag.position.x;
    const y = drag.overflowY > 0
      ? drag.position.y - (event.clientY - drag.startY) / drag.overflowY
      : drag.position.y;
    changePosition(x, y);
  };

  const handleSave = async () => {
    if (!imageSize || isLoading || isSaving) return;

    setError('');
    setIsSaving(true);
    let saved = false;
    try {
      const avatarDataUrl = await createProfilePhotoDataUrl(file, { ...position, zoom });
      const result = await onSave(avatarDataUrl);
      if (!result.ok) {
        setError(result.error ?? 'Could not save your profile photo.');
        return;
      }
      saved = true;
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save your profile photo.');
    } finally {
      if (!saved) setIsSaving(false);
    }

    if (saved) onComplete();
  };

  const handlePreviewKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = 0.03;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      changePosition(position.x + step, position.y);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      changePosition(position.x - step, position.y);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      changePosition(position.x, position.y + step);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      changePosition(position.x, position.y - step);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onCancel();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-photo-crop-title"
        className={`profile-photo-crop-panel ${theme === 'dark' ? 'app-shell-dark' : ''} max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-4 text-slate-900 shadow-2xl sm:p-7`}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !isSaving) onCancel();
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="profile-photo-crop-title" className="text-xl font-bold">
              Adjust profile photo
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Drag to position, or scroll over the image to zoom.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            aria-label="Close photo editor"
            className="cursor-pointer rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="my-6 flex justify-center">
          <div
            ref={previewRef}
            role="group"
            aria-label="Photo crop preview; use arrow keys to reposition"
            tabIndex={0}
            onKeyDown={handlePreviewKeyDown}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={() => {
              dragRef.current = null;
            }}
            onPointerCancel={() => {
              dragRef.current = null;
            }}
            className="relative h-64 w-64 touch-none select-none overflow-hidden rounded-full bg-slate-200 outline-none ring-2 ring-emerald-500 focus-visible:ring-4"
            style={{ cursor: isSaving ? 'default' : 'grab' }}
          >
            {previewUrl && imageSize && (
              <img
                src={previewUrl}
                alt=""
                draggable={false}
                className="pointer-events-none absolute max-w-none select-none"
                style={{
                  width: renderedWidth,
                  height: renderedHeight,
                  left: imageLeft,
                  top: imageTop,
                }}
              />
            )}
            {isLoading && (
              <span className="absolute inset-0 flex items-center justify-center text-sm text-slate-600">
                Loading image...
              </span>
            )}
          </div>
        </div>

        {imageSize && (
          <div className="space-y-5">
            <div>
              <div className="mb-2 flex items-center justify-between text-sm font-medium">
                <label htmlFor="profile-photo-zoom">Zoom</label>
                <span>{zoom.toFixed(1)}x</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setZoom((current) => Math.max(1, current - 0.1))}
                  disabled={zoom <= 1 || isSaving}
                  aria-label="Zoom out"
                  className="cursor-pointer text-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="profile-photo-zoom"
                  type="range"
                  min="1"
                  max="3"
                  step="0.01"
                  value={zoom}
                  disabled={isSaving}
                  onChange={(event) => setZoom(Number(event.target.value))}
                  className="w-full accent-emerald-600"
                />
                <button
                  type="button"
                  onClick={() => setZoom((current) => Math.min(3, current + 0.1))}
                  disabled={zoom >= 3 || isSaving}
                  aria-label="Zoom in"
                  className="cursor-pointer text-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-medium text-slate-600">
                Horizontal alignment
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={position.x}
                  disabled={overflowX <= 1 || isSaving}
                  onChange={(event) => changePosition(Number(event.target.value), position.y)}
                  aria-label="Horizontal photo alignment"
                  className="mt-2 w-full accent-emerald-600"
                />
              </label>
              <label className="block text-xs font-medium text-slate-600">
                Vertical alignment
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={position.y}
                  disabled={overflowY <= 1 || isSaving}
                  onChange={(event) => changePosition(position.x, Number(event.target.value))}
                  aria-label="Vertical photo alignment"
                  className="mt-2 w-full accent-emerald-600"
                />
              </label>
            </div>
          </div>
        )}

        {error && (
          <p className="mt-4 text-sm font-medium text-rose-600" role="alert">
            {error}
          </p>
        )}

        <div className="mt-7 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!imageSize || isLoading || isSaving}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Check className="h-4 w-4" />
            {isSaving ? 'Saving...' : 'Use photo'}
          </button>
        </div>
      </section>
    </div>,
    document.body
  );
};
