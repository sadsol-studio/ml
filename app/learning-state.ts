import { useCallback, useEffect, useState } from "react";
import { emptyProgress, maxNoteLength, maxNotes, mergeProgress, type LessonNote, type Progress } from "./progress/data";
import { openProgressStorage, type ProgressStorage } from "./progress/storage.client";

export type Theme = "light" | "dark" | "system";

export function useLearningState() {
  const [saved, setSaved] = useState<Progress | null>(null);
  const [storageMode, setStorageMode] = useState<ProgressStorage["mode"] | null>(null);
  const [storageError, setStorageError] = useState(false);
  const [theme, setTheme] = useState<Theme>("system");

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void openProgressStorage().then(async (storage) => {
      if (!active) return;
      const value = await storage.read();
      if (!active) return;
      setSaved(value);
      setStorageMode(storage.mode);
      unsubscribe = storage.subscribe(setSaved);
    }).catch(() => {
      if (active) setStorageError(true);
    });
    try {
      const theme = localStorage.getItem("sadsol.ml.theme");
      if (theme === "light" || theme === "dark") setTheme(theme);
    } catch {}
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const update = useCallback(async (apply: (value: Progress) => Progress) => {
    const storage = await openProgressStorage();
    await storage.update(apply);
  }, []);

  const recordActivity = useCallback((apply: (value: Progress) => Progress) => {
    void update(apply).then(() => setStorageError(false), () => setStorageError(true));
  }, [update]);

  function toggleLesson(id: string, completed: boolean) {
    recordActivity((value) => {
      const marked = value.completed.includes(id);
      if (marked === completed) return value;
      return {
        ...value,
        completed: completed ? [...value.completed, id] : value.completed.filter((item) => item !== id),
        lastLesson: id,
      };
    });
  }

  const visitLesson = useCallback((id: string) => {
    recordActivity((value) => value.lastLesson === id ? value : { ...value, lastLesson: id });
  }, [recordActivity]);

  function passQuiz(id: string) {
    recordActivity((value) => value.passed.includes(id) ? value : { ...value, passed: [...value.passed, id] });
  }

  function addNote(lessonId: string, value: string) {
    const text = value.trim();
    if (!text || text.length > maxNoteLength) throw new Error("Invalid note");
    const note = { id: crypto.randomUUID(), lessonId, text };
    return update((current) => {
      if (current.notes.length >= maxNotes) throw new Error("Note limit reached");
      return { ...current, notes: [...current.notes, note] };
    });
  }

  function changeNote(note: LessonNote) {
    const text = note.text.trim();
    if (!text || text.length > maxNoteLength) throw new Error("Invalid note");
    return update((current) => ({
      ...current,
      notes: current.notes.map((item) => item.id === note.id ? { ...item, text } : item),
    }));
  }

  function removeNote(id: string) {
    return update((current) => ({ ...current, notes: current.notes.filter((note) => note.id !== id) }));
  }

  function importProgress(value: Progress) {
    return update((current) => mergeProgress(current, value));
  }

  function clearProgress() {
    return update(() => emptyProgress);
  }

  async function exportProgress() {
    const storage = await openProgressStorage();
    return storage.read();
  }

  function changeTheme(value: Theme) {
    setTheme(value);
    document.documentElement.dataset.theme = value;
    try {
      localStorage.setItem("sadsol.ml.theme", value);
    } catch {}
  }

  return {
    progress: saved ?? emptyProgress,
    ready: saved !== null,
    storageMode,
    storageError,
    theme,
    toggleLesson,
    visitLesson,
    passQuiz,
    addNote,
    changeNote,
    removeNote,
    importProgress,
    clearProgress,
    exportProgress,
    changeTheme,
  };
}

export type LearningState = ReturnType<typeof useLearningState>;
