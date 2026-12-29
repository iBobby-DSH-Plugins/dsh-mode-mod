import type * as React from 'react'
import type { LanguageState } from './protocol.js'
import type { GoalState } from './preset-protocol.js'
interface GoalRef { id: string; revision: number }
interface GoalActivation extends GoalRef { activation: 'armed' | 'disarmed' }
export interface PickerProps {
 useProjection?(key: 'goal'): { goal: GoalRef & { phase: string } } | null | undefined
 watchActivation?(id: string, revision: number, publish: (active: boolean) => void): () => void
 sessionId: string
 seat: string
 developmentGoals: {
  load(sessionId: string): Promise<GoalState>
  goal(sessionId: string, value: string | null): Promise<GoalState>
  project(sessionId: string, value: string | null): Promise<GoalState>
 }
}
/** One manager write: create, partial update, or delete. */
export interface LanguageEntryRequest {
 action: 'create' | 'update' | 'delete'
 id?: string
 entry?: { title?: string; prompt?: string }
 session?: string
}
export interface LanguageFace {
 load(sessionId: string): Promise<LanguageState>
 selection(sessionId: string, ids: string[]): Promise<LanguageState>
 entry(body: LanguageEntryRequest): Promise<LanguageState>
}
export interface LanguagePickerProps { sessionId: string; language: LanguageFace; seat: string }
declare const require: (id: '@deepseek-ai/dsh-client-ui-primitives') => {
 Menu: React.ComponentType<{ items: { id: string; label: React.ReactNode; disabled?: boolean }[]; open: boolean; onClose(): void; selectedId?: string; selectedIds?: readonly string[]; anchor: React.ReactNode; align: string; portal: boolean; onSelect(id: string): void; selection?: 'check' | 'fill' }>
 IconGoalOutlineRegular: React.ComponentType<{ size?: number }>
 IconChevronDownOutlineRegular: React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>
}
export const primitives = require('@deepseek-ai/dsh-client-ui-primitives')
export interface ClientContext {
 on(event: 'connection/reset', notify: () => void): () => void
 remote: {
  goals: { get(sessionId: string): Promise<{ ok: boolean; value?: GoalActivation }> }
  $on(event: 'goal/activation-changed', notify: (event: { sessionId: string; goal?: GoalActivation }) => void): () => void
 }
 slots: {
 inject(name: string, fn: () => (() => void)): () => void
 register(options: { name: 'plugins.bundle.config'; key: '@local/dsh-mode-mod' }, component: React.ComponentType): () => void
 register<P>(options: { name: string; id: string; order: number; inject?(sessionId: string): Partial<P> }, component: React.ComponentType<P>): () => void
} }
