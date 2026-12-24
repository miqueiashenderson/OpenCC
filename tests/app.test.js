const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../app.js");

test("escapeHtml escapa caracteres especiais", function () {
  const result = core.escapeHtml("<script>alert('x')</script> & \"teste\"");
  assert.equal(result, "&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt; &amp; &quot;teste&quot;");
});

test("normalizeText remove espaços e trata valores nulos", function () {
  assert.equal(core.normalizeText("  computação  "), "computação");
  assert.equal(core.normalizeText(null), "");
  assert.equal(core.normalizeText(undefined), "");
});

test("parseFromYear aceita apenas ano de quatro dígitos na faixa válida", function () {
  const currentYear = new Date().getFullYear();
  assert.equal(core.parseFromYear("2020"), "2020");
  assert.equal(core.parseFromYear(String(currentYear)), String(currentYear));
  assert.equal(core.parseFromYear("1899"), "");
  assert.equal(core.parseFromYear(String(currentYear + 1)), "");
  assert.equal(core.parseFromYear("20"), "");
  assert.equal(core.parseFromYear("abc"), "");
});

test("validateFromYear aceita vazio e informa mensagem para ano inválido", function () {
  assert.deepEqual(core.validateFromYear(""), { isValid: true, year: "", message: "" });
  const invalid = core.validateFromYear("20");
  assert.equal(invalid.isValid, false);
  assert.equal(invalid.year, "");
  assert.match(invalid.message, /Informe um ano entre/);
});

test("sanitizeUrl aceita apenas http e https", function () {
  assert.equal(core.sanitizeUrl("https://openalex.org/W123"), "https://openalex.org/W123");
  assert.equal(core.sanitizeUrl("http://example.com"), "http://example.com/");
  assert.equal(core.sanitizeUrl("javascript:alert(1)"), "");
  assert.equal(core.sanitizeUrl(""), "");
});

test("buildApiUrl monta filtros, ordenação, paginação e select", function () {
  const url = core.buildApiUrl({
    query: "memory forensics",
    subfield: "1705",
    sort: "relevance_score:desc",
    fromYear: "2020",
    oaOnly: true,
    page: 2
  });
  const parsed = new URL(url);
  assert.equal(parsed.origin + parsed.pathname, "https://api.openalex.org/works");
  assert.equal(parsed.searchParams.get("search"), "memory forensics");
  assert.equal(parsed.searchParams.get("sort"), "relevance_score:desc");
  assert.equal(parsed.searchParams.get("page"), "2");
  assert.equal(parsed.searchParams.get("per-page"), "10");
  assert.match(parsed.searchParams.get("filter"), /primary_topic\.subfield\.id:subfields\/1705/);
  assert.match(parsed.searchParams.get("filter"), /from_publication_date:2020-01-01/);
  assert.match(parsed.searchParams.get("filter"), /open_access\.is_oa:true/);
  assert.match(parsed.searchParams.get("select"), /abstract_inverted_index/);
});

test("buildApiUrl troca relevância por citações quando não há busca", function () {
  const url = core.buildApiUrl({
    query: "",
    subfield: "",
    sort: "relevance_score:desc",
    fromYear: "",
    oaOnly: false,
    page: 1
  });
  const parsed = new URL(url);
  assert.equal(parsed.searchParams.get("sort"), "cited_by_count:desc");
  assert.equal(parsed.searchParams.get("filter"), "primary_topic.field.id:17");
});

test("getOaInfo não expõe link de acesso aberto quando o artigo é fechado", function () {
  const closed = core.getOaInfo({
    open_access: { is_oa: false, oa_url: "" },
    best_oa_location: { landing_page_url: "https://example.com/fulltext" }
  });
  assert.equal(closed.isOpen, false);
  assert.equal(closed.url, "");

  const open = core.getOaInfo({
    open_access: { is_oa: true, oa_url: "https://example.com/paper.pdf" },
    best_oa_location: null
  });
  assert.equal(open.isOpen, true);
  assert.equal(open.url, "https://example.com/paper.pdf");
});

test("getOaInfo usa best_oa_location como fallback para artigo aberto", function () {
  const open = core.getOaInfo({
    open_access: { is_oa: true, oa_url: "" },
    best_oa_location: { landing_page_url: "", pdf_url: "https://example.com/paper.pdf" }
  });
  assert.equal(open.isOpen, true);
  assert.equal(open.url, "https://example.com/paper.pdf");
});

