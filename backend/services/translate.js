import crypto from 'crypto';
import { batchTranslate } from 'google-translate-api-x';
import TranslationCache from '../models/TranslationCache.js';

const hashText = (text) => crypto.createHash('sha1').update(text).digest('hex');

/**
 * Translates a batch of strings to targetLang, serving from the Mongo-backed cache
 * wherever possible and only calling the translation API for cache misses. Any
 * failure (API down, network error, unsupported text) falls back to the original
 * text for that entry rather than throwing, so dynamic content never disappears.
 */
export const translateBatch = async (texts, targetLang) => {
  const uniqueTexts = [...new Set((texts || []).filter((t) => typeof t === 'string' && t.trim()))];
  const result = {};
  if (!uniqueTexts.length || targetLang === 'en') {
    uniqueTexts.forEach((t) => { result[t] = t; });
    return result;
  }

  const hashes = uniqueTexts.map(hashText);
  let cached = [];
  try {
    cached = await TranslationCache.find({ sourceHash: { $in: hashes }, targetLang }).lean();
  } catch (dbError) {
    // Cache unreachable - treat everything as a miss below, still fall back gracefully.
  }
  const cacheByHash = new Map(cached.map((row) => [row.sourceHash, row.translatedText]));

  const misses = [];
  uniqueTexts.forEach((text, i) => {
    const hit = cacheByHash.get(hashes[i]);
    if (hit !== undefined) {
      result[text] = hit;
    } else {
      misses.push({ text, hash: hashes[i] });
    }
  });

  if (misses.length) {
    try {
      // from: 'en' is required, not just a hint - without it, Google's auto-detect
      // occasionally misreads short brand/abbreviation-heavy strings (e.g. "Ashirvad
      // CPVC Brass MTA") as already being in the target language and echoes them back
      // untranslated. All source content here is always English, so this is safe to force.
      const translated = await batchTranslate(misses.map((m) => m.text), { to: targetLang, from: 'en' });
      const newRows = [];
      misses.forEach((m, i) => {
        const translatedText = translated?.[i]?.text || m.text;
        result[m.text] = translatedText;
        newRows.push({
          updateOne: {
            filter: { sourceHash: m.hash, targetLang },
            update: { $setOnInsert: { sourceHash: m.hash, targetLang, sourceText: m.text, translatedText } },
            upsert: true,
          },
        });
      });
      TranslationCache.bulkWrite(newRows).catch((err) => console.warn('TranslationCache write failed:', err.message));
    } catch (apiError) {
      // Translation API failed - fall back to the original English text for all misses.
      misses.forEach((m) => { result[m.text] = m.text; });
    }
  }

  return result;
};
