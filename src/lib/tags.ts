import { colors } from '../theme';
import { valueLabel } from './i18n';

/**
 * What kind of work a task or deadline is. Stored as the label itself, the way
 * event kinds already are — one less mapping to keep in step, and the value
 * reads plainly in the database.
 */
export const TAGS = ['Учебный', 'Коммерческий', 'Личный'] as const;
export type WorkTag = (typeof TAGS)[number];

/** Shown first in the picker: a tag you cannot take off is a tag you regret. */
export const NO_TAG = 'Без тега';

export const TAG_OPTIONS = [NO_TAG, ...TAGS];

/** Distinct enough to tell apart at a glance in a list, all from the palette. */
const TAG_COLORS: Record<string, string> = {
  Учебный: '#4C6FFF',
  Коммерческий: '#12B76A',
  Личный: '#9E77ED',
};

export const tagColor = (tag?: string) => (tag && TAG_COLORS[tag]) || colors.textDim;

/** What the picker and the lists show — the stored value stays Russian. */
export const tagLabel = (tag: string) => valueLabel(tag);
