// Proxy Vercel para a API pública do arXiv.
// Motivo: export.arxiv.org não responde com Access-Control-Allow-Origin,
// então um fetch direto do navegador é bloqueado por CORS.
const ARXIV_ENDPOINT = "https://export.arxiv.org/api/query";
const MIN_RESULTS = 1;
const MAX_RESULTS = 2000;
const ALLOWED_SORT_BY = ["relevance", "lastUpdatedDate", "submittedDate"];
const ALLOWED_SORT_ORDER = ["ascending", "descending"];

function readPositiveInt(value, fallback, limit) {
  let result = fallback;
  const text = String(value === undefined || value === null ? "" : value);

  if (/^\d+$/.test(text) === true) {
    const number = Number(text);
    if (number >= MIN_RESULTS && number <= limit) {
      result = number;
    }
  }

  return result;
}

function readAllowedValue(value, allowed, fallback) {
  let result = fallback;
  const text = String(value === undefined || value === null ? "" : value);

  if (allowed.includes(text) === true) {
    result = text;
  }

  return result;
}

function buildUpstreamParams(query) {
  const params = new URLSearchParams();
  const searchQuery = String(query.search_query === undefined || query.search_query === null ? "" : query.search_query).trim().slice(0, 2000);
  const start = readPositiveInt(query.start, 0, 1000000);
  const maxResults = readPositiveInt(query.max_results, 10, MAX_RESULTS);
  const sortBy = readAllowedValue(query.sortBy, ALLOWED_SORT_BY, "");
  const sortOrder = readAllowedValue(query.sortOrder, ALLOWED_SORT_ORDER, "");

  params.set("search_query", searchQuery);
  params.set("start", String(start));
  params.set("max_results", String(maxResults));

  if (sortBy !== "") {
    params.set("sortBy", sortBy);
  }
  if (sortOrder !== "") {
    params.set("sortOrder", sortOrder);
  }

  return params;
}

module.exports = async function handler(req, res) {
  let status = 405;
  let body = "Método não permitido.";
  let contentType = "text/plain; charset=utf-8";

  if (req.method === "GET") {
    const params = buildUpstreamParams(req.query || {});

    if (params.get("search_query") === "") {
      status = 400;
      body = "Informe o parâmetro search_query.";
    } else {
      try {
        const upstream = await fetch(ARXIV_ENDPOINT + "?" + params.toString());
        status = upstream.status;
        body = await upstream.text();
        const upstreamType = upstream.headers.get("content-type");
        if (upstreamType !== null && upstreamType !== "") {
          contentType = upstreamType;
        }
      } catch (error) {
        status = 502;
        body = "Não foi possível consultar o arXiv.";
      }
    }
  }

  res.status(status);
  res.setHeader("Content-Type", contentType);
  res.setHeader("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.send(body);
};
