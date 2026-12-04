import { AccessibilityInfo, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import { selectSpeechVoice, type SelectedSpeechVoice } from '@/src/services/feedback/speechVoice';

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePreferences } from '@/src/features/accessibility/context/PreferencesContext';
import { isSimplifiedGuidance } from '@/src/features/accessibility/mam/mamAccessibilityRegistry';
import type { AccessibilityFeedback, FeedbackType } from '@/src/types/api';
import {
  buildScreenGuidance,
  resolveGuidance,
  resolveVoicePreview,
  type GuidanceHaptic,
  type GuidanceKind,
  type LastAnnouncement
} from '@/src/services/feedback/spokenGuidance';
import { SpeechQueue, type QueuedSpeech } from '@/src/services/feedback/speechQueue';

export type SpeechState = 'idle' | 'speaking' | 'paused';

interface AnnounceOptions {
  type?: FeedbackType;
  kind?: GuidanceKind;
  financial?: boolean;
  sensitive?: boolean;
  privacyFallback?: string;
  privacyOverride?: boolean;
  highPriority?: boolean;
  critical?: boolean;
  force?: boolean;
  key?: string;
  haptic?: GuidanceHaptic;
  forceSpeech?: boolean;
}

interface FeedbackContextValue {
  announce: (message: string, options?: AnnounceOptions) => void;
  announceFeedback: (feedback?: AccessibilityFeedback, options?: AnnounceOptions) => void;
  announceScreen: (title: string, purpose: string, primaryAction?: string) => void;
  announceValidation: (message: string) => void;
  announceFinancial: (message: string, options?: Omit<AnnounceOptions, 'financial' | 'kind'>) => void;
  announceProgress: (message: string) => void;
  stopSpeech: () => void;
  cancelSpeech: () => void;
  replaySpeech: () => boolean;
  pauseSpeech: () => boolean;
  resumeSpeech: () => boolean;
  speechState: SpeechState;
  isSpeaking: boolean;
  previewVoice: () => void;
  previewHaptic: () => void;
}

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

const kindForFeedbackType = (type?: FeedbackType): GuidanceKind => {
  if (type === 'error') return 'validation';
  if (type === 'success') return 'result';
  return 'general';
};

