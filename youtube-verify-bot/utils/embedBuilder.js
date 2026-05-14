const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { COLORS } = require('./constants');

class VerificationEmbeds {
  /**
   * Setup success embed (ephemeral)
   */
  static setupSuccess(channel, role, logsChannel, referenceImageUrl) {
    const embed = new EmbedBuilder()
      .setTitle('✅ YouTube Verification Setup Complete')
      .setDescription('Your YouTube verification system has been successfully configured.')
      .addFields(
        { name: '📺 Channel', value: `<#${channel.id}>`, inline: true },
        { name: '🎭 Role', value: `<@&${role.id}>`, inline: true },
        { name: '📋 Logs', value: `<#${logsChannel.id}>`, inline: true }
      )
      .setColor(COLORS.SUCCESS)
      .setFooter({ text: 'Users can now verify by sending their YouTube subscription screenshot in the specified channel.' })
      .setTimestamp();

    if (referenceImageUrl) {
      embed.setImage(referenceImageUrl);
    }

    return embed;
  }

  /**
   * Welcome verification panel embed
   */
  static welcomePanel() {
    const embed = new EmbedBuilder()
      .setTitle('🎉 Welcome to the YouTube Verification Channel!')
      .setDescription(
        'Want to unlock awesome perks? Follow these quick steps to get verified 👇'
      )
      .addFields(
        {
          name: '📋 How to Get Verified',
          value: [
            '1️⃣ Subscribe to our official YouTube channel',
            '2️⃣ Take a clear screenshot showing that you\'re subscribed',
            '3️⃣ Send your screenshot right here in this channel',
            '4️⃣ Once verified, you\'ll automatically receive the verified role and unlock rewards'
          ].join('\n')
        },
        {
          name: '✨ Benefits of Being Verified',
          value: [
            '✨ Permission to share links and images',
            '🎁 Access to exclusive giveaways',
            '📢 Ability to promote projects',
            '🛠 A special community badge'
          ].join('\n')
        }
      )
      .setColor(COLORS.PREMIUM)
      .setFooter({ text: 'Upload your screenshot below to get verified!' })
      .setTimestamp();

    return embed;
  }

  /**
   * Warning embed - text sent in verification channel
   */
  static warningImageRequired() {
    const embed = new EmbedBuilder()
      .setTitle('⚠️ Image Required')
      .setDescription('Please send a screenshot image only for verification.')
      .setColor(COLORS.WARNING);

    return embed;
  }

  /**
   * Analyzing embed - temporary while processing
   */
  static analyzing() {
    const embed = new EmbedBuilder()
      .setTitle('🔍 Analyzing Screenshot')
      .setDescription('Please wait while your screenshot is being verified...')
      .setColor(COLORS.INFO);

    return embed;
  }

  /**
   * Verification failed embed
   */
  static verificationFailed(screenshotUrl) {
    const embed = new EmbedBuilder()
      .setTitle('❌ Verification Failed')
      .setDescription('Your screenshot could not be verified.')
      .addFields(
        {
          name: '\u200b',
          value: [
            'Make sure it clearly shows that you are subscribed to the correct YouTube channel.',
            '',
            'You may try again with a clearer screenshot.'
          ].join('\n')
        }
      )
      .setColor(COLORS.FAILURE)
      .setTimestamp();

    if (screenshotUrl) {
      embed.setThumbnail(screenshotUrl);
    }

    return embed;
  }

  /**
   * Verification success embed
   */
  static verificationSuccess(roleId, screenshotUrl) {
    const embed = new EmbedBuilder()
      .setTitle('✅ Verification Successful')
      .setDescription('Your YouTube subscription screenshot has been successfully verified.')
      .addFields(
        { name: 'Platform', value: '`YouTube`', inline: true },
        { name: 'Granted Role', value: `<@&${roleId}>`, inline: true }
      )
      .setColor(COLORS.SUCCESS)
      .setFooter({ text: 'You are now verified.' })
      .setTimestamp();

    if (screenshotUrl) {
      embed.setThumbnail(screenshotUrl);
    }

    return embed;
  }

  /**
   * Log embed - verification failed
   */
  static logFailure(user, result, screenshotUrl) {
    const embed = new EmbedBuilder()
      .setTitle('❌ Verification Failed')
      .addFields(
        { name: 'User', value: `<@${user.id}>`, inline: true },
        { name: 'User ID', value: `\`${user.id}\``, inline: true },
        { name: 'Platform', value: '`YouTube`', inline: true },
        { name: 'Match Accuracy', value: `\`${result.accuracy}%\``, inline: true },
        { name: 'Channel Keyword Found', value: result.channelFound ? '`Yes`' : '`No`', inline: true },
        { name: 'Reason', value: `\`${result.reason || 'Unknown'}\``, inline: false }
      )
      .setColor(COLORS.FAILURE)
      .setTimestamp();

    if (screenshotUrl) {
      embed.setImage(screenshotUrl);
    }

    return embed;
  }

  /**
   * Log embed - verification success
   */
  static logSuccess(user, result, screenshotUrl) {
    const embed = new EmbedBuilder()
      .setTitle('✅ User Verified')
      .addFields(
        { name: 'User', value: `<@${user.id}>`, inline: true },
        { name: 'User ID', value: `\`${user.id}\``, inline: true },
        { name: 'Platform', value: '`YouTube`', inline: true },
        { name: 'Match Accuracy', value: `\`${result.accuracy}%\``, inline: true },
        { name: 'Channel Keyword Found', value: result.channelFound ? '`Yes`' : '`No`', inline: true }
      )
      .setColor(COLORS.SUCCESS)
      .setTimestamp();

    if (screenshotUrl) {
      embed.setImage(screenshotUrl);
    }

    return embed;
  }

  /**
   * Disable success embed
   */
  static disableSuccess() {
    const embed = new EmbedBuilder()
      .setTitle('✅ Verification Disabled')
      .setDescription('Your YouTube verification system has been disabled successfully.')
      .setColor(COLORS.SUCCESS)
      .setTimestamp();

    return embed;
  }

  /**
   * Cooldown embed
   */
  static cooldown(remainingSeconds) {
    const embed = new EmbedBuilder()
      .setTitle('⏳ Please Wait')
      .setDescription(`You can submit another screenshot in **${remainingSeconds} seconds**.`)
      .setColor(COLORS.WARNING);

    return embed;
  }
}

module.exports = VerificationEmbeds;
