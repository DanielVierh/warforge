'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { Server } = require('socket.io');
const { installLobby } = require('./lobby');

const root = path.resolve(__dirname, '..');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

function staticFile(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end();
    return;
  }
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const filename = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (!/^(?:index\.html|manifest\.webmanifest|Warforge_Icon\.png|(?:js|css)\/[a-z0-9_-]+\.(?:js|css))$/i.test(filename)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  fs.readFile(path.join(root, filename), (err, data) => {
    if (err) {
      res.writeHead(err.code === 'ENOENT' ? 404 : 500);
      res.end(err.code === 'ENOENT' ? 'Not found' : 'Internal server error');
      if (err.code !== 'ENOENT') console.error('Static file error:', err);
      return;
    }
    res.writeHead(200, {
      'Content-Type': types[path.extname(filename).toLowerCase()],
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}

function createServer() {
  const server = http.createServer(staticFile);
  const io = new Server(server, {
    maxHttpBufferSize: 100000,
    allowRequest(req, callback) {
      if (!req.headers.origin) return callback(null, true);
      let origin;
      try { origin = new URL(req.headers.origin); }
      catch (err) { return callback(null, false); }
      callback(null, (origin.protocol === 'http:' || origin.protocol === 'https:') && origin.host === req.headers.host);
    }
  });
  const lobby = installLobby(io);
  return {
    server,
    io,
    listen(port, host) {
      return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, host, () => {
          server.removeListener('error', reject);
          resolve(server.address());
        });
      });
    },
    close() {
      lobby.close();
      return new Promise((resolve, reject) => io.close(err => err ? reject(err) : resolve()));
    }
  };
}

if (require.main === module) {
  const port = process.env.PORT === undefined ? 3000 : Number(process.env.PORT);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    console.error('PORT must be an integer between 0 and 65535.');
    process.exitCode = 1;
  } else {
    const app = createServer();
    app.listen(port, process.env.HOST || '127.0.0.1').then(address => {
      console.log('WARFORGE server listening on ' + address.address + ':' + address.port);
    }).catch(err => {
      console.error('Server startup failed:', err);
      process.exitCode = 1;
    });
    const shutdown = () => app.close().catch(err => {
      console.error('Server shutdown failed:', err);
      process.exitCode = 1;
    });
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  }
}

module.exports = { createServer };
