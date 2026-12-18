import { translateBatch } from '../services/translate.js';

/**
 * @desc    Translate a batch of dynamic (DB-sourced) strings to a target language.
 *          Never touches the stored English data - this only returns display copies.
 * @route   POST /api/translate
 * @access  Public
 */
export const translateTexts = async (req, res, next) => {
  try {
    const { texts, target } = req.body;

    if (!Array.isArray(texts) || !texts.length) {
      return res.status(400).json({ success: false, message: 'Please provide a non-empty "texts" array' });
    }
    if (!['en', 'hi'].includes(target)) {
      return res.status(400).json({ success: false, message: 'Unsupported target language' });
    }

    const translations = await translateBatch(texts, target);
    res.json({ success: true, data: translations });
  } catch (error) {
    next(error);
  }
};
