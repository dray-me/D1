module.exports = {
  // Colors (dark premium theme)
  COLORS: {
    SUCCESS: 0x43b581,
    FAILURE: 0xf04747,
    WARNING: 0xfaa61a,
    INFO: 0x5865f2,
    DARK: 0x2b2d31,
    PREMIUM: 0x5865f2
  },

  // YouTube keywords for detection
  YOUTUBE_KEYWORDS: [
    'subscribe', 'subscribed', 'subscribers',
    'unsubscribe', 'bell', 'notification',
    'youtube', 'you tube',
    'videos', 'shorts', 'community', 'channels',
    'home', 'playlists', 'about',
    'join', 'joined'
  ],

  // Subscription indicators
  SUBSCRIPTION_INDICATORS: [
    'subscribed', 'unsubscribe', 'joined',
    'all', 'notifications', 'bell'
  ],

  // UI text for desktop detection
  DESKTOP_INDICATORS: [
    'subscribe', 'subscribed', 'home', 'videos',
    'shorts', 'live', 'community', 'playlists',
    'channels', 'about'
  ],

  // UI text for mobile detection
  MOBILE_INDICATORS: [
    'subscribe', 'subscribed', 'videos',
    'shorts', 'community', 'playlists',
    'home', 'explore', 'subscriptions', 'library'
  ],

  // Minimum thresholds
  THRESHOLDS: {
    MIN_ACCURACY: 45,
    MIN_KEYWORDS: 2,
    SUBSCRIPTION_BONUS: 25,
    CHANNEL_NAME_BONUS: 20,
    YOUTUBE_UI_BONUS: 15
  },

  // Cooldown in milliseconds (30 seconds)
  VERIFICATION_COOLDOWN: 30000,

  // Auto-delete timers
  AUTO_DELETE: {
    WARNING: 5000,
    FAILURE: 15000,
    ANALYZING: 60000
  }
};
