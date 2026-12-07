import React, { useRef, useState, useEffect } from 'react';
import { FlashcardQuestion, QuizSettings, SavedQuiz, ThemeId } from '../types';
import { parseExcelQuizFile, downloadExcelTemplate, SAMPLE_PRESET_QUIZZES } from '../utils/excelParser';
import { THEME_PRESETS, getThemePreset } from '../utils/themes';
import { isProtectionActive } from '../utils/security';
import { SiteCreatorInfo, godUpdateSiteCreatorName } from '../utils/api';
import { getGodStyleConfig } from '../utils/godStyles';
import { OwnerNameText } from './OwnerNameText';
import { GodBadge } from './OwnerBadge';
import { UserAvatar } from './UserAvatar';
import {
  UploadCloud,
  FileSpreadsheet,
  Settings2,
  Clock,
  Volume2,
  VolumeX,
  Layers,
  History,
  Trash2,
  Play,
  Download,
  Image as ImageIcon,
  Check,
  AlertCircle,
  X,
  Palette,
  Shuffle,
  Dices,
  CheckCircle2,
  Sparkles,
  Lock,
  ShieldCheck,
  KeyRound,
  Infinity as InfinityIcon,
  Pencil
} from 'lucide-react';

interface UploadAndSettingsProps {
  settings: QuizSettings;
  onUpdateSettings: (newSettings: QuizSettings) => void;
  savedQuizzes: SavedQuiz[];
  onStartQuiz: (
    questions: FlashcardQuestion[],
    quizTitle: string,
    fileName: string,
    overrideSettings?: Partial<QuizSettings>
  ) => void;
  onDeleteSavedQuiz: (id: string) => void;
  onOpenSecuritySettings?: () => void;
  onLockNow?: () => void;
  siteCreator?: SiteCreatorInfo | null;
  onViewCreatorProfile?: (username: string) => void;
  isCurrentUserGod?: boolean;
  currentUsername?: string;
  onSiteCreatorUpdated?: (updated: SiteCreatorInfo) => void;
}

