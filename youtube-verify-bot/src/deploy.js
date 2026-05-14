const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('../config.json');

if (!config.token || !config.clientId) {
  console.error('Missing token or clientId in config.json');
  process.exit(1);
}

const commands = [];
const commandsPath = path.join(__dirname, '..', 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
  const command = require(path.join(commandsPath, file));
  if ('data' in command) {
    commands.push(command.data.toJSON());
  }
}

const rest = new REST({ version: '10' }).setToken(config.token);

(async () => {
  try {
    console.log(`\x1b[36m[DEPLOY]\x1b[0m Refreshing ${commands.length} application command(s)...`);

    await rest.put(
      Routes.applicationCommands(config.clientId),
      { body: commands }
    );

    console.log('\x1b[32m[DEPLOY]\x1b[0m Successfully registered application commands.');
  } catch (error) {
    console.error('\x1b[31m[DEPLOY ERROR]\x1b[0m', error);
  }
})();
