import type { Interpretation } from './interpretation';

export type CaptureOverrides = {
  category?: string; dueOn?: string | null; plannedOn?: string | null;
  priority?: 'LOW' | 'NORMAL' | 'HIGH';
};

export function capturePayload(title: string, interpretation: Interpretation, overrides: CaptureOverrides) {
  // Once the user chooses/removes a date, text changes cannot add another date.
  const hasManualDate = Object.hasOwn(overrides, 'dueOn') || Object.hasOwn(overrides, 'plannedOn');
  return {
    title, category: overrides.category ?? interpretation.category,
    dueOn: hasManualDate ? overrides.dueOn ?? null : interpretation.date?.field === 'dueOn' ? interpretation.date.value : null,
    plannedOn: hasManualDate ? overrides.plannedOn ?? null : interpretation.date?.field === 'plannedOn' ? interpretation.date.value : null,
    priority: overrides.priority ?? interpretation.priority ?? 'NORMAL',
  };
}
