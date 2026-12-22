const path = require('path');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const staticGzip = require('express-static-gzip');
const cookieParser = require('cookie-parser');
const config = require('./config/config');
const apiRoutes = require('./routes/index');
const siteRoutes = require('./routes/siteRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// behind a proxy (nginx, render, etc.) so req.ip is the real visitor ip
if (config.trustProxy) {
  app.set('trust proxy', 1);
}

// security headers. the page may load files and photos from the cdn.
// blob: is for the photo preview before upload.
// https only rules are off on localhost, they break plain http.
const cdnOrigin = new URL(config.cdnUrl).origin;
app.use(
  helmet({
    hsts: config.isProduction,
    contentSecurityPolicy: {
      directives: {
        'img-src': ["'self'", 'data:', 'blob:', cdnOrigin],
        'connect-src': ["'self'", cdnOrigin],
        'upgrade-insecure-requests': config.isProduction ? [] : null,
      },
    },
  })
);

// gzip for api answers (the medicine list can be big)
app.use(compression());

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.use('/api', apiRoutes);

// local cdn for development (in production the files are on a real cdn)
if (config.storage.driver === 'local') {
  app.use(
    '/cdn',
    express.static(config.storage.localDir, {
      setHeaders: (res, filePath) => {
        const isJson = filePath.endsWith('.json');
        res.set('Cache-Control', isJson ? 'public, max-age=60' : 'public, max-age=31536000');
        res.set('Access-Control-Allow-Origin', config.siteUrl);
        res.set('Cross-Origin-Resource-Policy', 'cross-origin');
      },
    })
  );
}

// js, css, fonts. file names have a hash, so cache for a year.
// the build makes .br and .gz copies, these send them.
function builtFiles(folder) {
  return staticGzip(folder, {
    enableBrotli: true,
    orderPreference: ['br', 'gz'],
    index: false,
    serveStatic: { maxAge: '1y', immutable: true },
  });
}

app.use('/assets', builtFiles(path.join(config.templateDir, 'assets'))); // shop website
app.use('/static', builtFiles(path.join(config.appDir, 'static'))); // landing + dashboard
app.get('/favicon.svg', (req, res) => {
  res.sendFile(path.join(config.appDir, 'favicon.svg'), { maxAge: '7d' });
});

app.use(siteRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