test("formatAuthors limita em quatro nomes e informa o restante", function () {
  const authorships = [
    { author: { display_name: "A" } },
    { author: { display_name: "B" } },
    { author: { display_name: "C" } },
    { author: { display_name: "D" } },
    { author: { display_name: "E" } }
  ];
  assert.equal(core.formatAuthors(authorships), "A, B, C, D +1");
  assert.equal(core.formatAuthors([]), "Autores não informados");
});

test("buildAbstractText reconstrói o resumo a partir do índice invertido", function () {
  const abstractText = core.buildAbstractText({
    "dados": [3],
    "Acesso": [0],
    "aberto": [1],
    "aos": [2]
  });
  assert.equal(abstractText, "Acesso aberto aos dados");
  assert.equal(core.buildAbstractText(null), "");
});

test("getTopicTags evita tópicos duplicados e destaca o subcampo principal", function () {
  const tags = core.getTopicTags({
    primary_topic: {
      subfield: { id: "subfields/1702", display_name: "Inteligência Artificial" }
    },
    topics: [
      { display_name: "Machine Learning", subfield: { id: "subfields/1702" } },
      { display_name: "Machine Learning", subfield: { id: "subfields/1702" } }
    ]
  });
  assert.equal(tags.length, 1);
  assert.equal(tags[0].kind, "subfield");
  assert.equal(tags[0].label, "Inteligência Artificial");
});

test("renderTags escapa o conteúdo dos rótulos", function () {
  const html = core.renderTags([{ label: "<b>Teste</b>", kind: "topic" }]);
  assert.equal(html, '<span class="tag">&lt;b&gt;Teste&lt;/b&gt;</span>');
});

test("getTitleInitials ignora palavras vazias e gera monograma do título", function () {
  assert.equal(core.getTitleInitials("A Survey on Deep Learning"), "SD");
  assert.equal(core.getTitleInitials("Deep"), "DE");
  assert.equal(core.getTitleInitials("O uso de redes neurais"), "UR");
  assert.equal(core.getTitleInitials(""), "CC");
});

test("getSubfieldAbbreviation resume o subcampo principal em até três letras", function () {
  const work = {
    primary_topic: {
      subfield: { display_name: "Visão Computacional e Reconhecimento de Padrões" }
    }
  };
  assert.equal(core.getSubfieldAbbreviation(work), "VCR");
  assert.equal(core.getSubfieldAbbreviation({}), "CC");
  assert.equal(core.getSubfieldAbbreviation({
    primary_topic: { subfield: { display_name: "Engenharia de Software" } }
  }), "ES");
});

test("getCoverTone é determinístico e fica dentro da paleta", function () {
  const first = core.getCoverTone({ id: "https://openalex.org/W123", display_name: "Teste" });
  const second = core.getCoverTone({ id: "https://openalex.org/W123", display_name: "Outro" });
  assert.equal(first, second);
  assert.equal(Number.isInteger(first), true);
  assert.equal(first >= 0 && first < 6, true);
});

