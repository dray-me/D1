const { Schema, model } = require('mongoose');

const verificationSetupSchema = new Schema({
  guildId: { type: String, required: true, unique: true },
  channelId: { type: String, required: true },
  logsChannelId: { type: String, required: true },
  roleId: { type: String, required: true },
  referenceImageUrl: { type: String, required: true },
  channelKeywords: { type: [String], default: [] },
  welcomeMessageId: { type: String, default: null },
  setupTimestamp: { type: Date, default: Date.now }
});

module.exports = model('VerificationSetup', verificationSetupSchema);
