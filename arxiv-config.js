// A API pública do arXiv não exige cadastro nem chave de API.
// O proxy é necessário porque export.arxiv.org não envia cabeçalhos CORS
// para requisições feitas diretamente pelo navegador.
// Use "/api/arxiv" no deploy na Vercel ou a URL absoluta de um proxy próprio.
window.OPENCSARTICLES_ARXIV = {
  proxyUrl: "/api/arxiv"
};