test("buildWorkCoverHtml monta capa decorativa com índice, código, monograma e ano", function () {
  const html = core.buildWorkCoverHtml({
    id: "https://openalex.org/W42",
    display_name: "A Survey on Deep Learning",
    publication_year: 2024,
    primary_topic: {
      subfield: { display_name: "Inteligência Artificial" }
    }
  }, 3);
  assert.match(html, /aria-hidden="true"/);
  assert.match(html, /cover-index">03</);
  assert.match(html, /cover-code">IA</);
  assert.match(html, /cover-monogram">SD</);
  assert.match(html, /cover-year">2024</);
  assert.match(html, /cover-tone-\d/);
});

test("getSortForTab escolhe ordenação coerente para cada aba", function () {
  assert.equal(core.getSortForTab("for-you", ""), "publication_date:desc");
  assert.equal(core.getSortForTab("for-you", "redes"), "relevance_score:desc");
  assert.equal(core.getSortForTab("recent", "redes"), "publication_date:desc");
  assert.equal(core.getSortForTab("saved", "redes"), "cited_by_count:desc");
});

test("buildApiUrl aceita cursor e subcampos preferidos", function () {
  const url = core.buildApiUrl({
    query: "",
    subfield: "",
    sort: "publication_date:desc",
    fromYear: "",
    oaOnly: false,
    cursor: "*",
    preferredSubfields: ["1702", "1712"]
  });
  const parsed = new URL(url);
  assert.equal(parsed.searchParams.get("cursor"), "*");
  assert.equal(parsed.searchParams.get("page"), null);
  assert.equal(parsed.searchParams.get("filter"), "primary_topic.subfield.id:subfields/1702|subfields/1712");
});

test("configuração de subcampo manual tem prioridade sobre preferências", function () {
  const url = core.buildApiUrl({
    query: "",
    subfield: "1705",
    sort: "publication_date:desc",
    fromYear: "",
    oaOnly: false,
    cursor: "*",
    preferredSubfields: ["1702"]
  });
  const parsed = new URL(url);
  assert.equal(parsed.searchParams.get("filter"), "primary_topic.subfield.id:subfields/1705");
});

test("buildApiUrl usa chave e mailto quando configurados", function () {
  const url = core.buildApiUrl({
    query: "",
    subfield: "",
    sort: "publication_date:desc",
    fromYear: "",
    oaOnly: false,
    cursor: "*",
    preferredSubfields: []
  }, {
    apiKey: "chave-teste",
    mailto: "contato@example.com"
  });
  const parsed = new URL(url);
  assert.equal(parsed.searchParams.get("api_key"), "chave-teste");
  assert.equal(parsed.searchParams.get("mailto"), "contato@example.com");
});

test("getNextPage avança até o limite de 10.000 resultados", function () {
  assert.equal(core.getNextPage(1, 25, 10), 2);
  assert.equal(core.getNextPage(2, 25, 10), 3);
  assert.equal(core.getNextPage(3, 25, 10), 0);
  assert.equal(core.getNextPage(1000, 50000, 10), 0);
  assert.equal(core.getNextPage(1, 25, 0), 0);
});

test("getSubfieldNumericId extrai o identificador numérico do subcampo", function () {
  assert.equal(core.getSubfieldNumericId("subfields/1702"), "1702");
  assert.equal(core.getSubfieldNumericId("https://openalex.org/subfields/1712"), "1712");
  assert.equal(core.getSubfieldNumericId(""), "");
});

test("workMatchesPreferences identifica afinidade pelo subcampo principal ou tópicos", function () {
  const work = {
    primary_topic: { subfield: { id: "subfields/1702" } },
    topics: [{ subfield: { id: "subfields/1705" } }]
  };
  assert.equal(core.workMatchesPreferences(work, ["1702"]), true);
  assert.equal(core.workMatchesPreferences(work, ["1705"]), true);
  assert.equal(core.workMatchesPreferences(work, ["1708"]), false);
});

test("sortWorksForYou prioriza afinidade com temas preferidos", function () {
  const currentYear = new Date().getFullYear();
  const works = [
    {
      id: "w1",
      publication_year: currentYear,
      cited_by_count: 2,
      primary_topic: { subfield: { id: "subfields/1705" } },
      open_access: { is_oa: false }
    },
    {
      id: "w2",
      publication_year: currentYear - 15,
      cited_by_count: 0,
      primary_topic: { subfield: { id: "subfields/1702" } },
      open_access: { is_oa: false }
    }
  ];
  const sorted = core.sortWorksForYou(works, ["1702"]);
  assert.equal(sorted[0].id, "w2");
});

test("buildPreferencesRow monta payload válido para user_preferences", function () {
  const row = core.buildPreferencesRow(
    "user-123",
    ["1702", "invalido", "1712"],
    "recent",
    true,
    "2020"
  );
  assert.equal(row.user_id, "user-123");
  assert.deepEqual(row.preferred_subfields, ["1702", "1712"]);
  assert.equal(row.default_tab, "recent");
  assert.equal(row.open_access_only, true);
  assert.equal(row.from_year, 2020);
  assert.equal(typeof row.updated_at, "string");
});

test("buildPreferencesRow normaliza aba saved e ano inválido", function () {
  const row = core.buildPreferencesRow("user-123", [], "saved", false, "");
  assert.equal(row.default_tab, "for-you");
  assert.equal(row.from_year, null);
  assert.equal(row.open_access_only, false);
});

test("translateAuthError traduz erros comuns do Supabase", function () {
  assert.equal(core.translateAuthError("Invalid login credentials"), "E-mail ou senha inválidos.");
  assert.equal(core.translateAuthError("User already registered"), "Este e-mail já está cadastrado.");
  assert.equal(core.translateAuthError("Password should be at least 6 characters"), "A senha precisa ter pelo menos 6 caracteres.");
});

const ATOM_NS = "http://www.w3.org/2005/Atom";
const OPENSEARCH_NS = "http://a9.com/-/spec/opensearch/1.1/";
const ARXIV_NS = "http://arxiv.org/schemas/atom";

function fakeNode(textContent, attributes) {
  return {
    textContent: textContent === undefined ? "" : textContent,
    getAttribute: function (name) {
      if (attributes !== undefined && Object.prototype.hasOwnProperty.call(attributes, name) === true) {
        return attributes[name];
      }
      return "";
    },
    getElementsByTagNameNS: function () {
      return [];
    }
  };
}

function fakeArxivEntry(values) {
  let linkValues = values.links;

  if (Array.isArray(linkValues) === false) {
    linkValues = [];
  }

  const authors = values.authors.map(function (name) {
    const author = fakeNode("");
    author.getElementsByTagNameNS = function (namespace, tagName) {
      if (namespace === ATOM_NS && tagName === "name") {
        return [fakeNode(name)];
      }
      return [];
    };
    return author;
  });
  const categories = values.categories.map(function (term) {
    return fakeNode("", { term: term });
  });
  const links = linkValues.map(function (link) {
    return fakeNode("", link);
  });
  const entry = fakeNode("");

  entry.getElementsByTagNameNS = function (namespace, tagName) {
    if (namespace === ATOM_NS) {
      if (tagName === "author") {
        return authors;
      }
      if (tagName === "category") {
        return categories;
      }
      if (tagName === "link") {
        return links;
      }
      if (Object.prototype.hasOwnProperty.call(values, tagName) === true) {
        return [fakeNode(values[tagName])];
      }
    }
    if (namespace === ARXIV_NS) {
      if (tagName === "primary_category") {
        return values.primaryCategory !== "" ? [fakeNode("", { term: values.primaryCategory })] : [];
      }
      if (tagName === "doi") {
        return values.doi !== "" ? [fakeNode(values.doi)] : [];
      }
    }
    return [];
  };

  return entry;
}

function fakeArxivDocument(entries, total) {
  const doc = fakeNode("");

  doc.getElementsByTagNameNS = function (namespace, tagName) {
    if (namespace === OPENSEARCH_NS && tagName === "totalResults") {
      return [fakeNode(String(total))];
    }
    if (namespace === ATOM_NS && tagName === "entry") {
      return entries;
    }
    return [];
  };

  return doc;
}

test("getArxivSort usa relevância apenas com busca na aba Para você", function () {
  assert.deepEqual(core.getArxivSort("for-you", "transformers"), { sortBy: "relevance", sortOrder: "descending" });
  assert.deepEqual(core.getArxivSort("for-you", ""), { sortBy: "submittedDate", sortOrder: "descending" });
  assert.deepEqual(core.getArxivSort("recent", "transformers"), { sortBy: "submittedDate", sortOrder: "descending" });
});

test("buildArxivUrl monta consulta, paginação por offset e ordenação no proxy", function () {
  const currentYear = new Date().getFullYear();
  const url = core.buildArxivUrl({
    query: "memory forensics",
    subfield: "1707",
    tab: "recent",
    fromYear: "2020",
    page: 2
  }, { proxyUrl: "https://proxy.example/api/arxiv" });
  const parsed = new URL(url);

  assert.equal(parsed.origin + parsed.pathname, "https://proxy.example/api/arxiv");
  assert.match(parsed.searchParams.get("search_query"), /cat:cs\.CV/);
  assert.match(parsed.searchParams.get("search_query"), /all:"memory forensics"/);
  assert.match(parsed.searchParams.get("search_query"), new RegExp("submittedDate:\\[202001010000 TO " + String(currentYear) + "12312359\\]"));
  assert.equal(parsed.searchParams.get("start"), "10");
  assert.equal(parsed.searchParams.get("max_results"), "10");
  assert.equal(parsed.searchParams.get("sortBy"), "submittedDate");
  assert.equal(parsed.searchParams.get("sortOrder"), "descending");
});

test("buildArxivUrl usa os subcampos preferidos quando não há categoria manual", function () {
  const url = core.buildArxivUrl({
    query: "",
    subfield: "",
    tab: "for-you",
    fromYear: "",
    page: 1,
    preferredSubfields: ["1702", "1712", "1702"]
  }, { proxyUrl: "/api/arxiv" });
  const searchQuery = new URL(url, "https://example.com").searchParams.get("search_query");

  assert.match(searchQuery, /\(cat:cs\.AI OR cat:cs\.SE\)/);
  assert.doesNotMatch(searchQuery, /submittedDate/);
});

test("normalizeArxivId remove a versão e aceita identificadores antigos", function () {
  assert.equal(core.normalizeArxivId("http://arxiv.org/abs/2601.12345v3"), "2601.12345");
  assert.equal(core.normalizeArxivId("https://arxiv.org/pdf/hep-ex/0307015v1"), "hep-ex/0307015");
  assert.equal(core.normalizeArxivId(""), "");
});

test("arxivEntryToWork converte uma entrada Atom para o formato de work", function () {
  const work = core.arxivEntryToWork({
    id: "http://arxiv.org/abs/2601.12345v2",
    title: "Um artigo sobre grafos",
    summary: "Resumo curto sobre grafos.",
    published: "2026-01-02T10:00:00Z",
    authors: ["Ana Silva", "Bruno Souza"],
    categories: ["cs.LG", "cs.AI"],
    primaryCategory: "cs.LG",
    absUrl: "http://arxiv.org/abs/2601.12345v2",
    pdfUrl: "http://arxiv.org/pdf/2601.12345v2",
    doi: "10.1234/exemplo"
  });

  assert.equal(work.id, "https://arxiv.org/abs/2601.12345");
  assert.equal(work.display_name, "Um artigo sobre grafos");
  assert.equal(work.publication_year, 2026);
  assert.equal(work.cited_by_count, 0);
  assert.equal(work.open_access.is_oa, true);
  assert.equal(work.open_access.oa_url, "http://arxiv.org/pdf/2601.12345v2");
  assert.equal(work.authorships.length, 2);
  assert.equal(work.primary_topic.subfield.id, "subfields/1702");
  assert.equal(work.topics.length, 1);
  assert.equal(work.doi, "https://doi.org/10.1234/exemplo");
  assert.equal(core.buildAbstractText(work.abstract_inverted_index), "Resumo curto sobre grafos.");
  assert.equal(core.normalizeText(work.primary_location.source.display_name), "arXiv");
});

test("parseArxivDocument lê entradas e reconhece respostas de erro", function () {
  const entry = fakeArxivEntry({
    id: "http://arxiv.org/abs/2601.12345v1",
    title: "Artigo de teste",
    summary: "Resumo de teste.",
    published: "2026-01-02T10:00:00Z",
    authors: ["Ana Silva"],
    categories: ["cs.AI"],
    primaryCategory: "cs.AI",
    doi: ""
  });
  const parsed = core.parseArxivDocument(fakeArxivDocument([entry], 321));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.data.meta.count, 321);
  assert.equal(parsed.data.results.length, 1);
  assert.equal(parsed.data.results[0].primary_topic.subfield.display_name, "Inteligência Artificial");

  const errorEntry = fakeArxivEntry({
    id: "http://arxiv.org/api/errors#incorrect_id_format",
    title: "Error",
    summary: "incorrect id format",
    published: "",
    authors: [],
    categories: [],
    primaryCategory: "",
    links: [],
    doi: ""
  });
  const failed = core.parseArxivDocument(fakeArxivDocument([errorEntry], 1));
  assert.equal(failed.ok, false);
  assert.equal(failed.error, "incorrect id format");
});

test("getWorkDedupKey prioriza DOI e normaliza acentos no título", function () {
  assert.equal(
    core.getWorkDedupKey({ doi: "https://doi.org/10.1234/AbC", display_name: "Outro título" }),
    "doi:10.1234/abc"
  );
  assert.equal(
    core.getWorkDedupKey({ doi: "", display_name: "Aprendizado Profundo: uma Introdução!" }),
    "title:aprendizado profundo uma introducao"
  );
  assert.equal(
    core.getWorkDedupKey({ doi: "", display_name: "", id: "https://openalex.org/W1" }),
    "id:https://openalex.org/W1"
  );
});

test("sortMergedWorks ordena por data sem alterar o array original", function () {
  const works = [
    { display_name: "B", publication_date: "2024-01-01" },
    { display_name: "C", publication_year: 2025 },
    { display_name: "A", publication_date: "2026-03-05", source: "arxiv" }
  ];
  const sorted = core.sortMergedWorks(works);

  assert.deepEqual(sorted.map(function (work) { return work.display_name; }), ["A", "C", "B"]);
  assert.equal(works[0].display_name, "B");
});

test("mergeWorks remove duplicatas e prioriza o registro do OpenAlex", function () {
  const openAlexWork = {
    id: "https://openalex.org/W1",
    doi: "https://doi.org/10.1/x",
    display_name: "Artigo comum",
    publication_date: "2025-01-01",
    cited_by_count: 12
  };
  const arxivWork = {
    id: "https://arxiv.org/abs/2501.00001",
    doi: "10.1/x",
    display_name: "Artigo comum",
    publication_date: "2025-01-01",
    cited_by_count: 0,
    source: "arxiv"
  };
  const otherArxivWork = {
    id: "https://arxiv.org/abs/2502.00002",
    display_name: "Outro artigo",
    publication_date: "2026-01-01",
    source: "arxiv"
  };
  const seen = new Set();
  const merged = core.mergeWorks([openAlexWork], [arxivWork, otherArxivWork], seen);

  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, "https://arxiv.org/abs/2502.00002");
  assert.equal(merged[1].id, "https://openalex.org/W1");

  const repeated = core.mergeWorks([], [arxivWork], seen);
  assert.equal(repeated.length, 0);
});

test("buildApiUrl aplica filtro de autor por id ou por nome", function () {
  const baseState = {
    query: "",
    subfield: "",
    sort: "publication_date:desc",
    fromYear: "",
    oaOnly: false,
    page: 1
  };
  const byId = new URL(core.buildApiUrl(Object.assign({}, baseState, {
    authorFilter: { id: "https://openalex.org/A123", name: "Ana Silva" }
  }), { apiKey: "", mailto: "" }));
  const byName = new URL(core.buildApiUrl(Object.assign({}, baseState, {
    authorFilter: { id: "", name: "Ana Silva" }
  }), { apiKey: "", mailto: "" }));

  assert.match(byId.searchParams.get("filter"), /authorships\.author\.id:https:\/\/openalex\.org\/A123/);
  assert.match(byName.searchParams.get("filter"), /raw_author_name\.search:Ana Silva/);
});

test("buildArxivUrl usa arxivStart e filtro au", function () {
  const url = core.buildArxivUrl({
    query: "",
    subfield: "1702",
    tab: "recent",
    fromYear: "",
    page: 1,
    arxivStart: 30,
    authorFilter: { id: "", name: "Yann LeCun" }
  }, { proxyUrl: "/api/arxiv" });
  const params = new URL(url, "https://example.com").searchParams;

  assert.equal(params.get("start"), "30");
  assert.match(params.get("search_query"), /au:"Yann LeCun"/);
  assert.match(params.get("search_query"), /cat:cs\.AI/);
});

test("buildAuthorsHtml gera botões clicáveis e escapa o nome do autor", function () {
  const html = core.buildAuthorsHtml([
    { author: { id: "https://openalex.org/A1", display_name: "Ana <Silva>" } },
    { author: { id: "", display_name: "Bruno Souza" } }
  ]);

  assert.match(html, /class="author-link"/);
  assert.match(html, /data-author-id="https:\/\/openalex\.org\/A1"/);
  assert.match(html, /data-author-name="Ana &lt;Silva&gt;"/);
  assert.doesNotMatch(html, /<Silva>/);
  assert.match(html, /data-author-id=""/);
});

test("splitWorksByPublicationState separa publicados, embargo e sem data", function () {
  const works = [
    { display_name: "Com data", publication_date: "2025-01-01" },
    { display_name: "Em embargo", publication_date: String(new Date().getFullYear() + 1) + "-01-01" },
    { display_name: "Sem data", publication_year: null }
  ];
  const split = core.splitWorksByPublicationState(works);

  assert.equal(split.published.length, 1);
  assert.equal(split.embargo.length, 1);
  assert.equal(split.unpublished.length, 1);
  assert.equal(split.published[0].display_name, "Com data");
  assert.equal(split.embargo[0].display_name, "Em embargo");
  assert.equal(split.unpublished[0].display_name, "Sem data");
  assert.equal(works[0].display_name, "Com data");
});

test("buildWorksHtmlWithStateSplit coloca embargo e sem data em seções separadas", function () {
  const works = [
    { display_name: "Com data", publication_date: "2025-01-01", id: "https://openalex.org/W1" },
    { display_name: "Em embargo", publication_date: String(new Date().getFullYear() + 1) + "-01-01", id: "https://openalex.org/W2" },
    { display_name: "Sem data", id: "https://arxiv.org/abs/2611.00001" }
  ];
  const html = core.buildWorksHtmlWithStateSplit(works, 0);

  assert.ok(html.indexOf("Com data") >= 0);
  assert.ok(html.indexOf("Em embargo") >= 0);
  assert.ok(html.indexOf("Sem data de publicação") >= 0);
  assert.ok(html.indexOf("publication-section") >= 0);
  assert.ok(html.indexOf("Com data") < html.indexOf("Em embargo"));
  assert.ok(html.indexOf("Em embargo") < html.indexOf("Sem data de publicação"));
});

test("filterPublishedWorks mantém apenas artigos com data de publicação até hoje", function () {
  const year = new Date().getFullYear();
  const works = [
    { display_name: "Publicado", publication_date: year + "-01-01" },
    { display_name: "Em embargo", publication_date: String(year + 1) + "-01-01" },
    { display_name: "Sem data", publication_year: null }
  ];
  const published = core.filterPublishedWorks(works);

  assert.equal(published.length, 1);
  assert.equal(published[0].display_name, "Publicado");
});

test("buildApiUrl limita a data por aba: publicados nas abas normais, futuros no embargo", function () {
  const baseState = {
    query: "",
    subfield: "",
    sort: "publication_date:desc",
    fromYear: "",
    oaOnly: false,
    page: 1
  };
  const today = new Date();
  const pad = function (value) { return String(value).padStart(2, "0"); };
  const todayText = today.getFullYear() + "-" + pad(today.getMonth() + 1) + "-" + pad(today.getDate());
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowText = tomorrow.getFullYear() + "-" + pad(tomorrow.getMonth() + 1) + "-" + pad(tomorrow.getDate());

  const recent = new URL(core.buildApiUrl(Object.assign({}, baseState, { tab: "recent" }), { apiKey: "", mailto: "" }));
  const forYou = new URL(core.buildApiUrl(Object.assign({}, baseState, { tab: "for-you" }), { apiKey: "", mailto: "" }));
  const embargo = new URL(core.buildApiUrl(Object.assign({}, baseState, { tab: "embargo" }), { apiKey: "", mailto: "" }));

  assert.match(recent.searchParams.get("filter"), new RegExp("to_publication_date:" + todayText));
  assert.match(forYou.searchParams.get("filter"), new RegExp("to_publication_date:" + todayText));
  assert.match(embargo.searchParams.get("filter"), new RegExp("from_publication_date:" + tomorrowText));
  assert.equal(core.getSortForTab("embargo", ""), "publication_date:desc");
});

test("mergeWorkGroups mescla N fontes e deduplica por DOI", function () {
  const a = { id: "https://openalex.org/W1", doi: "https://doi.org/10.1/a", display_name: "A", publication_date: "2024-01-01" };
  const b = { id: "https://example.com/b", doi: "https://doi.org/10.1/b", display_name: "B", publication_date: "2023-01-01" };
  const c = { id: "https://example.com/c", doi: "https://doi.org/10.1/a", display_name: "A duplicado", publication_date: "2024-01-01" };
  const seen = new Set();

  const merged = core.mergeWorkGroups([[a], [b], [c]], seen);

  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, "https://openalex.org/W1");
  assert.equal(merged[1].id, "https://example.com/b");
});

test("buildAbstractText aceita resumo em texto simples", function () {
  const text = core.buildAbstractText("  Um resumo simples.  ");
  assert.equal(text, "Um resumo simples.");
});
