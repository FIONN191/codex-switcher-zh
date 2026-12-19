import { useCallback, useEffect, useState } from "react";
import { isTauriRuntime } from "./platform";

export const LANGUAGE_STORAGE_KEY = "codex-switcher-language";
export const LANGUAGE_CHANGED_EVENT = "codex-switcher-language-changed";

export type AppLanguage = "zh-CN" | "en";

const DEFAULT_LANGUAGE: AppLanguage = "zh-CN";

export function normalizeLanguage(value: unknown): AppLanguage {
  return value === "en" ? "en" : "zh-CN";
}

export function readStoredLanguage(): AppLanguage {
  if (typeof window === "undefined") return DEFAULT_LANGUAGE;
  try {
    const raw = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return raw ? normalizeLanguage(raw) : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

export function applyLanguage(language: AppLanguage): void {
  if (typeof document !== "undefined") {
    document.documentElement.lang = language;
  }
}

export function syncLanguageFromStorage(): AppLanguage {
  const language = readStoredLanguage();
  applyLanguage(language);
  return language;
}

export function setAppLanguage(language: AppLanguage): void {
  applyLanguage(language);
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Ignore storage errors; language still updates for the current session.
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<AppLanguage>(LANGUAGE_CHANGED_EVENT, { detail: language }));
  }

  if (isTauriRuntime()) {
    void import("@tauri-apps/api/event")
      .then(({ emit }) => emit(LANGUAGE_CHANGED_EVENT, language))
      .catch((err) => console.error("Failed to sync tray language:", err));
  }
}

export function getLocaleForLanguage(language: AppLanguage): string {
  return language === "zh-CN" ? "zh-CN" : "en-US";
}

export function pickText(language: AppLanguage, zh: string, en: string): string {
  return language === "zh-CN" ? zh : en;
}

export function useLanguage() {
  const [language, setLanguageState] = useState<AppLanguage>(readStoredLanguage);

  useEffect(() => {
    applyLanguage(language);
  }, [language]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleLocalChange = (event: Event) => {
      const next = normalizeLanguage((event as CustomEvent<AppLanguage>).detail);
      setLanguageState(next);
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === LANGUAGE_STORAGE_KEY) {
        setLanguageState(normalizeLanguage(event.newValue));
      }
    };

    window.addEventListener(LANGUAGE_CHANGED_EVENT, handleLocalChange);
    window.addEventListener("storage", handleStorage);

    let disposed = false;
    let unlisten: (() => void) | undefined;
    if (isTauriRuntime()) {
      void import("@tauri-apps/api/event")
        .then(async ({ listen }) => {
          const stop = await listen<AppLanguage>(LANGUAGE_CHANGED_EVENT, ({ payload }) => {
            const next = normalizeLanguage(payload);
            applyLanguage(next);
            setLanguageState(next);
          });
          if (disposed) stop();
          else unlisten = stop;
        })
        .catch((err) => console.error("Failed to listen for language changes:", err));
    }

    return () => {
      disposed = true;
      window.removeEventListener(LANGUAGE_CHANGED_EVENT, handleLocalChange);
      window.removeEventListener("storage", handleStorage);
      unlisten?.();
    };
  }, []);

  const setLanguage = useCallback((next: AppLanguage) => {
    setLanguageState(next);
    setAppLanguage(next);
  }, []);

  const tr = useCallback(
    (zh: string, en: string) => pickText(language, zh, en),
    [language]
  );

  return {
    language,
    setLanguage,
    isZh: language === "zh-CN",
    locale: getLocaleForLanguage(language),
    tr,
  };
}
