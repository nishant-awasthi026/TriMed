const fs = require('fs');
const path = require('path');
const config = require('../config/config');
const AppError = require('../utils/AppError');
const { isValidStoreId } = require('../utils/storeId');

const templateFile = path.join(config.templateDir, 'index.html');
const landingFile = path.join(config.appDir, 'index.html');
const adminFile = path.join(config.appDir, 'admin', 'index.html');
const insightFile = path.join(config.appDir, 'insight', 'index.html');

// read once, read again only when a new build changes the file
let template = { time: 0, html: '' };

function readTemplate() {
  if (!fs.existsSync(templateFile)) {
    throw new AppError(503, 'Website template is not built yet');
  }
  const time = fs.statSync(templateFile).mtimeMs;
  if (time !== template.time) {
    template = { time, html: fs.readFileSync(templateFile, 'utf8') };
  }
  return template.html;
}

// tells the page where the cdn is, and starts the details download
// before the page js even runs (store id is checked, only a-z and 0-9)
function siteHead(storeId) {
  const detailsUrl = `${config.cdnUrl}/${storeId}-details.json`;
  return [
    `<meta name="cdn" content="${config.cdnUrl}">`,
    `<link rel="preload" as="fetch" href="${detailsUrl}" crossorigin>`,
  ].join('\n    ');
}

// Same template for every shop. No database read here:
// the page loads the shop's files from the cdn by itself.
function serveSite(req, res, next) {
  const { storeId } = req.params;

  if (!isValidStoreId(storeId)) {
    return next(); // goes on to the 404 handler
  }

  const html = readTemplate().replace('<!--site-head-->', siteHead(storeId));

  res.set('Cache-Control', 'public, max-age=300');
  res.type('html').send(html);
}

// html files are small and change on every build, so always check for a new one
function sendPage(file) {
  return (req, res) => {
    if (!fs.existsSync(file)) {
      throw new AppError(503, 'Frontend is not built yet');
    }
    res.set('Cache-Control', 'no-cache');
    res.sendFile(file);
  };
}

const serveLanding = sendPage(landingFile);
const serveAdmin = sendPage(adminFile);
const sendInsight = sendPage(insightFile);

// private page: search engines must not list it
function serveInsight(req, res) {
  res.set('X-Robots-Tag', 'noindex, nofollow');
  sendInsight(req, res);
}

module.exports = { serveSite, serveLanding, serveAdmin, serveInsight };
