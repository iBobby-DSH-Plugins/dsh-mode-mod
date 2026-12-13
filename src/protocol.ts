/* ------------------------------------------------------------------
 * Project language requirements.
 *
 * The entry document is the global checklist vocabulary (no built-ins); the
 * project document holds one multi-selection per resolved project root. The
 * Host keeps inbox deduplication metadata private.
 * ------------------------------------------------------------------ */

/** One user-authored requirement entry. */
export interface LanguageEntry {
  id: string
  title: string
  prompt: string
  createdAt?: number
  updatedAt?: number
}

/** The global entry document. */
export interface LanguageDocument { version: number; entries: StoredLanguageEntry[] }
export type StoredLanguageEntry = LanguageEntry & { deliveryId: string }

/** Per-project multi-selection keyed by resolved project root. */
export interface LanguageProjectStore { version: number; projects: Record<string, string[]> }

/** Values shared by the language API and its browser consumers. */
export interface LanguageState {
  sessionId: string
  projectRoot: string | null
  selected: string[]
  entries: LanguageEntry[]
}