export const UploadAndSettings: React.FC<UploadAndSettingsProps> = ({
  settings,
  onUpdateSettings,
  savedQuizzes,
  onStartQuiz,
  onDeleteSavedQuiz,
  onOpenSecuritySettings,
  onLockNow,
  siteCreator,
  onViewCreatorProfile,
  isCurrentUserGod = false,
  currentUsername,
  onSiteCreatorUpdated,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<'upload' | 'history' | 'presets'>('upload');
  const [isDragging, setIsDragging] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [isEditingCreatorName, setIsEditingCreatorName] = useState(false);
  const [creatorNameInput, setCreatorNameInput] = useState('');
  const [isSavingCreatorName, setIsSavingCreatorName] = useState(false);

  // Local settings edit state
  const [localSettings, setLocalSettings] = useState<QuizSettings>(settings);

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  // Apply active theme color and typography style here: resolve dynamic theme preset
  const currentTheme = getThemePreset(localSettings.themeId);

  const handleSettingChange = <K extends keyof QuizSettings>(key: K, val: QuizSettings[K]) => {
    const updated = { ...localSettings, [key]: val };
    setLocalSettings(updated);
    onUpdateSettings(updated);
  };

  const processFile = async (file: File) => {
    setParseError(null);
    setIsLoadingFile(true);

    try {
      const questions = await parseExcelQuizFile(file);
      const title = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
      setIsLoadingFile(false);
      onStartQuiz(questions, title, file.name, {
        shuffleQuestions: localSettings.shuffleQuestions,
        shuffleOptions: localSettings.shuffleOptions,
        noTimer: Boolean(localSettings.noTimer),
      });
    } catch (err: unknown) {
      setIsLoadingFile(false);
      if (err instanceof Error) {
        setParseError(err.message);
      } else {
        setParseError('Gagal memproses file. Pastikan format kolom sesuai.');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      e.target.value = '';
      processFile(selectedFile);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6" id="upload-settings-section">
      {/* Hero Header */}
      <div className="text-center space-y-3 pt-4">
        <h1 className="flex flex-col items-center justify-center gap-3.5 sm:gap-4 text-3xl sm:text-5xl font-black text-white tracking-tight">
          <span className="leading-tight">
            Flashcard Kuis{' '}
            <span
              className={`text-transparent bg-clip-text bg-gradient-to-r ${currentTheme.gradientText} drop-shadow-sm`}
            >
              Interaktif
            </span>
          </span>

          {siteCreator && (() => {
            const creatorGodCfg = getGodStyleConfig(
              siteCreator.godTitleStyle || siteCreator.godNameStyle || 'inferno-red'
            );
            const displayedCreatorName = siteCreator.creatorLabel || siteCreator.username || 'apip';
            const canOpenProfile = Boolean(onViewCreatorProfile && siteCreator.hasProfile !== false);

            const handleSaveCreatorName = async (resetToDefault = false) => {
              if (!isCurrentUserGod || !currentUsername) return;
              setIsSavingCreatorName(true);
              const res = await godUpdateSiteCreatorName(
                currentUsername,
                resetToDefault ? '' : creatorNameInput.trim()
              );
              setIsSavingCreatorName(false);
              if (res.success && res.creator && onSiteCreatorUpdated) {
                onSiteCreatorUpdated(res.creator);
                setIsEditingCreatorName(false);
              }
            };

            return (
              <span className="relative inline-flex flex-col items-center justify-center max-w-full overflow-visible pt-1 gap-2">
                <span className="relative inline-flex items-center justify-center max-w-full overflow-visible">
                  {/* Flanking luminous hairlines */}
                  <span
                    aria-hidden="true"
                    className="hidden sm:block w-14 h-[1.5px] mr-3 rounded-full opacity-80"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${creatorGodCfg.swatchPrimary}, ${creatorGodCfg.swatchHighlight})`,
                      boxShadow: `0 0 10px ${creatorGodCfg.swatchPrimary}`,
                    }}
                  />

                  {/* Clickable GOD Creator Signature Crest (Visible to Everyone) */}
                  <span
                    role={canOpenProfile ? 'button' : undefined}
                    tabIndex={canOpenProfile ? 0 : undefined}
                    onClick={() => canOpenProfile && onViewCreatorProfile!(siteCreator.username)}
                    onKeyDown={(e) => {
                      if (canOpenProfile && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        onViewCreatorProfile!(siteCreator.username);
                      }
                    }}
                    title={
                      canOpenProfile
                        ? `Dibuat oleh ${displayedCreatorName} — Klik untuk melihat profil publik`
                        : `Dibuat oleh ${displayedCreatorName}`
                    }
                    style={{
                      borderColor: `${creatorGodCfg.swatchPrimary}cc`,
                      background: `linear-gradient(135deg, ${creatorGodCfg.borderStrokeDark}f0 0%, rgba(10, 6, 18, 0.92) 48%, ${creatorGodCfg.borderDragonStops[3]}e8 100%)`,
                      boxShadow: `0 0 28px ${creatorGodCfg.swatchPrimary}55, 0 0 54px ${creatorGodCfg.swatchSecondary}28, inset 0 1px 1px rgba(255,255,255,0.28)`,
                    }}
                    className={`group relative inline-flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-2xl border backdrop-blur-2xl overflow-visible transition-all duration-300 ${
                      canOpenProfile
                        ? 'cursor-pointer hover:scale-[1.04] active:scale-[0.98]'
                        : ''
                    }`}
                  >
                    {/* Ambient elemental aura behind crest */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-2 rounded-3xl opacity-45 group-hover:opacity-75 blur-xl transition-opacity duration-300 -z-10"
                      style={{
                        background: `radial-gradient(ellipse at center, ${creatorGodCfg.swatchPrimary}88 0%, ${creatorGodCfg.swatchSecondary}44 48%, transparent 75%)`,
                      }}
                    />

                    {/* Top specular glass glint */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-4 top-0 h-[1.5px] rounded-full opacity-90"
                      style={{
                        background: `linear-gradient(90deg, transparent, ${creatorGodCfg.swatchHighlight}, transparent)`,
                      }}
                    />

                    {/* Full GOD Profile Photo + Elemental Dragon Border (Visible to Everyone) */}
                    <span className="relative inline-flex items-center justify-center shrink-0 overflow-visible mx-1 my-0.5">
                      <UserAvatar
                        avatar={siteCreator.avatar}
                        size="md"
                        isGod={true}
                        godStyle={siteCreator.godBorderStyle || 'inferno-red'}
                        glow
                        accentColor={creatorGodCfg.swatchPrimary}
                      />
                    </span>

                    {/* Crisp "BY" Prefix */}
                    <span
                      className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.26em] select-none"
                      style={{
                        color: creatorGodCfg.swatchHighlight,
                        textShadow: `0 0 10px ${creatorGodCfg.swatchPrimary}aa`,
                      }}
                    >
                      by
                    </span>

                    {/* GOD Name with full Elemental Crown & Flame Typography */}
                    <OwnerNameText
                      name={displayedCreatorName}
                      isGod={true}
                      isOwner={true}
                      isVip={true}
                      effect={siteCreator.ownerNameEffect || 'crimson-inferno'}
                      animation={siteCreator.ownerNameAnimation || 'flame-flicker'}
                      godStyle={siteCreator.godNameStyle || 'inferno-red'}
                      className="text-sm sm:text-lg font-black tracking-wide leading-normal"
                    />

                    {/* GOD Title Badge (always proudly displayed as GOD) */}
                    <GodBadge
                      size="sm"
                      godStyle={siteCreator.godTitleStyle || 'inferno-red'}
                      displayRole="god"
                      badgeId={siteCreator.activeBadgeId}
                    />

                    {/* GOD-Exclusive Inline Edit Name Trigger */}
                    {isCurrentUserGod && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCreatorNameInput(displayedCreatorName);
                          setIsEditingCreatorName((v) => !v);
                        }}
                        title="Ubah nama kreator yang tampil di beranda untuk semua orang (Khusus GOD)"
                        className="ml-0.5 p-1 rounded-lg bg-white/10 hover:bg-white/25 border border-white/20 text-white/90 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    )}
                  </span>

                  {/* Right flanking luminous hairline */}
                  <span
                    aria-hidden="true"
                    className="hidden sm:block w-14 h-[1.5px] ml-3 rounded-full opacity-80"
                    style={{
                      background: `linear-gradient(270deg, transparent, ${creatorGodCfg.swatchPrimary}, ${creatorGodCfg.swatchHighlight})`,
                      boxShadow: `0 0 10px ${creatorGodCfg.swatchPrimary}`,
                    }}
                  />
                </span>

                {/* GOD Inline Creator Name Editor */}
                {isCurrentUserGod && isEditingCreatorName && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex flex-wrap items-center justify-center gap-1.5 px-3 py-2 rounded-2xl bg-slate-950/90 border border-red-500/50 shadow-xl text-xs font-normal tracking-normal"
                  >
                    <input
                      type="text"
                      value={creatorNameInput}
                      onChange={(e) => setCreatorNameInput(e.target.value)}
                      maxLength={24}
                      placeholder="Nama kreator GOD..."
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 focus:border-amber-400 text-white text-xs font-bold outline-none w-40"
                    />
                    <button
                      type="button"
                      disabled={isSavingCreatorName || !creatorNameInput.trim()}
                      onClick={() => handleSaveCreatorName(false)}
                      className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50"
                    >
                      {isSavingCreatorName ? '...' : 'Simpan'}
                    </button>
                    <button
                      type="button"
                      disabled={isSavingCreatorName}
                      onClick={() => handleSaveCreatorName(true)}
                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
                      title="Kembalikan ke username GOD"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingCreatorName(false)}
                      className="p-1 rounded-lg bg-slate-900 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </span>
            );
          })()}
        </h1>
      </div>

      {/* Quick Settings Bar (Always Visible for Convenience) */}
      <div className="glass-panel rounded-2xl p-4 border border-white/15 flex flex-wrap items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center gap-3 flex-wrap">
          {/* No Timer / Untimed Mode Toggle */}
          <button
            type="button"
            id="toggle-no-timer"
            onClick={() => handleSettingChange('noTimer', !localSettings.noTimer)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-extrabold transition-all cursor-pointer ${
              localSettings.noTimer
                ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.35)]'
                : 'glass-tile text-slate-300 hover:text-white'
            }`}
            title="Mainkan kuis tanpa batas waktu (tidak ada jeda baca otomatis atau waktu habis)"
          >
            <InfinityIcon className={`w-4 h-4 ${localSettings.noTimer ? 'text-emerald-300' : 'text-slate-400'}`} />
            <span>Tanpa Waktu: {localSettings.noTimer ? 'ON' : 'OFF'}</span>
          </button>

          {/* Read Question Delay Timer */}
          <div
            className={`flex items-center gap-2 glass-tile px-3 py-1.5 rounded-xl transition-opacity ${
              localSettings.noTimer ? 'opacity-40 pointer-events-none select-none' : ''
            }`}
            title="Waktu jeda membaca soal sebelum opsi jawaban muncul"
          >
            <Clock className="w-4 h-4 text-cyan-300" />
            <span className="text-xs font-semibold text-slate-200">Baca Soal:</span>
            <input
              type="number"
              min="1"
              max="30"
              disabled={Boolean(localSettings.noTimer)}
              value={localSettings.readQuestionTimer}
              onChange={(e) => handleSettingChange('readQuestionTimer', Math.max(1, parseInt(e.target.value) || 3))}
              className="w-12 glass-input text-white font-bold text-center px-1 py-0.5 rounded-lg focus:outline-none focus:border-cyan-400 text-sm"
              title="Waktu membaca soal sebelum opsi jawaban muncul"
            />
            <span className="text-xs text-slate-300 font-medium">dtk</span>
          </div>

          {/* Question Timer */}
          <div
            className={`flex items-center gap-2 glass-tile px-3 py-1.5 rounded-xl transition-opacity ${
              localSettings.noTimer ? 'opacity-40 pointer-events-none select-none' : ''
            }`}
            title="Waktu untuk memilih jawaban setelah opsi muncul"
          >
            <Clock className="w-4 h-4 text-indigo-300" />
            <span className="text-xs font-semibold text-slate-200">Waktu Jawab:</span>
            <input
              type="number"
              min="2"
              max="60"
              disabled={Boolean(localSettings.noTimer)}
              value={localSettings.questionTimer}
              onChange={(e) => handleSettingChange('questionTimer', Math.max(1, parseInt(e.target.value) || 5))}
              className="w-12 glass-input text-white font-bold text-center px-1 py-0.5 rounded-lg focus:outline-none focus:border-indigo-400 text-sm"
              title="Waktu berjalan untuk memilih jawaban soal"
            />
            <span className="text-xs text-slate-300 font-medium">dtk</span>
          </div>

          {/* Answer Timer */}
          <div
            className={`flex items-center gap-2 glass-tile px-3 py-1.5 rounded-xl transition-opacity ${
              localSettings.noTimer ? 'opacity-40 pointer-events-none select-none' : ''
            }`}
            title="Waktu kartu memperlihatkan kunci jawaban di sisi belakang"
          >
            <Clock className="w-4 h-4 text-emerald-300" />
            <span className="text-xs font-semibold text-slate-200">Tinjau Kunci:</span>
            <input
              type="number"
              min="1"
              max="30"
              disabled={Boolean(localSettings.noTimer)}
              value={localSettings.answerTimer}
              onChange={(e) => handleSettingChange('answerTimer', Math.max(1, parseInt(e.target.value) || 3))}
              className="w-12 glass-input text-white font-bold text-center px-1 py-0.5 rounded-lg focus:outline-none focus:border-emerald-400 text-sm"
              title="Waktu kartu memperlihatkan kunci jawaban sebelum lanjut"
            />
            <span className="text-xs text-slate-300 font-medium">dtk</span>
          </div>

          {/* Sound Toggle */}
          <button
            onClick={() => handleSettingChange('soundEnabled', !localSettings.soundEnabled)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              localSettings.soundEnabled
                ? `${currentTheme.badgeBgClass} ${currentTheme.accentGlowClass}`
                : 'bg-slate-900/60 border-slate-700 text-slate-400'
            }`}
          >
            {localSettings.soundEnabled ? (
              <Volume2 className={`w-4 h-4 ${currentTheme.accentClass}`} />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            <span className={localSettings.soundEnabled ? currentTheme.accentClass : ''}>
              {localSettings.soundEnabled ? 'Suara Aktif' : 'Mute'}
            </span>
          </button>

          {/* Shuffle Questions Toggle */}
          <button
            type="button"
            id="toggle-shuffle-questions"
            onClick={() => handleSettingChange('shuffleQuestions', !localSettings.shuffleQuestions)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              localSettings.shuffleQuestions
                ? `${currentTheme.badgeBgClass} ${currentTheme.accentGlowClass}`
                : 'bg-slate-900/60 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
            title="Acak urutan kemunculan soal saat kuis dimainkan"
          >
            <Shuffle className={`w-4 h-4 ${localSettings.shuffleQuestions ? currentTheme.accentClass : 'text-slate-400'}`} />
            <span className={localSettings.shuffleQuestions ? currentTheme.accentClass : ''}>
              Acak Soal: {localSettings.shuffleQuestions ? 'ON' : 'OFF'}
            </span>
          </button>

          {/* Shuffle Options Toggle */}
          <button
            type="button"
            id="toggle-shuffle-options"
            onClick={() => handleSettingChange('shuffleOptions', !localSettings.shuffleOptions)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              localSettings.shuffleOptions
                ? `${currentTheme.badgeBgClass} ${currentTheme.accentGlowClass}`
                : 'bg-slate-900/60 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
            title="Acak posisi pilihan jawaban A, B, C, D, E di setiap soal agar tidak menghafal letak kunci"
          >
            <Dices className={`w-4 h-4 ${localSettings.shuffleOptions ? currentTheme.accentClass : 'text-slate-400'}`} />
            <span className={localSettings.shuffleOptions ? currentTheme.accentClass : ''}>
              Acak Opsi A-E: {localSettings.shuffleOptions ? 'ON' : 'OFF'}
            </span>
          </button>




        </div>
      </div>

      {/* Main Mode Tabs */}
      <div className="flex border-b border-slate-800 gap-1 sm:gap-2 overflow-x-auto no-scrollbar">
        <button
          id="tab-upload"
          onClick={() => setActiveTab('upload')}
          style={{ borderBottomColor: activeTab === 'upload' ? currentTheme.accentColor : 'transparent' }}
          className={`flex items-center gap-1.5 pb-2.5 sm:pb-3 px-2.5 sm:px-4 font-bold text-xs sm:text-sm transition-all border-b-2 shrink-0 cursor-pointer ${
            activeTab === 'upload'
              ? currentTheme.accentClass
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <UploadCloud className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Upload File Excel</span>
        </button>

        <button
          id="tab-history"
          onClick={() => setActiveTab('history')}
          style={{ borderBottomColor: activeTab === 'history' ? currentTheme.accentColor : 'transparent' }}
          className={`flex items-center gap-1.5 pb-2.5 sm:pb-3 px-2.5 sm:px-4 font-bold text-xs sm:text-sm transition-all border-b-2 shrink-0 cursor-pointer ${
            activeTab === 'history'
              ? currentTheme.accentClass
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <History className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Riwayat ({savedQuizzes.length})</span>
        </button>

        <button
          id="tab-presets"
          onClick={() => setActiveTab('presets')}
          style={{ borderBottomColor: activeTab === 'presets' ? currentTheme.accentColor : 'transparent' }}
          className={`flex items-center gap-1.5 pb-2.5 sm:pb-3 px-2.5 sm:px-4 font-bold text-xs sm:text-sm transition-all border-b-2 shrink-0 cursor-pointer ${
            activeTab === 'presets'
              ? currentTheme.accentClass
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Contoh Soal</span>
        </button>
      </div>

      {/* Error notification if parse fails */}
      {parseError && (
        <div className="p-4 rounded-2xl bg-rose-950/70 border border-rose-500/50 text-rose-200 flex items-start gap-3 animate-shake">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-bold">Gagal Membaca File</p>
            <p className="text-rose-300/90 mt-0.5">{parseError}</p>
            <button
              onClick={downloadExcelTemplate}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-white underline hover:text-rose-100"
            >
              <Download className="w-3.5 h-3.5" /> Unduh Template Excel Contoh
            </button>
          </div>
        </div>
      )}

      {/* TAB CONTENT: UPLOAD */}
      {activeTab === 'upload' && (
        <div className="space-y-6">
          {/* Automatic Question & Option Randomization Feature Banner */}
          <div className="glass-panel rounded-2xl p-4 border border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
            <div className="flex items-start gap-3">
              <div className={`p-2.5 rounded-xl bg-white/10 ${currentTheme.accentClass} shrink-0 mt-0.5`}>
                <Dices className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-bold text-white">Mode Acak Variatif Aktif (Anti-Ketebak & Anti-Hafal)</h4>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${currentTheme.badgeBgClass}`}>
                    Auto-Shuffle
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Soal dan opsi pilihan (A, B, C, D, E) diacak secara kriptografis & variatif: urutan soal dikocok penuh dan kunci jawaban disebar merata di setiap huruf tanpa pola berulang.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-center">
              <button
                type="button"
                onClick={() => handleSettingChange('shuffleQuestions', !localSettings.shuffleQuestions)}
                className={`text-xs px-2.5 py-1.5 rounded-xl border font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  localSettings.shuffleQuestions
                    ? `${currentTheme.badgeBgClass} ${currentTheme.accentGlowClass} text-white`
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
                title="Klik untuk mengubah mode acak urutan soal"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Soal: {localSettings.shuffleQuestions ? 'Acak ✓' : 'Sesuai File'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSettingChange('shuffleOptions', !localSettings.shuffleOptions)}
                className={`text-xs px-2.5 py-1.5 rounded-xl border font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  localSettings.shuffleOptions
                    ? `${currentTheme.badgeBgClass} ${currentTheme.accentGlowClass} text-white`
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
                title="Klik untuk mengubah mode acak opsi jawaban"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>Opsi A-E: {localSettings.shuffleOptions ? 'Acak ✓' : 'Sesuai File'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSettingChange('liteMode', !localSettings.liteMode)}
                className={`text-xs px-2.5 py-1.5 rounded-xl border font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  localSettings.liteMode
                    ? 'bg-emerald-950/85 border-emerald-400/60 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
                title="Mode Performa 60 FPS: Kurangi blur dan matikan partikel berat untuk HP/Perangkat Low-End"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Mode Performa: {localSettings.liteMode ? 'Lite 60FPS ✓' : 'Penuh'}</span>
              </button>
            </div>
          </div>

          {/* Dropzone Container */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative glass-card rounded-3xl p-6 sm:p-8 text-center border-2 border-dashed transition-all duration-300 cursor-pointer ${
              isDragging
                ? `${currentTheme.cardBorderHighlight} brightness-115 ${currentTheme.accentGlowClass} scale-[1.01]`
                : `border-white/25 hover:border-white/45 hover:brightness-110`
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".xlsx, .xls, .csv, .tsv, .tex, .latex"
              className="hidden"
            />

            <div className="relative z-10 max-w-md mx-auto flex flex-col items-center justify-center space-y-2.5">
              <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${currentTheme.actionBtnGradient} flex items-center justify-center text-white border border-white/30 ${currentTheme.accentGlowClass}`}>
                {isLoadingFile ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <FileSpreadsheet className="w-6 h-6" />
                )}
              </div>

              <div>
                <h3 className="text-base sm:text-lg font-bold text-white">
                  Tarik & Taruh file Excel (.xlsx / .csv) atau LaTeX (.tex) di sini
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  atau <span className={`${currentTheme.accentClass} underline font-semibold`}>klik untuk memilih file dari komputer</span>
                </p>
              </div>

              <div className="pt-1 flex flex-wrap items-center justify-center gap-1.5 text-[11px] text-slate-200">
                <span className="px-2.5 py-0.5 rounded-lg glass-tile font-mono">.xlsx</span>
                <span className="px-2.5 py-0.5 rounded-lg glass-tile font-mono">.xls</span>
                <span className="px-2.5 py-0.5 rounded-lg glass-tile font-mono">.csv</span>
                <span className="px-2.5 py-0.5 rounded-lg glass-tile font-mono">.tex (LaTeX)</span>
              </div>
            </div>
          </div>

          {/* Format Requirements Info & Template Downloader */}
          <div className="glass-panel rounded-2xl p-5 border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                Format Kolom Excel (Support Teks, Rumus LaTeX & Visual Opsional)
              </h4>
              <p className="text-xs text-slate-300">
                Wajib: <strong className="text-white">Pertanyaan</strong>,{' '}
                <strong className="text-white">Pilihan A–D</strong> (+ opsional{' '}
                <strong className="text-rose-200">Pilihan E</strong> untuk 5 opsi), dan{' '}
                <strong className="text-white">Kunci Jawaban</strong> (A/B/C/D/E). Mendukung rumus <strong className="text-amber-200">LaTeX</strong> (<code className="px-1 py-0.5 rounded bg-white/10 text-[10px]">$...$</code>, <code className="px-1 py-0.5 rounded bg-white/10 text-[10px]">$$...$$</code>, <code className="px-1 py-0.5 rounded bg-white/10 text-[10px]">\frac</code>, <code className="px-1 py-0.5 rounded bg-white/10 text-[10px]">\sqrt</code>) maupun upload file <code className="px-1 py-0.5 rounded bg-white/10 text-[10px]">.tex</code> langsung.
              </p>
              <p className="text-xs text-cyan-200/90 flex items-start gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-cyan-300 shrink-0 mt-0.5" />
                <span>
                  Opsional Visual: Tambahkan kolom <strong className="text-white">Gambar Soal</strong>,{' '}
                  <strong className="text-white">Gambar A–E</strong>, atau isi langsung URL gambar / <code className="px-1 py-0.5 rounded bg-white/10 text-[10px]">=IMAGE()</code> / sisipkan gambar di sel Excel <code className="px-1 py-0.5 rounded bg-white/10 text-[10px]">.xlsx</code> (termasuk opsi khusus gambar tanpa teks). Tambah kolom <strong className="text-white">Pembahasan</strong> bila perlu.
                </span>
              </p>
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                downloadExcelTemplate();
              }}
              className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md active:scale-95 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Template Excel</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB CONTENT: HISTORY (Riwayat File yang pernah diupload) */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-300">
              Pilih kuis dari riwayat file yang pernah Anda upload sebelumnya tanpa perlu mengunggah ulang:
            </p>
          </div>

          {savedQuizzes.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-slate-900/40 border border-slate-800 text-slate-400 space-y-2">
              <History className="w-8 h-8 mx-auto text-slate-600" />
              <p className="font-semibold text-slate-300">Belum Ada Riwayat Kuis</p>
              <p className="text-xs">
                File Excel yang Anda unggah otomatis tersimpan di sini untuk digunakan kembali kapan saja.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedQuizzes.map((quiz) => (
                <div
                  key={quiz.id}
                  className={`glass-card rounded-2xl p-5 border border-white/10 hover:${currentTheme.cardBorderHighlight} transition-all flex flex-col justify-between group`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className={`font-bold text-white text-base group-hover:${currentTheme.accentClass} transition-colors`}>
                        {quiz.title}
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        File: {quiz.fileName} • {quiz.questionsCount || quiz.questions?.length || 0} Soal
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Diupload: {new Date(quiz.uploadedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>

                    <button
                      onClick={() => onDeleteSavedQuiz(quiz.id)}
                      className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
                      title="Hapus dari riwayat"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-400">Siap dimainkan</span>
                    <button
                      onClick={() =>
                        onStartQuiz(quiz.questions, quiz.title, quiz.fileName, {
                          shuffleQuestions: localSettings.shuffleQuestions,
                          shuffleOptions: localSettings.shuffleOptions,
                          noTimer: Boolean(localSettings.noTimer),
                        })
                      }
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r ${currentTheme.actionBtnGradient} hover:brightness-110 text-white text-xs font-bold shadow-md active:scale-95 transition-all cursor-pointer`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Mulai Kuis</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: PRESETS */}
      {activeTab === 'presets' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {SAMPLE_PRESET_QUIZZES.map((preset, idx) => (
            <div
              key={idx}
              className="glass-card rounded-2xl p-5 border border-white/10 hover:border-purple-500/50 transition-all flex flex-col justify-between"
            >
              <div>
                <div className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md ${currentTheme.badgeBgClass} text-xs font-bold mb-2`}>
                  <Layers className={`w-3 h-3 ${currentTheme.accentClass}`} /> 
                  <span className={currentTheme.accentClass}>Preset Wayground</span>
                </div>
                <h4 className="font-bold text-white text-lg">{preset.title}</h4>
                <p className="text-xs text-slate-300 mt-1">{preset.desc}</p>
                <p className="text-xs font-semibold text-slate-400 mt-2">
                  Total: {preset.questions.length} Soal Pilihan Ganda
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-end">
                <button
                  onClick={() =>
                    onStartQuiz(preset.questions, preset.title, `${preset.title}.xlsx`, {
                      shuffleQuestions: localSettings.shuffleQuestions,
                      shuffleOptions: localSettings.shuffleOptions,
                      noTimer: Boolean(localSettings.noTimer),
                    })
                  }
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r ${currentTheme.actionBtnGradient} hover:brightness-110 text-white text-xs font-extrabold ${currentTheme.accentGlowClass} active:scale-95 transition-all cursor-pointer`}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Coba Mainkan Preset Ini</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
