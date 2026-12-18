import mongoose from 'mongoose';

// Caches machine-translated strings so the same source text + target language is
// never sent to the translation API twice.
const translationCacheSchema = new mongoose.Schema(
  {
    sourceHash: { type: String, required: true, index: true },
    targetLang: { type: String, required: true },
    sourceText: { type: String, required: true },
    translatedText: { type: String, required: true },
  },
  { timestamps: true }
);

translationCacheSchema.index({ sourceHash: 1, targetLang: 1 }, { unique: true });

const TranslationCache = mongoose.model('TranslationCache', translationCacheSchema);
export default TranslationCache;
