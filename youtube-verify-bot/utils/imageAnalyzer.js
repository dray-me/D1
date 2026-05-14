const Tesseract = require('tesseract.js');
const sharp = require('sharp');
const fetch = require('node-fetch');
const {
  YOUTUBE_KEYWORDS,
  SUBSCRIPTION_INDICATORS,
  DESKTOP_INDICATORS,
  MOBILE_INDICATORS,
  THRESHOLDS
} = require('./constants');

class ImageAnalyzer {
  constructor() {
    this.worker = null;
  }

  /**
   * Download image from URL and return buffer
   */
  async downloadImage(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to download image');
    return await response.buffer();
  }

  /**
   * Preprocess image for better OCR results
   */
  async preprocessImage(buffer) {
    try {
      const processed = await sharp(buffer)
        .grayscale()
        .normalize()
        .sharpen()
        .resize({ width: 1800, withoutEnlargement: true })
        .png()
        .toBuffer();
      return processed;
    } catch (error) {
      // If processing fails, return original buffer
      return buffer;
    }
  }

  /**
   * Extract text from image using OCR
   */
  async extractText(imageBuffer) {
    try {
      const processed = await this.preprocessImage(imageBuffer);
      const { data: { text, confidence } } = await Tesseract.recognize(processed, 'eng', {
        logger: () => {}
      });
      return { text: text.toLowerCase(), confidence };
    } catch (error) {
      console.error('[OCR Error]', error.message);
      return { text: '', confidence: 0 };
    }
  }

  /**
   * Calculate similarity between two strings
   */
  calculateSimilarity(str1, str2) {
    const s1 = str1.toLowerCase().replace(/[^a-z0-9]/g, '');
    const s2 = str2.toLowerCase().replace(/[^a-z0-9]/g, '');

    if (s1 === s2) return 100;
    if (s1.length === 0 || s2.length === 0) return 0;

    // Check if one contains the other
    if (s1.includes(s2) || s2.includes(s1)) return 85;

    // Levenshtein-based similarity
    const matrix = Array(s2.length + 1).fill(null).map(() => Array(s1.length + 1).fill(null));
    for (let i = 0; i <= s1.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= s2.length; j++) matrix[j][0] = j;

    for (let j = 1; j <= s2.length; j++) {
      for (let i = 1; i <= s1.length; i++) {
        const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1,
          matrix[j - 1][i] + 1,
          matrix[j - 1][i - 1] + cost
        );
      }
    }

