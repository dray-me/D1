const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const VerificationSetup = require('../models/VerificationSetup');
const VerificationEmbeds = require('../utils/embedBuilder');
const imageAnalyzer = require('../utils/imageAnalyzer');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('verification')
    .setDescription('YouTube verification system management')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(sub =>
      sub.setName('setup')
        .setDescription('Set up YouTube verification system')
        .addAttachmentOption(opt =>
          opt.setName('image')
            .setDescription('Reference screenshot of the YouTube channel')
            .setRequired(true))
        .addChannelOption(opt =>
          opt.setName('channel')
            .setDescription('Channel where users will send verification screenshots')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true))
        .addRoleOption(opt =>
          opt.setName('role')
            .setDescription('Role to grant upon successful verification')
            .setRequired(true))
        .addChannelOption(opt =>
          opt.setName('logs')
            .setDescription('Channel for verification logs')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true))
    )
    .addSubcommand(sub =>
      sub.setName('disable')
        .setDescription('Disable the YouTube verification system')
    ),

  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'setup') {
      await this.handleSetup(interaction);
    } else if (subcommand === 'disable') {
      await this.handleDisable(interaction);
    }
  },

  async handleSetup(interaction) {
    await interaction.deferReply({ ephemeral: true });

    try {
      const image = interaction.options.getAttachment('image');
      const channel = interaction.options.getChannel('channel');
      const role = interaction.options.getRole('role');
      const logsChannel = interaction.options.getChannel('logs');

      // Validate image
      const allowedExtensions = ['jpeg', 'jpg', 'png', 'webp', 'gif'];
      const url = new URL(image.url);
      const fileExtension = url.pathname.split('.').pop().toLowerCase();

      if (!allowedExtensions.includes(fileExtension)) {
        return interaction.editReply({
          embeds: [VerificationEmbeds.verificationFailed(null)
            .setTitle('❌ Invalid Image Format')
            .setDescription('Please upload a JPEG, PNG, WEBP, or GIF image.')]
        });
      }

      // Extract keywords from reference image
      const imageBuffer = await imageAnalyzer.downloadImage(image.url);
      const { text } = await imageAnalyzer.extractText(imageBuffer);

      // Extract channel keywords from reference
      const keywords = extractKeywords(text);

      // Save/update setup in database
      await VerificationSetup.findOneAndUpdate(
        { guildId: interaction.guild.id },
        {
          guildId: interaction.guild.id,
          channelId: channel.id,
          logsChannelId: logsChannel.id,
          roleId: role.id,
          referenceImageUrl: image.url,
          channelKeywords: keywords,
          setupTimestamp: new Date()
        },
        { upsert: true, new: true }
      );

      // Send welcome panel in verification channel
      const welcomeEmbed = VerificationEmbeds.welcomePanel();
      const welcomeMessage = await channel.send({ embeds: [welcomeEmbed] });

      // Pin the welcome message
      try {
        await welcomeMessage.pin();
        // Delete the pin system message
        const fetchedMessages = await channel.messages.fetch({ limit: 5 });
        const pinMessage = fetchedMessages.find(m => m.type === 6);
        if (pinMessage) await pinMessage.delete().catch(() => {});
      } catch (err) {
        console.error('[Pin Error]', err.message);
      }

      // Update welcome message ID
      await VerificationSetup.findOneAndUpdate(
        { guildId: interaction.guild.id },
        { welcomeMessageId: welcomeMessage.id }
      );

      // Send success response
      const successEmbed = VerificationEmbeds.setupSuccess(channel, role, logsChannel, image.url);
      await interaction.editReply({ embeds: [successEmbed] });

    } catch (error) {
      console.error('[Setup Error]', error);
      await interaction.editReply({
        content: '❌ An error occurred during setup. Please try again.'
      });
    }
  },

  async handleDisable(interaction) {
    await interaction.deferReply({ ephemeral: true });

    try {
      const setup = await VerificationSetup.findOneAndDelete({ guildId: interaction.guild.id });

      if (!setup) {
        return interaction.editReply({
          content: '⚠️ No verification system is currently configured for this server.'
        });
      }

      // Try to delete welcome message
      try {
        const channel = await interaction.guild.channels.fetch(setup.channelId);
        if (channel && setup.welcomeMessageId) {
          const msg = await channel.messages.fetch(setup.welcomeMessageId).catch(() => null);
          if (msg) await msg.delete().catch(() => {});
        }
      } catch (err) {
        // Channel may no longer exist
      }

      const disableEmbed = VerificationEmbeds.disableSuccess();
      await interaction.editReply({ embeds: [disableEmbed] });

    } catch (error) {
      console.error('[Disable Error]', error);
      await interaction.editReply({
        content: '❌ An error occurred while disabling the system.'
      });
    }
  }
};

/**
 * Extract meaningful keywords from OCR text
 */
function extractKeywords(text) {
  if (!text || text.trim().length < 5) return [];

  const stopWords = [
    'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all',
    'can', 'has', 'her', 'was', 'one', 'our', 'out', 'his',
    'subscribe', 'subscribed', 'home', 'videos', 'shorts',
    'community', 'playlists', 'about', 'live', 'channels',
    'subscribers', 'views', 'ago', 'more', 'less', 'new'
  ];

  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 2 && !stopWords.includes(w))
    .filter((w, i, arr) => arr.indexOf(w) === i);

  // Return top keywords (likely channel name parts)
  return words.slice(0, 10);
}
