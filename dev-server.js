// Servidor de desenvolvimento: serve os arquivos estáticos e expõe os proxies
// locais, emulando as funções Vercel em api/*.js.
const http = require("http");
const fs = require("fs");
const path = require("path");
const arxivHandler = require("./api/arxiv.js");

const API_HANDLERS = {
  "/api/arxiv": arxivHandler
};

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 8000);
const CONTENT_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

function serveApi(handler, request, response, url) {
  const query = {};
  url.searchParams.forEach(function (value, key) {
    query[key] = value;
  });

  const proxyResponse = {
    statusCode: 200,
    headers: {},
    status: function (code) {
      this.statusCode = code;
      return this;
    },
    setHeader: function (key, value) {
      this.headers[key] = value;
    },
    send: function (body) {
      response.writeHead(this.statusCode, this.headers);
      response.end(body);
    }
  };

  handler({ method: request.method, query: query }, proxyResponse);
}

function serveStatic(response, pathname) {
  const requestedPath = path.resolve(ROOT, "." + (pathname === "/" ? "/index.html" : pathname));

  if (requestedPath.indexOf(ROOT + path.sep) !== 0 && requestedPath !== path.join(ROOT, "index.html")) {
    response.writeHead(403);
    response.end("Acesso negado.");
    return;
  }

  fs.readFile(requestedPath, function (error, content) {
    if (error !== null) {
      response.writeHead(404);
      response.end("Arquivo não encontrado.");
      return;
    }

    const contentType = CONTENT_TYPES[path.extname(requestedPath)] || "application/octet-stream";
    response.writeHead(200, { "Content-Type": contentType });
    response.end(content);
  });
}

http.createServer(function (request, response) {
  const url = new URL(request.url, "http://localhost");
  const handler = API_HANDLERS[url.pathname];

  if (handler !== undefined) {
    serveApi(handler, request, response, url);
  } else {
    serveStatic(response, url.pathname);
  }
}).listen(PORT, function () {
  console.log("OpenCSArticles em http://localhost:" + String(PORT));
});