    const maxLen = Math.max(s1.length, s2.length);
    return Math.round((1 - matrix[s2.length][s1.length] / maxLen) * 100);
  }

  /**
   * Detect if text contains YouTube UI elements
   */
  detectYouTubeUI(text) {
    let desktopScore = 0;
    let mobileScore = 0;

    for (const indicator of DESKTOP_INDICATORS) {
      if (text.includes(indicator)) desktopScore++;
    }

    for (const indicator of MOBILE_INDICATORS) {
      if (text.includes(indicator)) mobileScore++;
    }

    return {
      isYouTube: desktopScore >= 2 || mobileScore >= 2,
      platform: desktopScore > mobileScore ? 'Desktop' : 'Mobile',
      uiScore: Math.max(desktopScore, mobileScore)
    };
  }

  /**
   * Check if user is subscribed based on text
   */
  detectSubscription(text) {
    let found = [];
    for (const indicator of SUBSCRIPTION_INDICATORS) {
      if (text.includes(indicator)) {
        found.push(indicator);
      }
    }

    // "subscribed" is the strongest indicator
    const isSubscribed = text.includes('subscribed') || 
                         text.includes('unsubscribe') ||
                         (found.length >= 2);

    return { isSubscribed, indicators: found };
  }

  /**
   * Check if channel keywords are present in text
   */
  detectChannelKeywords(text, keywords) {
    let matchedKeywords = [];
    let bestSimilarity = 0;

    for (const keyword of keywords) {
      const kw = keyword.toLowerCase();
      
      // Direct match
      if (text.includes(kw)) {
        matchedKeywords.push(keyword);
        bestSimilarity = Math.max(bestSimilarity, 100);
        continue;
      }

      // Fuzzy match - check words in text
      const words = text.split(/\s+/);
      for (const word of words) {
        const sim = this.calculateSimilarity(word, kw);
        if (sim >= 70) {
          matchedKeywords.push(keyword);
          bestSimilarity = Math.max(bestSimilarity, sim);
          break;
        }
      }

      // Check multi-word sequences
      if (kw.includes(' ')) {
        const sim = this.calculateSimilarity(text, kw);
        if (sim >= 50 || text.includes(kw.replace(/\s+/g, ''))) {
          matchedKeywords.push(keyword);
          bestSimilarity = Math.max(bestSimilarity, 75);
        }
      }
    }

    return { matchedKeywords, bestSimilarity };
  }

  /**
   * Main verification analysis
   */
  async analyzeScreenshot(imageUrl, channelKeywords) {
    const result = {
      isValid: false,
      accuracy: 0,
      channelFound: false,
      isSubscribed: false,
      isYouTube: false,
      platform: 'Unknown',
      matchedKeywords: [],
      reason: ''
    };

    try {
      // Download and extract text
      const imageBuffer = await this.downloadImage(imageUrl);
      const { text, confidence } = await this.extractText(imageBuffer);

      if (!text || text.trim().length < 10) {
        result.reason = 'Could not extract text from image';
        return result;
      }

      // Detect YouTube UI
      const youtubeUI = this.detectYouTubeUI(text);
      result.isYouTube = youtubeUI.isYouTube;
      result.platform = youtubeUI.platform;

      if (!youtubeUI.isYouTube) {
        result.reason = 'Image does not appear to be a YouTube screenshot';
        result.accuracy = Math.min(20, youtubeUI.uiScore * 5);
        return result;
      }

      // Detect subscription status
      const subscription = this.detectSubscription(text);
      result.isSubscribed = subscription.isSubscribed;

      // Detect channel keywords
      const channelDetection = this.detectChannelKeywords(text, channelKeywords);
      result.channelFound = channelDetection.matchedKeywords.length > 0;
      result.matchedKeywords = channelDetection.matchedKeywords;

      // Calculate accuracy score
      let accuracy = 0;

      // YouTube UI detected
      if (youtubeUI.isYouTube) {
        accuracy += THRESHOLDS.YOUTUBE_UI_BONUS;
        accuracy += Math.min(15, youtubeUI.uiScore * 3);
      }

      // Subscription detected
      if (subscription.isSubscribed) {
        accuracy += THRESHOLDS.SUBSCRIPTION_BONUS;
      }

      // Channel keywords found
      if (result.channelFound) {
        accuracy += THRESHOLDS.CHANNEL_NAME_BONUS;
        accuracy += Math.min(15, channelDetection.bestSimilarity / 10);
      }

      // OCR confidence bonus
      if (confidence > 60) {
        accuracy += Math.min(10, (confidence - 60) / 4);
      }

      result.accuracy = Math.min(100, Math.round(accuracy));

      // Determine if valid
      if (result.accuracy >= THRESHOLDS.MIN_ACCURACY && result.isSubscribed && result.isYouTube) {
        result.isValid = true;
      } else {
        if (!result.isSubscribed) {
          result.reason = 'Subscription status could not be confirmed';
        } else if (!result.channelFound) {
          result.reason = 'Channel name could not be detected';
        } else {
          result.reason = 'Screenshot verification score too low';
        }
      }

      return result;

    } catch (error) {
      console.error('[Analysis Error]', error.message);
      result.reason = 'Failed to process image';
      return result;
    }
  }
}

module.exports = new ImageAnalyzer();
