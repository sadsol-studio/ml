import { z } from "zod";

export const maxNotes = 100;
export const maxNoteLength = 4000;
export const maxBackupBytes = 4 * 1024 * 1024;

const lessonId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,127}$/);
const note = z.strictObject({
  id: z.uuid(),
  importedFrom: z.uuid().optional(),
  lessonId,
  text: z.string().trim().min(1).max(maxNoteLength),
});

export const progressSchema = z.strictObject({
  completed: z.array(lessonId).max(2000),
  passed: z.array(lessonId).max(2000),
  lastLesson: lessonId.nullable(),
  notes: z.array(note).max(maxNotes).refine(
    (notes) => new Set(notes.map(({ id }) => id)).size === notes.length,
  ),
});

export const backupSchema = z.strictObject({
  formatVersion: z.literal(1),
  exportedAt: z.iso.datetime(),
  progress: progressSchema,
});

export type Progress = z.infer<typeof progressSchema>;
export type LessonNote = z.infer<typeof note>;
export type ProgressBackup = z.infer<typeof backupSchema>;

export const emptyProgress: Progress = { completed: [], passed: [], lastLesson: null, notes: [] };

function legacyIds(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => lessonId.safeParse(id).success))].slice(0, 2000);
}

export function readLegacyProgress(raw: string | null): Progress {
  try {
    const record = JSON.parse(raw ?? "null");
    if (!record || !Array.isArray(record.completed) || !Array.isArray(record.passed)) return emptyProgress;
    const lastLesson = lessonId.safeParse(record.lastLesson);
    return {
      completed: legacyIds(record.completed),
      passed: legacyIds(record.passed),
      lastLesson: lastLesson.success ? lastLesson.data : null,
      notes: [],
    };
  } catch {
    return emptyProgress;
  }
}

export function mergeProgress(current: Progress, incoming: Progress): Progress {
  const notes = [...current.notes];
  const ids = new Set(notes.map(({ id }) => id));
  for (const incomingNote of incoming.notes) {
    const origin = incomingNote.importedFrom ?? incomingNote.id;
    const existing = notes.some((note) => (
      (note.importedFrom ?? note.id) === origin && note.lessonId === incomingNote.lessonId && note.text === incomingNote.text
    ));
    if (existing) continue;
    const note = ids.has(incomingNote.id)
      ? { ...incomingNote, id: crypto.randomUUID(), importedFrom: origin }
      : incomingNote;
    ids.add(note.id);
    notes.push(note);
  }
  return progressSchema.parse({
    completed: [...new Set([...current.completed, ...incoming.completed])],
    passed: [...new Set([...current.passed, ...incoming.passed])],
    lastLesson: current.lastLesson ?? incoming.lastLesson,
    notes,
  });
}

export function createBackup(progress: Progress): ProgressBackup {
  return { formatVersion: 1, exportedAt: new Date().toISOString(), progress };
}

export async function readBackup(file: File): Promise<ProgressBackup> {
  if (file.size > maxBackupBytes) throw new Error("Backup exceeds size limit");
  return backupSchema.parse(JSON.parse(await file.text()));
}
