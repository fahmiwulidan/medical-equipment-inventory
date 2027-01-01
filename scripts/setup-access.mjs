import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';
import { randomBytes, webcrypto } from 'node:crypto';

const credentialsPath = fileURLToPath(new URL('../js/auth-credentials.js', import.meta.url));

function readHidden(prompt) {
  const input = process.stdin;
  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    return Promise.reject(new Error('Jalankan perintah ini dari terminal interaktif.'));
  }

  return new Promise((resolve, reject) => {
    const originalRawMode = input.isRaw;
    let value = '';

    process.stdout.write(prompt);
    input.setRawMode(true);
    input.resume();
    input.setEncoding('utf8');

    function finish(error) {
      input.removeListener('data', onData);
      input.setRawMode(originalRawMode);
      input.pause();
      process.stdout.write('\n');
      if (error) reject(error);
      else resolve(value);
    }

    function onData(chunk) {
      for (const character of chunk) {
        if (character === '\u0003') {
          finish(new Error('Penyiapan dibatalkan.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          finish();
          return;
        }
        if (character === '\u007f' || character === '\b') {
          value = Array.from(value).slice(0, -1).join('');
          continue;
        }
        value += character;
      }
    }

    input.on('data', onData);
  });
}

async function hashWithSalt(value) {
  const salt = randomBytes(16);
  const input = Buffer.concat([salt, Buffer.from(value, 'utf8')]);
  const digest = await webcrypto.subtle.digest('SHA-256', input);
  return {
    salt: salt.toString('hex'),
    hash: Buffer.from(digest).toString('hex')
  };
}

async function main() {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const username = (await terminal.question('Nama pengguna baru: ')).trim().toLowerCase();
  terminal.close();

  if (!username) throw new Error('Nama pengguna tidak boleh kosong.');

  const password = await readHidden('Kata sandi baru (minimal 12 karakter): ');
  if (Array.from(password).length < 12) {
    throw new Error('Kata sandi harus memiliki minimal 12 karakter.');
  }

  const usernameCredential = await hashWithSalt(username);
  const passwordCredential = await hashWithSalt(password);
  const source = `window.RSUAuthCredentials = Object.freeze({
  usernameSalt: '${usernameCredential.salt}',
  usernameHash: '${usernameCredential.hash}',
  passwordSalt: '${passwordCredential.salt}',
  passwordHash: '${passwordCredential.hash}'
});
`;

  await writeFile(credentialsPath, source, 'utf8');
  process.stdout.write('Hash tersimpan di js/auth-credentials.js. Nilai sandi tidak disimpan.\n');
}

main().catch(error => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
