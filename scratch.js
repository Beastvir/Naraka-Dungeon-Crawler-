const fs = require('fs');
const files = ['cardBacks.png', 'cardripFX_spritesheet.png', 'pixelCardAssest.png'];
files.forEach(f => {
  const fd = fs.openSync('d:/cse/projects/Game/assets/fantasy/' + f, 'r');
  const buffer = Buffer.alloc(24);
  fs.readSync(fd, buffer, 0, 24, 0);
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  console.log(`${f}: ${width}x${height}`);
});
