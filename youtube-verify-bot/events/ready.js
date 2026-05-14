const { Events } = require('discord.js');

module.exports = {
  name: Events.ClientReady,
  once: true,
  execute(client) {
    console.log(`\x1b[32m[READY]\x1b[0m Logged in as ${client.user.tag}`);
    console.log(`\x1b[36m[INFO]\x1b[0m Serving ${client.guilds.cache.size} guild(s)`);
    
    client.user.setActivity('YouTube Verification', { type: 3 });
  }
};
