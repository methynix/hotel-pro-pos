import mongoose from 'mongoose';

/** Reads a query value that must be a single string. */
export const str = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/** A valid ObjectId from the query, or undefined. */
export const objectId = (value: unknown): mongoose.Types.ObjectId | undefined => {
  const v = str(value);
  return mongoose.isValidObjectId(v) && /^[a-f\d]{24}$/i.test(v) ? new mongoose.Types.ObjectId(v) : undefined;
};

/** Escapes user text so it can be used inside a case-insensitive RegExp safely. */
export const searchRegex = (term: string): RegExp => new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

/** A positive finite number from the query, or undefined. */
export const num = (value: unknown): number | undefined => {
  const v = str(value);
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

/** A valid date from a YYYY-MM-DD (or ISO) query value, or undefined. */
export const dateParam = (value: unknown, endOfDay = false): Date | undefined => {
  const v = str(value);
  if (!v) return undefined;
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z` : v);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

/** Page and limit from the query, clamped. */
export const pageParams = (query: Record<string, unknown>, defaultLimit = 20, maxLimit = 500) => {
  const page = Math.max(parseInt(str(query.page)) || 1, 1);
  const limit = Math.min(Math.max(parseInt(str(query.limit)) || defaultLimit, 1), maxLimit);
  return { page, limit, skip: (page - 1) * limit };
};
