import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { articlePublicUrl, challengePublicUrl } from '../tools/devchronicle-mcp/public-url.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

function withoutAccessVariables() {
  const env = { ...process.env };
  delete env.DEVCHRONICLE_WEB_API_KEY;
  delete env.DEVCHRONICLE_EMAIL;
  delete env.DEVCHRONICLE_PASSWORD;
  return env;
}

test('draft links are public pages an editor can open', () => {
  const article = articlePublicUrl('nota-de-campo');
  const challenge = challengePublicUrl('reto-uno');
  assert.equal(article, 'https://devchronicle-hugo.web.app/post/nota-de-campo');
  assert.equal(challenge, 'https://devchronicle-hugo.web.app/challenges/reto-uno');
  assert.equal(article.includes('/admin'), false);
  assert.equal(challenge.includes('/admin'), false);

  for (const name of ['server.mjs', 'public-url.mjs', 'firestore.mjs']) {
    const source = readFileSync(
      fileURLToPath(new URL(`../tools/devchronicle-mcp/${name}`, import.meta.url)),
      'utf8',
    );
    assert.equal(source.includes('/admin/'), false, name);
    assert.equal(source.includes('modo solo borradores'), false, name);
  }
});

test('permission denied names the current roles', async () => {
  const previous = globalThis.fetch;
  process.env.DEVCHRONICLE_WEB_API_KEY = 'public-web-key';
  process.env.DEVCHRONICLE_EMAIL = 'editor@devchronicle.test';
  process.env.DEVCHRONICLE_PASSWORD = 'not-the-real-password';
  globalThis.fetch = async (url) => {
    if (String(url).includes('accounts:signInWithPassword')) {
      return Response.json({
        idToken: 'id-token',
        refreshToken: 'refresh-token',
        expiresIn: '3600',
      });
    }
    return Response.json({ error: { status: 'PERMISSION_DENIED' } }, { status: 403 });
  };

  try {
    const { getDoc } = await import('../tools/devchronicle-mcp/firestore.mjs');
    await assert.rejects(getDoc('entries/nota'), (error) => {
      assert.match(error.message, /campo inválido/);
      assert.match(error.message, /Estudio/);
      assert.equal(error.message.includes('solo borradores'), false);
      assert.equal(error.message.includes('not-the-real-password'), false);
      return true;
    });
  } finally {
    globalThis.fetch = previous;
    delete process.env.DEVCHRONICLE_WEB_API_KEY;
    delete process.env.DEVCHRONICLE_EMAIL;
    delete process.env.DEVCHRONICLE_PASSWORD;
  }
});

test('the server lists tools without the three access variables', async () => {
  const child = spawn(process.execPath, ['tools/devchronicle-mcp/server.mjs'], {
    cwd: root,
    env: withoutAccessVariables(),
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let stderr = '';
  const lines = [];
  let buffer = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => {
    stderr += chunk;
  });
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    buffer += chunk;
    let newline = buffer.indexOf('\n');
    while (newline !== -1) {
      lines.push(buffer.slice(0, newline));
      buffer = buffer.slice(newline + 1);
      newline = buffer.indexOf('\n');
    }
  });

  const send = (message) => child.stdin.write(`${JSON.stringify(message)}\n`);
  const next = async () => {
    const started = Date.now();
    while (lines.length === 0) {
      if (child.exitCode !== null) {
        throw new Error(`el servidor salió con ${child.exitCode}: ${stderr}`);
      }
      if (Date.now() - started > 15_000) {
        throw new Error(`sin respuesta del MCP: ${stderr}`);
      }
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    return JSON.parse(lines.shift());
  };

  try {
    send({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: { name: 'devchronicle-test', version: '0' },
      },
    });
    const initialized = await next();
    assert.equal(initialized.id, 1);
    assert.equal(initialized.result.serverInfo.name, 'devchronicle');

    send({ jsonrpc: '2.0', method: 'notifications/initialized' });
    send({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
    const listed = await next();
    const names = listed.result.tools.map((tool) => tool.name);
    for (const name of [
      'list_articles',
      'create_article_draft',
      'create_challenge_draft',
      'publish_article',
      'publish_challenge',
    ]) {
      assert.equal(names.includes(name), true, name);
    }

    send({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'list_articles', arguments: {} },
    });
    const denied = await next();
    const text = denied.result.content[0].text;
    assert.equal(denied.result.isError, true);
    assert.match(text, /DEVCHRONICLE_WEB_API_KEY/);
    assert.match(text, /DEVCHRONICLE_EMAIL/);
    assert.match(text, /DEVCHRONICLE_PASSWORD/);
    assert.equal(child.exitCode, null);

    send({ jsonrpc: '2.0', id: 4, method: 'tools/list' });
    const again = await next();
    assert.equal(again.result.tools.length, names.length);
    assert.equal(stderr.includes('Falta la variable'), false);
  } finally {
    child.kill('SIGTERM');
  }
});