const hapticForFeedbackType = (type?: FeedbackType): GuidanceHaptic => {
  if (type === 'error') return 'error';
  if (type === 'success') return 'success';
  return 'selection';
};

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const { preferences, loading: preferencesLoading } = usePreferences();
  const [screenReaderEnabled, setScreenReaderEnabled] = useState(false);
  const [speechState, setSpeechState] = useState<SpeechState>('idle');
  const lastAnnouncement = useRef<LastAnnouncement | null>(null);
  const speechUnlocked = useRef(Platform.OS !== 'web');
  const speechGeneration = useRef(0);
  const speakItemRef = useRef<(item: QueuedSpeech) => void>(() => undefined);
  const queue = useMemo(() => new SpeechQueue(), []);
  const voiceRef = useRef<SelectedSpeechVoice | null>(null);
  const simplifiedNavigation = isSimplifiedGuidance(preferences);

  useEffect(() => {
    let active = true;

    void AccessibilityInfo.isScreenReaderEnabled()
      .then((enabled) => {
        if (active) setScreenReaderEnabled(enabled);
      })
      .catch(() => undefined);

    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', (enabled) => {
      if (active) setScreenReaderEnabled(enabled);
    });

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    let active = true;
    void Speech.getAvailableVoicesAsync()
      .then((voices) => {
        if (active) voiceRef.current = selectSpeechVoice(voices);
      })
      .catch(() => {
        if (active) voiceRef.current = {};
      });
    return () => {
      active = false;
    };
  }, []);

  const advanceQueue = useCallback(() => {
    const next = queue.complete();
    if (next) speakItemRef.current(next);
    else setSpeechState('idle');
  }, [queue]);

  const speakItem = useCallback(
    (item: QueuedSpeech) => {
      const generation = speechGeneration.current + 1;
      speechGeneration.current = generation;
      setSpeechState('speaking');
      const selected = voiceRef.current ?? {};
      const voiceOptions = {
        ...(selected.language ? { language: selected.language } : {}),
        ...(selected.voice ? { voice: selected.voice } : {})
      };
      void Speech.speak(item.text, {
        ...voiceOptions,
        rate: item.rate,
        pitch: Platform.OS === 'ios' ? 1 : 1.02,
        onStart: () => {
          if (generation === speechGeneration.current) setSpeechState('speaking');
        },
        onDone: () => {
          if (generation === speechGeneration.current) advanceQueue();
        },
        onStopped: () => {
          if (generation === speechGeneration.current) advanceQueue();
        },
        onError: () => {
          if (generation === speechGeneration.current) advanceQueue();
        }
      });
    },
    [advanceQueue]
  );

  useLayoutEffect(() => {
    speakItemRef.current = speakItem;
  }, [speakItem]);

  const queueSpeech = useCallback(
    (text: string, rate: number, critical: boolean, source: string) => {
      const queued = queue.enqueue({ text, rate, priority: critical ? 'critical' : 'standard', source });
      if (!queued) return false;
      if (speechUnlocked.current) {
        const next = queue.next();
        if (next) speakItemRef.current(next);
      }
      return true;
    },
    [queue]
  );

  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const unlock = () => {
      speechUnlocked.current = true;
      void Speech.resume();
      const next = queue.next();
      if (next) speakItemRef.current(next);
    };
    const options: AddEventListenerOptions = { capture: true, once: true };

    window.addEventListener('pointerdown', unlock, options);
    window.addEventListener('keydown', unlock, options);

    return () => {
      window.removeEventListener('pointerdown', unlock, options);
      window.removeEventListener('keydown', unlock, options);
    };
  }, [queue]);

  const vibrate = useCallback(
    (kind: GuidanceHaptic) => {
      if (Platform.OS === 'web' || !preferences.vibrationEnabled || preferences.vibrationIntensity === 0) return;
      const style =
        preferences.vibrationIntensity <= 33
          ? Haptics.ImpactFeedbackStyle.Light
          : preferences.vibrationIntensity <= 66
            ? Haptics.ImpactFeedbackStyle.Medium
            : Haptics.ImpactFeedbackStyle.Heavy;

      if (kind === 'selection' && preferences.vibrationIntensity <= 33) {
        void Haptics.selectionAsync();
        return;
      }
      if ((kind === 'error' || kind === 'success') && preferences.vibrationIntensity >= 67) {
        void Haptics.notificationAsync(
          kind === 'error' ? Haptics.NotificationFeedbackType.Error : Haptics.NotificationFeedbackType.Success
        );
        return;
      }
      void Haptics.impactAsync(style);
    },
    [preferences.vibrationEnabled, preferences.vibrationIntensity]
  );

  const stopSpeech = useCallback(() => {
    speechGeneration.current += 1;
    void Speech.stop();
    queue.stop();
    setSpeechState('idle');
  }, [queue]);

  const cancelSpeech = useCallback(() => {
    speechGeneration.current += 1;
    void Speech.stop();
    queue.cancel();
    setSpeechState('idle');
  }, [queue]);

  const replaySpeech = useCallback(() => {
    speechGeneration.current += 1;
    void Speech.stop();
    const replayItem = queue.replay();
    if (!replayItem) {
      setSpeechState('idle');
      return false;
    }
    if (speechUnlocked.current) speakItemRef.current(replayItem);
    return true;
  }, [queue]);

  const pauseSpeech = useCallback(() => {
    if (Platform.OS === 'android') return false;
    void Speech.pause();
    setSpeechState('paused');
    return true;
  }, []);

  const resumeSpeech = useCallback(() => {
    if (Platform.OS === 'android') return false;
    void Speech.resume();
    setSpeechState('speaking');
    return true;
  }, []);

  const announce = useCallback(
    (message: string, options: AnnounceOptions = {}) => {
      const now = Date.now();
      const effectiveScreenReaderEnabled = Platform.OS === 'web' ? false : screenReaderEnabled;
      const decision = resolveGuidance(
        {
          message,
          kind: options.kind ?? kindForFeedbackType(options.type),
          financial: options.financial,
          sensitive: options.sensitive,
          privacyFallback: options.privacyFallback,
          privacyOverride: options.privacyOverride,
          highPriority: options.highPriority,
          critical: options.critical,
          force: options.force,
          key: options.key,
          haptic: options.haptic ?? hapticForFeedbackType(options.type),
          forceSpeech: options.forceSpeech
        },
        {
          voiceGuidanceEnabled: preferences.voiceGuidanceEnabled,
          financialAnnouncementsEnabled: preferences.financialAnnouncementsEnabled,
          privacyMode: preferences.privacyMode || preferencesLoading,
          voiceSpeed: preferences.voiceSpeed,
          screenReaderEnabled: effectiveScreenReaderEnabled,
          simplifiedNavigation
        },
        lastAnnouncement.current,
        now
      );

      if (!decision.shouldAnnounce) return;
      lastAnnouncement.current = { key: decision.dedupeKey, at: now };

      if (decision.useScreenReader) void AccessibilityInfo.announceForAccessibility(decision.text);
      if (decision.useSpeech) queueSpeech(decision.text, decision.rate, decision.critical, decision.dedupeKey);
      if (decision.haptic) vibrate(decision.haptic);
    },
    [
      preferences.financialAnnouncementsEnabled,
      preferences.privacyMode,
      preferences.voiceGuidanceEnabled,
      preferences.voiceSpeed,
      preferencesLoading,
      simplifiedNavigation,
      screenReaderEnabled,
      queueSpeech,
      vibrate
    ]
  );

  const announceFeedback = useCallback(
    (feedback?: AccessibilityFeedback, options: AnnounceOptions = {}) => {
      if (!feedback?.announce) return;
      announce(feedback.announcement, {
        ...options,
        type: feedback.type,
        highPriority: feedback.priority === 'high' || options.highPriority,
        force: feedback.priority === 'high' || options.force,
        haptic: options.haptic ?? hapticForFeedbackType(feedback.type)
      });
    },
    [announce]
  );

  const announceScreen = useCallback(
    (title: string, purpose: string, primaryAction?: string) => {
      announce(buildScreenGuidance(title, purpose, primaryAction, simplifiedNavigation), {
        kind: 'navigation',
        key: `screen:${title}`
      });
    },
    [announce, simplifiedNavigation]
  );

  const announceValidation = useCallback(
    (message: string) => {
      announce(message, { kind: 'validation', highPriority: true, haptic: 'error' });
    },
    [announce]
  );

  const announceFinancial = useCallback(
    (message: string, options: Omit<AnnounceOptions, 'financial' | 'kind'> = {}) => {
      announce(message, { ...options, kind: 'financial', financial: true, sensitive: true });
    },
    [announce]
  );

  const announceProgress = useCallback(
    (message: string) => {
      announce(message, { kind: 'progress' });
    },
    [announce]
  );

  const previewVoice = useCallback(() => {
    const preview = resolveVoicePreview({
      voiceGuidanceEnabled: preferences.voiceGuidanceEnabled,
      screenReaderEnabled: Platform.OS === 'web' ? false : screenReaderEnabled
    });
    if (!preview.shouldAnnounce) {
      stopSpeech();
      vibrate('selection');
      return;
    }
    announce('Voice guidance is on. AccessFlow will announce important banking updates.', {
      key: 'voice-preview',
      force: true,
      highPriority: true,
      haptic: 'selection'
    });
  }, [announce, preferences.voiceGuidanceEnabled, screenReaderEnabled, stopSpeech, vibrate]);

  const previewHaptic = useCallback(() => {
    vibrate('success');
  }, [vibrate]);

  const value = useMemo<FeedbackContextValue>(
    () => ({
      announce,
      announceFeedback,
      announceScreen,
      announceValidation,
      announceFinancial,
      announceProgress,
      stopSpeech,
      cancelSpeech,
      replaySpeech,
      pauseSpeech,
      resumeSpeech,
      speechState,
      isSpeaking: speechState === 'speaking',
      previewVoice,
      previewHaptic
    }),
    [
      announce,
      announceFeedback,
      announceScreen,
      announceValidation,
      announceFinancial,
      announceProgress,
      stopSpeech,
      cancelSpeech,
      replaySpeech,
      pauseSpeech,
      resumeSpeech,
      speechState,
      previewVoice,
      previewHaptic
    ]
  );

  return <FeedbackContext.Provider value={value}>{children}</FeedbackContext.Provider>;
}

export function useFeedback() {
  const value = useContext(FeedbackContext);
  if (!value) throw new Error('useFeedback must be used inside FeedbackProvider');
  return value;
}
