const { Client, GatewayIntentBits, Partials } = require('discord.js');
const mongoose = require('mongoose');
const path = require('path');

// Load config
const config = require('../config.json');

// Validate config
if (!config.token) {
  console.error('\x1b[31m[FATAL]\x1b[0m Bot token is required in config.json');
  process.exit(1);
}
if (!config.clientId) {
  console.error('\x1b[31m[FATAL]\x1b[0m Client ID is required in config.json');
  process.exit(1);
}
if (!config.mongoURI) {
  console.error('\x1b[31m[FATAL]\x1b[0m MongoDB URI is required in config.json');
  process.exit(1);
}

// Create client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ],
  partials: [Partials.Message, Partials.Channel]
});

// Load handlers
const commandHandler = require('../handlers/commandHandler');
const eventHandler = require('../handlers/eventHandler');

commandHandler(client);
eventHandler(client);

// Connect to MongoDB and login
async function start() {
  try {
    console.log('\x1b[36m[DB]\x1b[0m Connecting to MongoDB...');
    await mongoose.connect(config.mongoURI);
    console.log('\x1b[32m[DB]\x1b[0m Connected to MongoDB successfully');

    console.log('\x1b[36m[BOT]\x1b[0m Logging in...');
    await client.login(config.token);
  } catch (error) {
    console.error('\x1b[31m[FATAL]\x1b[0m Failed to start:', error.message);
    process.exit(1);
  }
}

// Anti-crash
process.on('unhandledRejection', (error) => {
  console.error('\x1b[31m[UNHANDLED]\x1b[0m', error);
});

process.on('uncaughtException', (error) => {
  console.error('\x1b[31m[UNCAUGHT]\x1b[0m', error);
});

start();
