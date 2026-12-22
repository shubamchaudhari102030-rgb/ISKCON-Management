import crypto from 'node:crypto';
import { Report } from '../models/Report.js';
import { Suggestion } from '../models/Suggestion.js';

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function randomSuffix() {
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return suffix;
}

export async function generateUniqueReportId() {
  const yearSuffix = String(new Date().getUTCFullYear()).slice(-2);

  for (let attempt = 0; attempt < 25; attempt++) {
    const candidate = `IV-${yearSuffix}-${randomSuffix()}`;
    const existing = await Report.exists({ reportId: candidate });
    if (!existing) {
      return candidate;
    }
  }

  throw new Error('Failed to generate unique Report ID after multiple attempts.');
}

export async function generateUniqueSuggestionId() {
  const yearSuffix = String(new Date().getUTCFullYear()).slice(-2);

  for (let attempt = 0; attempt < 25; attempt++) {
    const candidate = `IV-SUG-${yearSuffix}-${randomSuffix()}`;
    const existing = await Suggestion.exists({ suggestionId: candidate });
    if (!existing) {
      return candidate;
    }
  }

  throw new Error('Failed to generate unique Suggestion ID after multiple attempts.');
}
