const { Events } = require('discord.js');
const VerificationSetup = require('../models/VerificationSetup');
const VerificationEmbeds = require('../utils/embedBuilder');
const imageAnalyzer = require('../utils/imageAnalyzer');
const { VERIFICATION_COOLDOWN, AUTO_DELETE } = require('../utils/constants');

// Cooldown map: guildId-userId => timestamp
const cooldowns = new Map();
// Active processing map: guildId-userId => boolean
const processing = new Map();

module.exports = {
  name: Events.MessageCreate,
  async execute(message) {
    // Ignore bots
    if (message.author.bot) return;
    
    // Check if this is a verification channel
    const setup = await VerificationSetup.findOne({
      guildId: message.guild?.id,
      channelId: message.channel.id
    });

    if (!setup) return;

    // Channel protection: only images allowed
    if (!message.attachments.size || !message.attachments.first()?.contentType?.startsWith('image/')) {
      // Delete non-image message
      await message.delete().catch(() => {});

      // Send warning
      const warningEmbed = VerificationEmbeds.warningImageRequired();
      const warning = await message.channel.send({
        embeds: [warningEmbed]
      }).catch(() => null);

      // Auto-delete warning
      if (warning) {
        setTimeout(() => warning.delete().catch(() => {}), AUTO_DELETE.WARNING);
      }
      return;
    }

    const userId = message.author.id;
    const guildId = message.guild.id;
    const key = `${guildId}-${userId}`;

    // Prevent multiple simultaneous requests
    if (processing.get(key)) {
      await message.delete().catch(() => {});
      return;
    }

    // Check cooldown
    const lastAttempt = cooldowns.get(key);
    if (lastAttempt) {
      const elapsed = Date.now() - lastAttempt;
      if (elapsed < VERIFICATION_COOLDOWN) {
        const remaining = Math.ceil((VERIFICATION_COOLDOWN - elapsed) / 1000);
        const cooldownEmbed = VerificationEmbeds.cooldown(remaining);
        const cooldownMsg = await message.channel.send({ embeds: [cooldownEmbed] }).catch(() => null);
        await message.delete().catch(() => {});
        if (cooldownMsg) {
          setTimeout(() => cooldownMsg.delete().catch(() => {}), AUTO_DELETE.WARNING);
        }
        return;
      }
    }

    // Check if user already has the role
    const member = message.member;
    if (member.roles.cache.has(setup.roleId)) {
      await message.delete().catch(() => {});
      const alreadyVerified = await message.channel.send({
        embeds: [{
          title: '✅ Already Verified',
          description: 'You already have the verified role!',
          color: 0x43b581
        }]
      }).catch(() => null);
      if (alreadyVerified) {
        setTimeout(() => alreadyVerified.delete().catch(() => {}), AUTO_DELETE.WARNING);
      }
      return;
    }

    // Set processing state
    processing.set(key, true);
    cooldowns.set(key, Date.now());

    // Send analyzing message
    const analyzingEmbed = VerificationEmbeds.analyzing();
    const analyzingMsg = await message.channel.send({ embeds: [analyzingEmbed] }).catch(() => null);

    try {
      const attachment = message.attachments.first();
      const screenshotUrl = attachment.url;

      // Analyze the screenshot
      const result = await imageAnalyzer.analyzeScreenshot(screenshotUrl, setup.channelKeywords);

      // Delete analyzing message
      if (analyzingMsg) await analyzingMsg.delete().catch(() => {});

      // Get logs channel
      const logsChannel = await message.guild.channels.fetch(setup.logsChannelId).catch(() => null);

      if (result.isValid) {
        // SUCCESS - Give role
        try {
          await member.roles.add(setup.roleId);
        } catch (roleErr) {
          console.error('[Role Error]', roleErr.message);
        }

        // Send success message in verification channel
        const successEmbed = VerificationEmbeds.verificationSuccess(setup.roleId, screenshotUrl);
        const successMsg = await message.channel.send({ embeds: [successEmbed] }).catch(() => null);

        // Log success
        if (logsChannel) {
          const logEmbed = VerificationEmbeds.logSuccess(message.author, result, screenshotUrl);
          await logsChannel.send({ embeds: [logEmbed] }).catch(() => {});
        }

        // Delete original screenshot after a moment
        setTimeout(() => message.delete().catch(() => {}), 3000);

      } else {
        // FAILURE
        const failEmbed = VerificationEmbeds.verificationFailed(screenshotUrl);
        const failMsg = await message.channel.send({ embeds: [failEmbed] }).catch(() => null);

        // Log failure
        if (logsChannel) {
          const logEmbed = VerificationEmbeds.logFailure(message.author, result, screenshotUrl);
          await logsChannel.send({ embeds: [logEmbed] }).catch(() => {});
        }

        // Auto-delete failure message and original
        setTimeout(() => {
          if (failMsg) failMsg.delete().catch(() => {});
          message.delete().catch(() => {});
        }, AUTO_DELETE.FAILURE);
      }

    } catch (error) {
      console.error('[Verification Error]', error);
      if (analyzingMsg) await analyzingMsg.delete().catch(() => {});
      
      const errorMsg = await message.channel.send({
        embeds: [{
          title: '❌ Processing Error',
          description: 'An error occurred while processing your screenshot. Please try again.',
          color: 0xf04747
        }]
      }).catch(() => null);

      setTimeout(() => {
        if (errorMsg) errorMsg.delete().catch(() => {});
        message.delete().catch(() => {});
      }, AUTO_DELETE.WARNING);

    } finally {
      processing.delete(key);
    }
  }
};
