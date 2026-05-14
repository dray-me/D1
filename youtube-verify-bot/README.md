# YouTube Verification Bot

A modern Discord bot that verifies YouTube channel subscriptions via screenshot analysis. Built with Discord.js v14, MongoDB, and Tesseract.js OCR.

## Features

- OCR-based screenshot verification
- Support for mobile and desktop YouTube screenshots
- Automatic role assignment on successful verification
- Detailed verification logs
- Channel protection (images only)
- Cooldown system to prevent spam
- Modern Components V2 style embeds
- Clean, premium dark-themed UI

## Prerequisites

- [Node.js](https://nodejs.org/) v18.0.0 or higher
- [MongoDB](https://www.mongodb.com/) database (local or Atlas)
- A Discord Bot with the following intents enabled:
  - Guilds
  - Guild Messages
  - Message Content
  - Guild Members

## Setup Instructions

### 1. Install Node.js

Download and install Node.js (v18+) from [nodejs.org](https://nodejs.org/).

### 2. Clone and Install Dependencies

```bash
cd youtube-verify-bot
npm install
```

### 3. Configure config.json

Open `config.json` and fill in your credentials:

```json
{
  "token": "YOUR_BOT_TOKEN_HERE",
  "clientId": "YOUR_CLIENT_ID_HERE",
  "mongoURI": "YOUR_MONGODB_CONNECTION_URL_HERE"
}
```

| Field | Description |
|-------|-------------|
| `token` | Your Discord bot token from the [Developer Portal](https://discord.com/developers/applications) |
| `clientId` | Your bot's application/client ID |
| `mongoURI` | MongoDB connection string (e.g. `mongodb+srv://user:pass@cluster.mongodb.net/verifybot`) |

### 4. Deploy Slash Commands

```bash
npm run deploy
```

### 5. Start the Bot

```bash
npm run start
```

## Commands

| Command | Description | Permissions |
|---------|-------------|-------------|
| `/verification setup` | Configure the verification system | Administrator |
| `/verification disable` | Disable and remove the verification system | Administrator |

### /verification setup Options

| Option | Type | Description |
|--------|------|-------------|
| `image` | Attachment | Reference screenshot of the YouTube channel |
| `channel` | Text Channel | Channel where users submit verification screenshots |
| `role` | Role | Role to grant on successful verification |
| `logs` | Text Channel | Channel for verification attempt logs |

## How It Works

1. Admin runs `/verification setup` with a reference YouTube channel screenshot
2. Bot extracts keywords from the reference image using OCR
3. A welcome panel is posted and pinned in the verification channel
4. Users upload their subscription screenshot in the verification channel
5. Bot analyzes the screenshot for:
   - YouTube UI elements
   - Subscription status indicators
   - Channel name/keyword matches
   - Similarity scoring
6. If verified, the user receives the configured role automatically
7. All attempts are logged to the logs channel

## Project Structure

```
youtube-verify-bot/
├── commands/
│   └── verification.js      # /verification setup & disable
├── events/
│   ├── interactionCreate.js # Slash command handler
│   ├── messageCreate.js     # Verification channel handler
│   └── ready.js             # Bot ready event
├── handlers/
│   ├── commandHandler.js    # Command loader
│   └── eventHandler.js      # Event loader
├── models/
│   └── VerificationSetup.js # MongoDB schema
├── utils/
│   ├── constants.js         # Colors, thresholds, config
│   ├── embedBuilder.js      # All embed templates
│   └── imageAnalyzer.js     # OCR & image analysis
├── src/
│   ├── index.js             # Main entry point
│   └── deploy.js            # Command deployment script
├── config.json              # Bot configuration
├── package.json
└── README.md
```

## Bot Permissions Required

- Manage Messages (delete non-image messages)
- Manage Roles (assign verified role)
- Send Messages
- Embed Links
- Attach Files
- Read Message History
- Manage Messages (pin welcome message)

## Support

If you encounter issues:
- Ensure your bot token is correct
- Verify MongoDB connection URL is valid
- Check that the bot has all required permissions
- Make sure the bot's role is above the verified role in the hierarchy
- Enable all required intents in the Discord Developer Portal
