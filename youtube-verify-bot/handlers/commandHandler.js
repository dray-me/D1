const { Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');

module.exports = (client) => {
  client.commands = new Collection();

  const commandsPath = path.join(__dirname, '..', 'commands');
  const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

  for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);

    if ('data' in command && 'execute' in command) {
      client.commands.set(command.data.name, command);
      console.log(`\x1b[33m[CMD]\x1b[0m Loaded: /${command.data.name}`);
    } else {
      console.warn(`\x1b[31m[WARN]\x1b[0m Command at ${filePath} is missing "data" or "execute"`);
    }
  }
};
