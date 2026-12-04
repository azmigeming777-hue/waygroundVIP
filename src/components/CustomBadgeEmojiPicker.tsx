import React, { useEffect, useState } from 'react';
import { Sparkles, Eye, RefreshCw } from 'lucide-react';
import { CustomBadgeFileItem } from '../types';
import { fetchCustomBadgesList } from '../utils/api';
import { RichGodText } from './RichGodText';

interface CustomBadgeEmojiPickerProps {
  onSelectBadgeToken?: (token: string, item: CustomBadgeFileItem) => void;
  onSelectBadge?: (token: string, item: CustomBadgeFileItem) => void;
  previewText?: string;
  label?: string;
  compact?: boolean;
  mode?: 'insert-token' | 'direct-reaction';
}

/**
 * Automatically reads all existing images from public/custom-badges/ via /api/custom-badges-list.
 * Strictly zero file upload forms — 1-click inserts [badge:filename.png] or sends a reaction.
 */
export const CustomBadgeEmojiPicker: React.FC<CustomBadgeEmojiPickerProps> = React.memo(
  ({
    onSelectBadgeToken,
    onSelectBadge,
    previewText,
    label = 'Sisipkan Custom Badge Emoji (1-Klik dari public/custom-badges/)',
    compact = false,
    mode = 'insert-token',
  }) => {
    const [badges, setBadges] = useState<CustomBadgeFileItem[]>([]);
    const [loading, setLoading] = useState(true);

    const loadBadges = async (force = false) => {
      setLoading(true);
      const list = await fetchCustomBadgesList(force);
      setBadges(list);
      setLoading(false);
    };

    useEffect(() => {
      loadBadges(false);
    }, []);

    return (
      <div className="rounded-xl border border-white/[0.08] bg-[#10121A] p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
            <Sparkles className="w-3.5 h-3.5 text-[#E5B85B] shrink-0" />
            <span>{label}</span>
          </div>
          <button
            type="button"
            onClick={() => loadBadges(true)}
            title="Muat ulang daftar public/custom-badges/"
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 transition-colors"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
            <span>Segarkan</span>
          </button>
        </div>

        {loading ? (
          <div className="py-3 text-center text-xs text-zinc-500">
            Memuat koleksi badge...
          </div>
        ) : badges.length === 0 ? (
          <div className="py-2 text-center text-xs text-zinc-500">
            Tidak ada file gambar ditemukan di public/custom-badges/.
          </div>
        ) : (
          <div
            className={`grid ${
              compact
                ? 'grid-cols-6 sm:grid-cols-8 gap-1.5 max-h-28'
                : 'grid-cols-6 sm:grid-cols-9 gap-1.5 max-h-36'
            } overflow-y-auto pr-1 custom-scrollbar`}
          >
            {badges.map((b) => {
              const token = `[badge:${b.filename}]`;
              const handleSelect = onSelectBadgeToken || onSelectBadge;
              return (
                <button
                  key={b.filename}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelect?.(token, b)}
                  title={
                    mode === 'direct-reaction'
                      ? `Kirim reaksi ${b.filename}`
                      : `Sisipkan ${token}`
                  }
                  className="group relative flex items-center justify-center p-1.5 rounded-lg bg-[#161923] hover:bg-white/[0.1] border border-white/[0.06] hover:border-[#E5B85B]/50 transition-all active:scale-95 cursor-pointer"
                >
                  <img
                    src={b.url}
                    alt={b.filename}
                    className={`pointer-events-none ${
                      compact
                        ? 'w-6 h-6 object-contain transition-transform group-hover:scale-110'
                        : 'w-7 h-7 object-contain transition-transform group-hover:scale-110'
                    }`}
                    loading="lazy"
                    decoding="async"
                  />
                </button>
              );
            })}
          </div>
        )}

        {typeof previewText === 'string' && previewText.trim().length > 0 && (
          <div className="pt-2 border-t border-white/[0.08]">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400 mb-1">
              <Eye className="w-3 h-3 text-zinc-400" />
              <span>Preview</span>
            </div>
            <div className="p-2.5 rounded-lg bg-[#141720] border border-white/[0.06] text-xs sm:text-sm text-zinc-100 leading-relaxed break-words">
              <RichGodText text={previewText} />
            </div>
          </div>
        )}
      </div>
    );
  }
);
CustomBadgeEmojiPicker.displayName = 'CustomBadgeEmojiPicker';

export default CustomBadgeEmojiPicker;
