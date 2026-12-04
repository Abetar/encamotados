import { taskInput } from './tasks';
import { interpretTask } from './interpretation';
import { inferredTiming } from './timing';

// Explicit keys (including null dates and NORMAL priority) always override inference.
// No inference runs on PATCH or on historical records.
export function resolveTaskCreation(raw: unknown, timezone: string, now = new Date()) {
  const data = taskInput.parse(raw);
  const interpretation = interpretTask(data.title, timezone, now);
  if (interpretation.date) {
    const field = interpretation.date.field;
    if (!Object.hasOwn(raw as object, field)) data[field] = interpretation.date.value;
  }
  if (!Object.hasOwn(raw as object, 'priority') && interpretation.priority) data.priority = interpretation.priority;
  if (!Object.hasOwn(raw as object, 'timing')) data.timing = inferredTiming(data.title, timezone, interpretation, data);
  return data;
}
