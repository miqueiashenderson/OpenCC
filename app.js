const API_BASE = "https://api.openalex.org/works";
const CS_FIELD_ID = 17;
const PER_PAGE = 10;
const MIN_YEAR = 1900;
const MAX_PAGINATION_RESULTS = 10000;
const REQUEST_TIMEOUT_MS = 15000;
const SEARCH_DEBOUNCE_MS = 450;
const CACHE_LIMIT = 30;
const OPENALEX_MAILTO = "";
const ARXIV_DEFAULT_PROXY = "/api/arxiv";
const ARXIV_PER_PAGE = 10;
const ARXIV_CATEGORY_ALL = "cs.*";
const MERGED_MAX_ROUNDS = 4;

const ATOM_NS = "http://www.w3.org/2005/Atom";
const OPENSEARCH_NS = "http://a9.com/-/spec/opensearch/1.1/";
const ARXIV_NS = "http://arxiv.org/schemas/atom";

const ARXIV_SUBFIELD_CATEGORIES = {
  "1702": "cs.AI",
  "1703": "cs.CC",
  "1704": "cs.GR",
  "1705": "cs.NI",
  "1706": "cs.CY",
  "1707": "cs.CV",
  "1708": "cs.AR",
  "1709": "cs.HC",
  "1710": "cs.DB",
  "1711": "cs.SD",
  "1712": "cs.SE"
};

const ARXIV_CATEGORY_SUBFIELDS = {
  "cs.AI": "1702",
  "cs.AR": "1708",
  "cs.CC": "1703",
  "cs.CV": "1707",
  "cs.CY": "1706",
  "cs.DB": "1710",
  "cs.GR": "1704",
  "cs.HC": "1709",
  "cs.LG": "1702",
  "cs.NI": "1705",
  "cs.SD": "1711",
  "cs.SE": "1712"
};

const FEED_TABS = ["for-you", "recent", "embargo", "saved"];

const STORAGE_KEYS = {
  saved: "opencsarticles.saved.works.v1",
  read: "opencsarticles.read.ids.v1",
  preferences: "opencsarticles.preferences.v1",
  theme: "opencsarticles.theme.v1",
  sources: "opencsarticles.sources.v1"
};

const THEME_COLORS = {
  light: "#f4f2ec",
  dark: "#111714"
};

const SUBFIELD_NAMES = {
  "1702": "Inteligência Artificial",
  "1703": "Teoria Computacional e Matemática",
  "1704": "Computação Gráfica e CAD",
  "1705": "Redes e Comunicações",
  "1706": "Aplicações em Ciência da Computação",
  "1707": "Visão Computacional e Reconhecimento de Padrões",
  "1708": "Hardware e Arquitetura",
  "1709": "Interação Humano-Computador",
  "1710": "Sistemas de Informação",
  "1711": "Processamento de Sinais",
  "1712": "Engenharia de Software"
};

const COVER_TONE_COUNT = 6;

const COVER_STOPWORDS = [
  "a", "à", "às", "an", "and", "ao", "aos", "are", "as", "at", "be", "by",
  "com", "da", "das", "de", "do", "dos", "e", "em", "entre", "for", "from",
  "in", "is", "na", "nas", "no", "nos", "o", "of", "on", "or", "os", "ou",
  "para", "por", "sobre", "the", "to", "um", "uma", "using", "via", "with"
];

const OG_IMAGE_CACHE_LIMIT = 60;

const appState = {
  activeTab: "for-you",
  lastRequestId: 0,
  debounceTimerId: null,
  activeController: null,
  isLoading: false,
  hasCompletedSearch: false,
  nextCursor: "",
  nextPage: 0,
  pendingRetry: "",
  mergedBuffer: [],
  mergedSeen: new Set(),
  sourceStates: {},
  authorFilter: { id: "", name: "" },
  feedWorks: [],
  worksById: new Map(),
  savedWorks: new Map(),
  readIds: new Set(),
  preferredSubfields: [],
  enabledSources: {
    openalex: true,
    arxiv: true
  },
  sourceCooldownUntil: {},
  cache: new Map(),
  loadMoreObserver: null,
  ogObserver: null,
  ogImageByWorkId: new Map(),
  ogPending: new Set(),
  lastActionKey: "",
  lastActionTime: 0,
  toastTimerId: null,
  userId: "",
  userEmail: "",
  authMode: "login",
  authStep: "form",
  authAnchor: null,
  accountAnchor: null,
  authSelectedSubfields: [],
  authPendingConfirmation: false,
  authListenerAttached: false,
  supabaseClient: null
};

let cachedElements = null;

function getElements() {
  if (cachedElements === null) {
    cachedElements = {
      form: document.getElementById("search-form"),
      queryInput: document.getElementById("query-input"),
      subfieldSelect: document.getElementById("subfield-select"),
      fromYearInput: document.getElementById("from-year-input"),
      fromYearError: document.getElementById("from-year-error"),
      oaOnlyInput: document.getElementById("oa-only"),
      brOnlyInput: document.getElementById("br-only"),
      institutionInput: document.getElementById("institution-input"),
      searchBtn: document.getElementById("search-btn"),
      clearBtn: document.getElementById("clear-btn"),
      feedTabs: document.querySelectorAll(".feed-tab"),
      embargoTab: document.querySelector('[data-feed-tab="embargo"]'),
      authorFilterBar: document.getElementById("author-filter-bar"),
      authorFilterName: document.getElementById("author-filter-name"),
      clearAuthorFilterBtn: document.getElementById("clear-author-filter-btn"),
      savedTools: document.getElementById("saved-tools"),
      exportSavedBtn: document.getElementById("export-saved-btn"),
      importSavedInput: document.getElementById("import-saved-input"),
      preferencesPanel: document.getElementById("preferences-panel"),
      preferencesStatus: document.getElementById("preferences-status"),
      preferenceChips: document.getElementById("preference-chips"),
      clearPreferencesBtn: document.getElementById("clear-preferences-btn"),
      sourceChips: document.getElementById("source-chips"),
      resultsSection: document.getElementById("results-section"),
      resultsTitle: document.getElementById("results-title"),
      resultsMeta: document.getElementById("results-meta"),
      statusBanner: document.getElementById("status-banner"),
      resultsList: document.getElementById("results-list"),
      loadMoreBar: document.getElementById("load-more-bar"),
      loadMoreBtn: document.getElementById("load-more-btn"),
      feedSentinel: document.getElementById("feed-sentinel"),
      feedEnd: document.getElementById("feed-end"),
      toast: document.getElementById("toast"),
      themeColorMeta: document.getElementById("theme-color"),
      themeToggle: document.getElementById("theme-toggle"),
      accountBar: document.getElementById("account-bar"),
      accountGuest: document.getElementById("account-guest"),
      accountUser: document.getElementById("account-user"),
      accountEmail: document.getElementById("account-email"),
      accountTrigger: document.getElementById("account-trigger"),
      guestTopicsBtn: document.getElementById("guest-topics-btn"),
      accountDialog: document.getElementById("account-dialog"),
      accountDialogKicker: document.getElementById("account-dialog-kicker"),
      accountClose: document.getElementById("account-close"),
      accountDoneBtn: document.getElementById("account-done-btn"),
      accountSyncNote: document.getElementById("account-sync-note"),
      loginBtn: document.getElementById("login-btn"),
      signupBtn: document.getElementById("signup-btn"),
      logoutBtn: document.getElementById("logout-btn"),
      authDialog: document.getElementById("auth-dialog"),
      authForm: document.getElementById("auth-form"),
      authTitle: document.getElementById("auth-title"),
      authDescription: document.getElementById("auth-description"),
      authEmail: document.getElementById("auth-email"),
      authPassword: document.getElementById("auth-password"),
      authMessage: document.getElementById("auth-message"),
      authSubmit: document.getElementById("auth-submit"),
      authCancel: document.getElementById("auth-cancel"),
      authCredentials: document.getElementById("auth-credentials"),
      authOnboarding: document.getElementById("auth-onboarding"),
      authActions: document.getElementById("auth-actions"),
      authOnboardingActions: document.getElementById("auth-onboarding-actions"),
      authOnboardingDone: document.getElementById("auth-onboarding-done"),
      authSwitch: document.getElementById("auth-switch"),
      authSwitchMode: document.getElementById("auth-switch-mode"),
      authSwitchText: document.getElementById("auth-switch-text"),
      authTopicChips: document.getElementById("auth-topic-chips"),
      hintChips: document.querySelectorAll(".hint-chip")
    };
  }
  return cachedElements;
}

function escapeHtml(value) {
  let result = "";

  if (value !== null && value !== undefined) {
    result = String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  return result;
}

function formatNumber(value) {
  let result = "0";

  if (typeof value === "number" && Number.isFinite(value)) {
    result = value.toLocaleString("pt-BR");
  }

  return result;
}

function normalizeText(value) {
  let result = "";

  if (value !== null && value !== undefined) {
    result = String(value).trim();
  }

  return result;
}

function sanitizeUrl(value) {
  let result = "";
  const text = normalizeText(value);

  if (text !== "") {
    try {
      const parsed = new URL(text);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        result = parsed.href;
      }
    } catch (error) {
      result = "";
    }
  }

  return result;
}

function parseFromYear(value) {
  let result = "";
  const text = normalizeText(value);
  const currentYear = new Date().getFullYear();

  if (/^\d{4}$/.test(text) === true) {
    const year = Number(text);
    if (year >= MIN_YEAR && year <= currentYear) {
      result = String(year);
    }
  }

  return result;
}

function validateFromYear(value) {
  let result = {
    isValid: true,
    year: "",
    message: ""
  };
  const text = normalizeText(value);

  if (text !== "") {
    const year = parseFromYear(text);
    if (year === "") {
      const currentYear = new Date().getFullYear();
      result = {
        isValid: false,
        year: "",
        message: "Informe um ano entre " + String(MIN_YEAR) + " e " + String(currentYear) + "."
      };
    } else {
      result = {
        isValid: true,
        year: year,
        message: ""
      };
    }
  }

  return result;
}

function getSortForTab(tab, query) {
  let result = "cited_by_count:desc";

  if (tab === "recent" || tab === "embargo") {
    result = "publication_date:desc";
  } else if (tab === "for-you") {
    if (query !== "") {
      result = "relevance_score:desc";
    } else {
      result = "publication_date:desc";
    }
  }

  return result;
}

function getArxivSort(tab, query) {
  let sortBy = "submittedDate";
  let sortOrder = "descending";

  if (tab === "for-you" && query !== "") {
    sortBy = "relevance";
  }

  return { sortBy: sortBy, sortOrder: sortOrder };
}

function readFormState(cursorValue, pageValue) {
  const elements = getElements();
  const yearValidation = validateFromYear(elements.fromYearInput.value);
  const query = normalizeText(elements.queryInput.value);
  let page = 1;

  if (typeof pageValue === "number" && pageValue > 0) {
    page = pageValue;
  }

  const state = {
    query: query,
    subfield: elements.subfieldSelect.value,
    sort: getSortForTab(appState.activeTab, query),
    fromYear: yearValidation.year,
    oaOnly: elements.oaOnlyInput.checked,
    brOnly: elements.brOnlyInput.checked === true,
    institution: normalizeText(elements.institutionInput.value),
    page: page,
    cursor: cursorValue,
    tab: appState.activeTab,
    authorFilter: appState.authorFilter,
    preferredSubfields: []
  };

  if (appState.activeTab === "for-you") {
    state.preferredSubfields = appState.preferredSubfields.slice();
  }

  return state;
}

function getOpenAlexConfig() {
  let apiKey = "";
  let mailto = OPENALEX_MAILTO;

  if (typeof window !== "undefined" && window.OPENCSARTICLES_OPENALEX !== undefined && window.OPENCSARTICLES_OPENALEX !== null) {
    if (typeof window.OPENCSARTICLES_OPENALEX.apiKey === "string") {
      apiKey = window.OPENCSARTICLES_OPENALEX.apiKey.trim();
    }
    if (typeof window.OPENCSARTICLES_OPENALEX.mailto === "string" && window.OPENCSARTICLES_OPENALEX.mailto.trim() !== "") {
      mailto = window.OPENCSARTICLES_OPENALEX.mailto.trim();
    }
  }

  return {
    apiKey: apiKey,
    mailto: mailto
  };
}

function hasOpenAlexApiKey() {
  const config = getOpenAlexConfig();
  let hasKey = false;

  if (config.apiKey !== "") {
    hasKey = true;
  }

  return hasKey;
}

function isSourceEnabled(sourceId, fallback) {
  let result = fallback;

  if (appState !== undefined && appState.enabledSources !== null && appState.enabledSources !== undefined) {
    if (typeof appState.enabledSources[sourceId] === "boolean") {
      result = appState.enabledSources[sourceId];
    }
  }

  return result;
}

function getArxivConfig() {
  let proxyUrl = ARXIV_DEFAULT_PROXY;
  let enabled = true;

  if (typeof window !== "undefined" && window.OPENCSARTICLES_ARXIV !== undefined && window.OPENCSARTICLES_ARXIV !== null) {
    if (typeof window.OPENCSARTICLES_ARXIV.proxyUrl === "string" && window.OPENCSARTICLES_ARXIV.proxyUrl.trim() !== "") {
      proxyUrl = window.OPENCSARTICLES_ARXIV.proxyUrl.trim();
    }
    if (typeof window.OPENCSARTICLES_ARXIV.enabled === false) {
      enabled = false;
    }
  }

  enabled = isSourceEnabled("arxiv", enabled);
  return { proxyUrl: proxyUrl, enabled: enabled };
}





function buildApiUrl(formState, openAlexConfig) {
  const params = new URLSearchParams();
  const filters = [];
  let sortValue = formState.sort;
  let url = "";
  let config = openAlexConfig;

  if (config === undefined || config === null) {
    config = getOpenAlexConfig();
  }

  if (formState.subfield !== "") {
    filters.push("primary_topic.subfield.id:subfields/" + formState.subfield);
  } else {
    let preferredSubfields = [];
    if (Array.isArray(formState.preferredSubfields) === true) {
      preferredSubfields = formState.preferredSubfields;
    }
    if (preferredSubfields.length > 0) {
      const parts = [];
      let index = 0;
      while (index < preferredSubfields.length) {
        parts.push("subfields/" + preferredSubfields[index]);
        index = index + 1;
      }
      filters.push("primary_topic.subfield.id:" + parts.join("|"));
    } else {
      filters.push("primary_topic.field.id:" + CS_FIELD_ID);
    }
  }

  if (formState.fromYear !== "") {
    filters.push("from_publication_date:" + formState.fromYear + "-01-01");
  }

  if (formState.oaOnly === true) {
    filters.push("open_access.is_oa:true");
  }

  if (formState.brOnly === true) {
    filters.push("authorships.countries:br");
  }

  if (normalizeText(formState.institution) !== "") {
    const institutionQuery = normalizeText(formState.institution).replace(/,/g, " ").replace(/\s+/g, " ").trim();
    if (institutionQuery !== "") {
      filters.push("raw_affiliation_strings.search:" + institutionQuery);
    }
  }

  if (formState.tab === "embargo") {
    filters.push("from_publication_date:" + getTomorrowText());
  } else if (formState.tab === "recent" || formState.tab === "for-you") {
    filters.push("to_publication_date:" + getTodayText());
  }

  if (formState.authorFilter !== null && formState.authorFilter !== undefined) {
    const authorId = normalizeText(formState.authorFilter.id);
    const authorName = normalizeText(formState.authorFilter.name);

    if (authorId !== "") {
      filters.push("authorships.author.id:" + authorId);
    } else if (authorName !== "") {
      filters.push("raw_author_name.search:" + authorName);
    }
  }

  params.set("filter", filters.join(","));

  if (formState.query !== "") {
    params.set("search", formState.query);
  }

  if (formState.query === "" && sortValue === "relevance_score:desc") {
    sortValue = "cited_by_count:desc";
  }

  params.set("sort", sortValue);
  params.set("per-page", String(PER_PAGE));
  if (formState.cursor !== undefined && formState.cursor !== null) {
    params.set("cursor", String(formState.cursor));
  } else {
    params.set("page", String(formState.page));
  }
  params.set("select", [
    "id",
    "display_name",
    "publication_year",
    "publication_date",
    "cited_by_count",
    "open_access",
    "primary_location",
    "best_oa_location",
    "authorships",
    "primary_topic",
    "topics",
    "doi",
    "type",
    "abstract_inverted_index"
  ].join(","));

  if (config.mailto !== "") {
    params.set("mailto", config.mailto);
  }

  if (config.apiKey !== "") {
    params.set("api_key", config.apiKey);
  }

  url = API_BASE + "?" + params.toString();
  return url;
}

function buildArxivCategoryExpression(formState) {
  let result = "cat:" + ARXIV_CATEGORY_ALL;

  if (formState.subfield !== "" && ARXIV_SUBFIELD_CATEGORIES[formState.subfield] !== undefined) {
    result = "cat:" + ARXIV_SUBFIELD_CATEGORIES[formState.subfield];
  } else if (Array.isArray(formState.preferredSubfields) === true && formState.preferredSubfields.length > 0) {
    const categories = [];
    let index = 0;
    while (index < formState.preferredSubfields.length && categories.length < 5) {
      const category = ARXIV_SUBFIELD_CATEGORIES[formState.preferredSubfields[index]];
      if (category !== undefined && categories.includes(category) === false) {
        categories.push(category);
      }
      index = index + 1;
    }

    if (categories.length > 0) {
      const terms = [];
      let termIndex = 0;
      while (termIndex < categories.length) {
        terms.push("cat:" + categories[termIndex]);
        termIndex = termIndex + 1;
      }
      result = "(" + terms.join(" OR ") + ")";
    }
  }

  return result;
}

function buildArxivDateExpression(fromYear) {
  let result = "";
  const year = normalizeText(fromYear);

  if (/^\d{4}$/.test(year) === true) {
    const currentYear = new Date().getFullYear();
    let endYear = currentYear;

    if (Number(year) > currentYear) {
      endYear = Number(year);
    }

    result = "submittedDate:[" + year + "01010000 TO " + String(endYear) + "12312359]";
  }

  return result;
}

function buildArxivUrl(formState, arxivConfig) {
  let config = arxivConfig;
  const params = new URLSearchParams();
  const parts = [buildArxivCategoryExpression(formState)];
  const query = normalizeText(formState.query).replace(/["\\]/g, " ").replace(/\s+/g, " ").trim();
  const sort = getArxivSort(formState.tab, query);
  let start = 0;

  if (config === undefined || config === null) {
    config = getArxivConfig();
  }
  if (typeof formState.arxivStart === "number" && formState.arxivStart >= 0) {
    start = formState.arxivStart;
  } else {
    if (typeof formState.page === "number" && formState.page > 0) {
      start = (formState.page - 1) * ARXIV_PER_PAGE;
    }
  }

  if (query !== "") {
    parts.push('all:"' + query + '"');
  }

  if (formState.authorFilter !== null && formState.authorFilter !== undefined) {
    const authorName = normalizeText(formState.authorFilter.name).replace(/["\\]/g, " ").replace(/\s+/g, " ").trim();
    if (authorName !== "") {
      parts.push('au:"' + authorName + '"');
    }
  }

  const dateExpression = buildArxivDateExpression(formState.fromYear);
  if (dateExpression !== "") {
    parts.push(dateExpression);
  }

  params.set("search_query", parts.join(" AND "));
  params.set("start", String(start));
  params.set("max_results", String(ARXIV_PER_PAGE));
  params.set("sortBy", sort.sortBy);
  params.set("sortOrder", sort.sortOrder);

  return config.proxyUrl + "?" + params.toString();
}

function getNextPage(currentPage, totalCount, worksCount) {
  let nextPage = 0;
  const limit = Math.min(totalCount, MAX_PAGINATION_RESULTS);

  if (currentPage > 0 && worksCount > 0 && currentPage * PER_PAGE < limit) {
    nextPage = currentPage + 1;
  }

  return nextPage;
}

function getWorkDedupKey(work) {
  let result = "";

  if (work !== null && work !== undefined) {
    let doi = normalizeText(work.doi).toLowerCase();
    doi = doi.replace(/^https?:\/\/(dx\.)?doi\.org\//, "").trim();

    if (doi !== "") {
      result = "doi:" + doi;
    } else {
      let title = normalizeText(work.display_name).toLowerCase();
      title = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      title = title.replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ").trim();
      if (title !== "") {
        result = "title:" + title;
      } else {
        result = "id:" + normalizeText(work.id);
      }
    }
  }

  return result;
}

function getWorkSortDate(work) {
  let result = "";

  if (work !== null && work !== undefined) {
    const date = normalizeText(work.publication_date);
    if (/^\d{4}-\d{2}-\d{2}/.test(date) === true) {
      result = date.slice(0, 10);
    } else if (typeof work.publication_year === "number") {
      result = String(work.publication_year) + "-01-01";
    }
  }

  return result;
}

function sortMergedWorks(works) {
  const result = works.slice();

  result.sort(function (first, second) {
    const firstDate = getWorkSortDate(first);
    const secondDate = getWorkSortDate(second);
    let order = 0;

    if (firstDate > secondDate) {
      order = -1;
    } else if (firstDate < secondDate) {
      order = 1;
    } else {
      const firstTitle = normalizeText(first.display_name).toLowerCase();
      const secondTitle = normalizeText(second.display_name).toLowerCase();
      if (firstTitle < secondTitle) {
        order = -1;
      } else if (firstTitle > secondTitle) {
        order = 1;
      }
    }

    return order;
  });

  return result;
}

function appendMergedWorks(target, works, seen) {
  let index = 0;

  while (index < works.length) {
    const work = works[index];
    const key = getWorkDedupKey(work);

    if (seen.has(key) === false) {
      seen.add(key);
      target.push(work);
    }

    index = index + 1;
  }

  return target;
}

function mergeWorkGroups(workGroups, seen) {
  const result = [];
  let groupIndex = 0;

  while (groupIndex < workGroups.length) {
    appendMergedWorks(result, workGroups[groupIndex], seen);
    groupIndex = groupIndex + 1;
  }

  return sortMergedWorks(result);
}

function mergeWorks(openAlexWorks, arxivWorks, seen) {
  return mergeWorkGroups([openAlexWorks, arxivWorks], seen);
}

function createSourceState() {
  return {
    cursor: "",
    page: 1,
    offset: 0,
    exhausted: false,
    total: 0
  };
}

function getSourceState(sourceId) {
  let state = appState.sourceStates[sourceId];

  if (state === undefined || state === null) {
    state = createSourceState();
    appState.sourceStates[sourceId] = state;
  }

  return state;
}

function resetMergedState() {
  appState.mergedBuffer = [];
  appState.mergedSeen = new Set();
  appState.sourceStates = {};
}

function hasUnfetchedSource() {
  let result = false;
  const sources = getEnabledSources();
  let index = 0;

  while (index < sources.length && result === false) {
    const state = getSourceState(sources[index].id);
    if (state.exhausted === false) {
      result = true;
    }
    index = index + 1;
  }

  return result;
}

function getMergedTotal() {
  let result = 0;
  const sources = getEnabledSources();
  let index = 0;

  while (index < sources.length) {
    const state = getSourceState(sources[index].id);
    if (Number.isFinite(state.total) === true) {
      result = result + state.total;
    }
    index = index + 1;
  }

  return result;
}

function addMergedWorksFromGroups(workGroups) {
  appState.mergedBuffer = mergeWorkGroups(workGroups, appState.mergedSeen);
}

function takeMergedWorks(count) {
  const result = appState.mergedBuffer.slice(0, count);
  appState.mergedBuffer = appState.mergedBuffer.slice(count);
  return result;
}

function getWorkLink(work) {
  let result = "";

  if (work.doi !== null && work.doi !== undefined && work.doi !== "") {
    result = work.doi;
  } else {
    if (work.primary_location !== null && work.primary_location !== undefined && work.primary_location.landing_page_url) {
      result = work.primary_location.landing_page_url;
    } else {
      result = work.id;
    }
  }

  return result;
}

function getOaInfo(work) {
  const info = {
    isOpen: false,
    label: "Acesso fechado",
    url: ""
  };

  if (work.open_access !== null && work.open_access !== undefined) {
    if (work.open_access.is_oa === true) {
      info.isOpen = true;
      info.label = "Acesso aberto";
      if (work.open_access.oa_url !== null && work.open_access.oa_url !== undefined && work.open_access.oa_url !== "") {
        info.url = sanitizeUrl(work.open_access.oa_url);
      }
    }
  }

  if (info.isOpen === true && info.url === "" && work.best_oa_location !== null && work.best_oa_location !== undefined) {
    if (work.best_oa_location.landing_page_url !== null && work.best_oa_location.landing_page_url !== undefined) {
      info.url = sanitizeUrl(work.best_oa_location.landing_page_url);
    }
    if (info.url === "" && work.best_oa_location.pdf_url !== null && work.best_oa_location.pdf_url !== undefined) {
      info.url = sanitizeUrl(work.best_oa_location.pdf_url);
    }
  }

  return info;
}

function getAuthorIdentity(authorship) {
  let result = { id: "", name: "" };

  if (authorship !== null && authorship !== undefined && authorship.author !== null && authorship.author !== undefined) {
    result.name = normalizeText(authorship.author.display_name);
    result.id = normalizeText(authorship.author.id);
  }

  return result;
}

function buildAuthorsHtml(authorships) {
  let result = "Autores não informados";

  if (Array.isArray(authorships) === true && authorships.length > 0) {
    const links = [];
    const maxAuthors = 4;
    let index = 0;
    let limit = authorships.length;

    if (limit > maxAuthors) {
      limit = maxAuthors;
    }

    while (index < limit) {
      const identity = getAuthorIdentity(authorships[index]);
      if (identity.name !== "") {
        links.push(
          '<button type="button" class="author-link" data-action="author"' +
            ' data-author-id="' + escapeHtml(identity.id) + '"' +
            ' data-author-name="' + escapeHtml(identity.name) + '"' +
            ' aria-label="Ver artigos de ' + escapeHtml(identity.name) + '">' +
            escapeHtml(identity.name) +
          "</button>"
        );
      }
      index = index + 1;
    }

    if (links.length > 0) {
      result = links.join(", ");
      if (authorships.length > maxAuthors) {
        result = result + " +" + String(authorships.length - maxAuthors);
      }
    }
  }

  return result;
}

function formatAuthors(authorships) {
  let result = "Autores não informados";

  if (Array.isArray(authorships) && authorships.length > 0) {
    const names = [];
    const maxAuthors = 4;
    let index = 0;
    let limit = authorships.length;

    if (limit > maxAuthors) {
      limit = maxAuthors;
    }

    while (index < limit) {
      const authorship = authorships[index];
      let name = "";
      if (authorship !== null && authorship !== undefined && authorship.author !== null && authorship.author !== undefined) {
        if (authorship.author.display_name !== null && authorship.author.display_name !== undefined) {
          name = authorship.author.display_name;
        }
      }
      if (name !== "") {
        names.push(name);
      }
      index = index + 1;
    }

    if (names.length > 0) {
      result = names.join(", ");
      if (authorships.length > maxAuthors) {
        const remaining = authorships.length - maxAuthors;
        result = result + " +" + String(remaining);
      }
    }
  }

  return result;
}

function getVenueName(work) {
  let result = "Fonte não informada";

  if (work.primary_location !== null && work.primary_location !== undefined) {
    if (work.primary_location.source !== null && work.primary_location.source !== undefined) {
      if (work.primary_location.source.display_name !== null && work.primary_location.source.display_name !== undefined && work.primary_location.source.display_name !== "") {
        result = work.primary_location.source.display_name;
      }
    }
  }

  return result;
}

function getTopicTags(work) {
  const tags = [];
  let primarySubfieldId = "";

  if (work.primary_topic !== null && work.primary_topic !== undefined) {
    if (work.primary_topic.subfield !== null && work.primary_topic.subfield !== undefined) {
      if (work.primary_topic.subfield.display_name !== null && work.primary_topic.subfield.display_name !== undefined) {
        tags.push({
          label: work.primary_topic.subfield.display_name,
          kind: "subfield"
        });
        if (work.primary_topic.subfield.id !== null && work.primary_topic.subfield.id !== undefined) {
          primarySubfieldId = work.primary_topic.subfield.id;
        }
      }
    }
  }

  if (Array.isArray(work.topics) === true) {
    let index = 0;
    const maxTopics = 2;
    let added = 0;
    while (index < work.topics.length && added < maxTopics) {
      const topic = work.topics[index];
      let topicLabel = "";
      let topicSubfieldId = "";
      let shouldAdd = false;

      if (topic !== null && topic !== undefined) {
        if (topic.display_name !== null && topic.display_name !== undefined) {
          topicLabel = topic.display_name;
        }
        if (topic.subfield !== null && topic.subfield !== undefined && topic.subfield.id !== null && topic.subfield.id !== undefined) {
          topicSubfieldId = topic.subfield.id;
        }
      }

      if (topicLabel !== "") {
        if (topicSubfieldId !== primarySubfieldId) {
          shouldAdd = true;
        } else {
          if (tags.length === 0) {
            shouldAdd = true;
          }
        }
      }

      if (shouldAdd === true) {
        let alreadyExists = false;
        let tagIndex = 0;
        while (tagIndex < tags.length && alreadyExists === false) {
          if (tags[tagIndex].label === topicLabel) {
            alreadyExists = true;
          }
          tagIndex = tagIndex + 1;
        }
        if (alreadyExists === false) {
          tags.push({
            label: topicLabel,
            kind: "topic"
          });
          added = added + 1;
        }
      }

      index = index + 1;
    }
  }

  return tags;
}

function buildAbstractText(abstractValue) {
  let result = "";

  if (typeof abstractValue === "string") {
    result = abstractValue.trim();
  } else {
    if (abstractValue !== null && abstractValue !== undefined && typeof abstractValue === "object" && Array.isArray(abstractValue) === false) {
      const words = Object.keys(abstractValue);
      const positionedWords = [];
      let wordIndex = 0;

      while (wordIndex < words.length) {
        const word = words[wordIndex];
        const positions = abstractValue[word];
        if (Array.isArray(positions) === true) {
          let positionIndex = 0;
          while (positionIndex < positions.length) {
            positionedWords.push({
              word: word,
              position: positions[positionIndex]
            });
            positionIndex = positionIndex + 1;
          }
        }
        wordIndex = wordIndex + 1;
      }

      positionedWords.sort(function (first, second) {
        return first.position - second.position;
      });

      if (positionedWords.length > 0) {
        const parts = [];
        let index = 0;
        while (index < positionedWords.length) {
          parts.push(positionedWords[index].word);
          index = index + 1;
        }
        result = parts.join(" ");
      }
    }
  }

  return result;
}

function getSubfieldNumericId(subfieldId) {
  let result = "";
  const text = normalizeText(subfieldId);
  const match = text.match(/(\d+)$/);

  if (match !== null) {
    result = match[1];
  }

  return result;
}

function workMatchesPreferences(work, preferredSubfieldIds) {
  let result = false;

  if (Array.isArray(preferredSubfieldIds) === true && preferredSubfieldIds.length > 0) {
    if (work.primary_topic !== null && work.primary_topic !== undefined && work.primary_topic.subfield !== null && work.primary_topic.subfield !== undefined) {
      const primaryId = getSubfieldNumericId(work.primary_topic.subfield.id);
      if (preferredSubfieldIds.includes(primaryId) === true) {
        result = true;
      }
    }

    if (result === false && Array.isArray(work.topics) === true) {
      let index = 0;
      while (index < work.topics.length && result === false) {
        const topic = work.topics[index];
        if (topic !== null && topic !== undefined && topic.subfield !== null && topic.subfield !== undefined) {
          const topicId = getSubfieldNumericId(topic.subfield.id);
          if (preferredSubfieldIds.includes(topicId) === true) {
            result = true;
          }
        }
        index = index + 1;
      }
    }
  }

  return result;
}

function scoreWork(work, preferredSubfieldIds) {
  let score = 0;
  const currentYear = new Date().getFullYear();
  let year = currentYear;
  let citations = 0;
  let age = 0;

  if (typeof work.publication_year === "number" && Number.isFinite(work.publication_year) === true) {
    year = work.publication_year;
  }
  if (typeof work.cited_by_count === "number" && Number.isFinite(work.cited_by_count) === true) {
    citations = work.cited_by_count;
  }

  age = currentYear - year;
  if (age < 0) {
    age = 0;
  }

  score = score + Math.log10(citations + 1) * 4;
  if (age <= 5) {
    score = score + (5 - age) * 0.8;
  } else if (age <= 10) {
    score = score + (10 - age) * 0.2;
  }

  if (workMatchesPreferences(work, preferredSubfieldIds) === true) {
    score = score + 10;
  }

  if (work.open_access !== null && work.open_access !== undefined && work.open_access.is_oa === true) {
    score = score + 1;
  }

  return score;
}

function sortWorksForYou(works, preferredSubfieldIds) {
  const sorted = works.slice();

  sorted.sort(function (first, second) {
    const secondScore = scoreWork(second, preferredSubfieldIds);
    const firstScore = scoreWork(first, preferredSubfieldIds);
    let difference = secondScore - firstScore;

    if (difference === 0) {
      let secondCitations = 0;
      let firstCitations = 0;
      if (typeof second.cited_by_count === "number") {
        secondCitations = second.cited_by_count;
      }
      if (typeof first.cited_by_count === "number") {
        firstCitations = first.cited_by_count;
      }
      difference = secondCitations - firstCitations;
    }

    return difference;
  });

  return sorted;
}

function safeStorageGet(key) {
  let result = null;

  if (typeof localStorage !== "undefined") {
    try {
      result = localStorage.getItem(key);
    } catch (error) {
      result = null;
    }
  }

  return result;
}

function safeStorageSet(key, value) {
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      // Armazenamento indisponível ou cheio.
    }
  }
}

function normalizeTheme(value) {
  let theme = "light";

  if (value === "dark") {
    theme = "dark";
  }

  return theme;
}

function getStoredTheme() {
  let theme = "";
  const storedTheme = safeStorageGet(STORAGE_KEYS.theme);

  if (storedTheme === "dark" || storedTheme === "light") {
    theme = storedTheme;
  }

  return theme;
}

function resolveInitialTheme() {
  let theme = getStoredTheme();

  if (theme === "") {
    theme = "light";
  }

  return theme;
}

function getThemeLabel(theme) {
  let label = "Ativar modo noturno";

  if (theme === "dark") {
    label = "Ativar modo claro";
  }

  return label;
}

function getThemeColor(theme) {
  let color = THEME_COLORS.light;

  if (theme === "dark") {
    color = THEME_COLORS.dark;
  }

  return color;
}

function applyTheme(theme) {
  const normalizedTheme = normalizeTheme(theme);
  const elements = getElements();
  let pressed = "false";

  document.documentElement.setAttribute("data-theme", normalizedTheme);

  if (elements.themeToggle !== null) {
    if (normalizedTheme === "dark") {
      pressed = "true";
    }
    const label = getThemeLabel(normalizedTheme);
    elements.themeToggle.setAttribute("aria-pressed", pressed);
    elements.themeToggle.setAttribute("aria-label", label);
    elements.themeToggle.setAttribute("title", label);
  }

  if (elements.themeColorMeta !== null) {
    elements.themeColorMeta.setAttribute("content", getThemeColor(normalizedTheme));
  }
}

function handleThemeToggle() {
  let nextTheme = "dark";
  let message = "Modo noturno ativado.";

  if (document.documentElement.getAttribute("data-theme") === "dark") {
    nextTheme = "light";
    message = "Modo claro ativado.";
  }

  safeStorageSet(STORAGE_KEYS.theme, nextTheme);
  applyTheme(nextTheme);
  showToast(message);
}

function loadLocalState() {
  const savedRaw = safeStorageGet(STORAGE_KEYS.saved);
  const readRaw = safeStorageGet(STORAGE_KEYS.read);
  const preferencesRaw = safeStorageGet(STORAGE_KEYS.preferences);

  if (savedRaw !== null) {
    try {
      const parsed = JSON.parse(savedRaw);
      if (Array.isArray(parsed) === true) {
        let index = 0;
        while (index < parsed.length) {
          const work = parsed[index];
          let workId = "";
          if (work !== null && work !== undefined && typeof work === "object") {
            workId = normalizeText(work.id);
          }
          if (workId !== "") {
            appState.savedWorks.set(workId, work);
          }
          index = index + 1;
        }
      }
    } catch (error) {
      // Dados antigos inválidos são ignorados.
    }
  }

  if (readRaw !== null) {
    try {
      const parsedRead = JSON.parse(readRaw);
      if (Array.isArray(parsedRead) === true) {
        let index = 0;
        while (index < parsedRead.length) {
          const workId = normalizeText(parsedRead[index]);
          if (workId !== "") {
            appState.readIds.add(workId);
          }
          index = index + 1;
        }
      }
    } catch (error) {
      // Dados antigos inválidos são ignorados.
    }
  }

  if (preferencesRaw !== null) {
    try {
      const parsedPreferences = JSON.parse(preferencesRaw);
      if (Array.isArray(parsedPreferences) === true) {
        let index = 0;
        while (index < parsedPreferences.length) {
          const subfieldId = normalizeText(parsedPreferences[index]);
          if (SUBFIELD_NAMES[subfieldId] !== undefined && appState.preferredSubfields.includes(subfieldId) === false) {
            appState.preferredSubfields.push(subfieldId);
          }
          index = index + 1;
        }
      }
    } catch (error) {
      // Dados antigos inválidos são ignorados.
    }
  }
}

function loadSourcePreferences() {
  let result = appState.enabledSources;

  if (typeof localStorage !== "undefined") {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.sources);
      if (typeof raw === "string" && raw !== "") {
        const parsed = JSON.parse(raw);
        if (parsed !== null && parsed !== undefined && typeof parsed === "object") {
          const keys = Object.keys(result);
          let index = 0;
          while (index < keys.length) {
            const key = keys[index];
            if (typeof parsed[key] === "boolean") {
              result[key] = parsed[key];
            }
            index = index + 1;
          }
        }
      }
    } catch (error) {
      result = appState.enabledSources;
    }
  }

  appState.enabledSources = result;
  return result;
}

function persistSourcePreferences() {
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEYS.sources, JSON.stringify(appState.enabledSources));
    } catch (error) {
      // Sem persistência local.
    }
  }
}

function syncSourceToggles() {
  const elements = getElements();
  if (elements.sourceChips !== undefined && elements.sourceChips !== null) {
    const inputs = elements.sourceChips.querySelectorAll("[data-source-toggle]");
    let index = 0;
    while (index < inputs.length) {
      const input = inputs[index];
      const sourceId = normalizeText(input.getAttribute("data-source-toggle"));
      if (sourceId !== "" && typeof appState.enabledSources[sourceId] === "boolean") {
        input.checked = appState.enabledSources[sourceId];
      }
      index = index + 1;
    }
  }
}

function handleSourceToggle(event) {
  const target = event.target;
  let sourceId = "";

  if (target !== null && target !== undefined) {
    sourceId = normalizeText(target.getAttribute("data-source-toggle"));
  }

  if (sourceId !== "" && Object.prototype.hasOwnProperty.call(appState.enabledSources, sourceId)) {
    appState.enabledSources[sourceId] = target.checked === true;
    persistSourcePreferences();
    if (appState.activeTab !== "saved") {
      triggerSearchNow();
    }
  }
}

function bindSourceToggles() {
  const elements = getElements();
  if (elements.sourceChips !== undefined && elements.sourceChips !== null) {
    elements.sourceChips.addEventListener("change", handleSourceToggle);
  }
}

function persistSavedWorks() {
  safeStorageSet(STORAGE_KEYS.saved, JSON.stringify(Array.from(appState.savedWorks.values())));
}

function persistReadIds() {
  safeStorageSet(STORAGE_KEYS.read, JSON.stringify(Array.from(appState.readIds.values())));
}

function persistPreferences() {
  safeStorageSet(STORAGE_KEYS.preferences, JSON.stringify(appState.preferredSubfields));
}

function buildPreferencesRow(userId, preferredSubfields, activeTab, openAccessOnly, fromYearValue) {
  let defaultTab = activeTab;
  let fromYear = null;
  const subfields = [];
  const parsedYear = parseFromYear(fromYearValue);

  if (defaultTab === "saved" || FEED_TABS.includes(defaultTab) === false) {
    defaultTab = "for-you";
  }
  if (parsedYear !== "") {
    fromYear = Number(parsedYear);
  }
  if (Array.isArray(preferredSubfields) === true) {
    let index = 0;
    while (index < preferredSubfields.length) {
      const subfieldId = normalizeText(preferredSubfields[index]);
      if (SUBFIELD_NAMES[subfieldId] !== undefined) {
        subfields.push(subfieldId);
      }
      index = index + 1;
    }
  }

  return {
    user_id: userId,
    preferred_subfields: subfields,
    default_tab: defaultTab,
    open_access_only: openAccessOnly === true,
    from_year: fromYear,
    updated_at: new Date().toISOString()
  };
}

function initSupabaseClient() {
  let client = null;

  if (typeof window !== "undefined" && window.supabase !== undefined && window.OPENCSARTICLES_SUPABASE !== undefined) {
    const config = window.OPENCSARTICLES_SUPABASE;
    if (config !== null && config !== undefined && typeof config.url === "string" && typeof config.anonKey === "string" && config.url !== "" && config.anonKey !== "") {
      try {
        client = window.supabase.createClient(config.url, config.anonKey);
      } catch (error) {
        client = null;
      }
    }
  }

  return client;
}

function translateAuthError(message) {
  let result = normalizeText(message);
  const text = result.toLowerCase();

  if (text.includes("invalid login credentials") === true) {
    result = "E-mail ou senha inválidos.";
  } else if (text.includes("already registered") === true || text.includes("user already exists") === true) {
    result = "Este e-mail já está cadastrado.";
  } else if (text.includes("password") === true) {
    result = "A senha precisa ter pelo menos 6 caracteres.";
  } else if (text.includes("rate limit") === true || text.includes("too many") === true) {
    result = "Muitas tentativas. Aguarde um pouco e tente novamente.";
  } else if (text.includes("email") === true) {
    result = "E-mail inválido ou não confirmado.";
  }

  return result;
}

function updateAccountUI() {
  const elements = getElements();

  if (appState.supabaseClient !== null) {
    elements.accountBar.hidden = false;
  } else {
    elements.accountBar.hidden = true;
  }

  if (appState.userId !== "") {
    elements.accountGuest.hidden = true;
    elements.accountUser.hidden = false;
    elements.accountEmail.textContent = appState.userEmail;
  } else {
    elements.accountGuest.hidden = false;
    elements.accountUser.hidden = true;
    elements.accountEmail.textContent = "";
  }

  updatePreferencesStatus();
}

function setAuthMessage(message, isError) {
  const elements = getElements();
  let className = "auth-message";

  if (message !== "") {
    if (isError === true) {
      className = "auth-message is-error";
    } else {
      className = "auth-message is-success";
    }
  }

  elements.authMessage.textContent = message;
  elements.authMessage.className = className;
}

function showAuthFormStep() {
  const elements = getElements();
  appState.authStep = "form";
  elements.authCredentials.hidden = false;
  elements.authOnboarding.hidden = true;
  elements.authActions.hidden = false;
  elements.authOnboardingActions.hidden = true;
  elements.authSwitch.hidden = false;
}

function enterAuthOnboarding() {
  const elements = getElements();
  appState.authStep = "onboarding";
  appState.authSelectedSubfields = appState.preferredSubfields.slice();
  elements.authTitle.textContent = "Escolha seus temas";
  elements.authDescription.textContent = "Conta criada! Selecione os assuntos que você quer ver primeiro no feed “Para você”.";
  elements.authCredentials.hidden = true;
  elements.authOnboarding.hidden = false;
  elements.authActions.hidden = true;
  elements.authOnboardingActions.hidden = false;
  elements.authSwitch.hidden = true;
  setAuthMessage("", false);
  renderAuthTopicChips();
  positionAuthDialog();
  const firstChip = elements.authTopicChips.querySelector("[data-auth-subfield]");
  if (firstChip !== null) {
    firstChip.focus();
  }
}

function openAuthDialog(mode, anchor) {
  const elements = getElements();
  appState.authMode = mode;
  if (anchor !== null && anchor !== undefined) {
    appState.authAnchor = anchor;
  }
  setAuthMessage("", false);
  elements.authEmail.value = "";
  elements.authPassword.value = "";
  showAuthFormStep();

  if (mode === "signup") {
    elements.authTitle.textContent = "Criar conta";
    elements.authDescription.textContent = "Crie uma conta para sincronizar preferências, artigos salvos e lidos entre dispositivos.";
    elements.authSubmit.textContent = "Criar conta";
    elements.authPassword.setAttribute("autocomplete", "new-password");
    elements.authSwitchText.textContent = "Já tem uma conta?";
    elements.authSwitchMode.textContent = "Entrar";
  } else {
    elements.authTitle.textContent = "Entrar";
    elements.authDescription.textContent = "Acesse sua conta para sincronizar preferências, artigos salvos e lidos.";
    elements.authSubmit.textContent = "Entrar";
    elements.authPassword.setAttribute("autocomplete", "current-password");
    elements.authSwitchText.textContent = "Ainda não tem conta?";
    elements.authSwitchMode.textContent = "Criar conta";
  }

  if (typeof elements.authDialog.showModal === "function") {
    if (elements.authDialog.open === false) {
      elements.authDialog.showModal();
    }
  } else {
    elements.authDialog.setAttribute("open", "");
  }
  positionAuthDialog();
  elements.authEmail.focus();
}

function closeAuthDialog() {
  const elements = getElements();
  const wasPending = appState.authPendingConfirmation === true;

  if (elements.authDialog.open === true) {
    elements.authDialog.close();
  } else {
    elements.authDialog.removeAttribute("open");
  }
  appState.authAnchor = null;
  appState.authPendingConfirmation = false;
  showAuthFormStep();
  if (wasPending === true) {
    showToast("Cadastro criado. Verifique seu e-mail para confirmar a conta.");
  }
}

function renderAuthTopicChips() {
  const elements = getElements();
  const ids = Object.keys(SUBFIELD_NAMES);
  let html = "";
  let index = 0;

  while (index < ids.length) {
    const subfieldId = ids[index];
    let chipClass = "pref-chip auth-topic-chip";
    let pressed = "false";
    if (appState.authSelectedSubfields.includes(subfieldId) === true) {
      chipClass = "pref-chip auth-topic-chip is-selected";
      pressed = "true";
    }
    html = html +
      '<button type="button" class="' + chipClass + '" data-auth-subfield="' + escapeHtml(subfieldId) + '" aria-pressed="' + pressed + '">' +
        escapeHtml(SUBFIELD_NAMES[subfieldId]) +
      "</button>";
    index = index + 1;
  }

  elements.authTopicChips.innerHTML = html;
}

function toggleAuthTopic(subfieldId) {
  if (subfieldId !== "" && SUBFIELD_NAMES[subfieldId] !== undefined) {
    const index = appState.authSelectedSubfields.indexOf(subfieldId);
    if (index >= 0) {
      appState.authSelectedSubfields.splice(index, 1);
    } else {
      appState.authSelectedSubfields.push(subfieldId);
    }

    const elements = getElements();
    const chips = elements.authTopicChips.querySelectorAll("[data-auth-subfield]");
    let chipIndex = 0;
    while (chipIndex < chips.length) {
      const chip = chips[chipIndex];
      if (chip.getAttribute("data-auth-subfield") === subfieldId) {
        let chipClass = "pref-chip auth-topic-chip";
        let pressed = "false";
        if (appState.authSelectedSubfields.includes(subfieldId) === true) {
          chipClass = "pref-chip auth-topic-chip is-selected";
          pressed = "true";
        }
        chip.className = chipClass;
        chip.setAttribute("aria-pressed", pressed);
      }
      chipIndex = chipIndex + 1;
    }
  }
}

function handleAuthTopicClick(event) {
  const target = event.target;

  if (target !== null && target !== undefined && typeof target.closest === "function") {
    const chip = target.closest("[data-auth-subfield]");
    if (chip !== null) {
      toggleAuthTopic(chip.getAttribute("data-auth-subfield"));
    }
  }
}

function applyAuthTopics() {
  appState.preferredSubfields = appState.authSelectedSubfields.slice();
  persistPreferences();
  renderPreferenceChips();
  if (appState.activeTab === "for-you") {
    triggerSearchNow();
  }
}

function handleAuthOnboardingDone() {
  const hasSession = appState.userId !== "";
  applyAuthTopics();
  savePreferencesToServer();
  closeAuthDialog();
  if (hasSession === true) {
    showToast("Conta criada e temas salvos.");
  }
}

function clampNumber(value, minValue, maxValue) {
  let result = value;

  if (result < minValue) {
    result = minValue;
  }
  if (result > maxValue) {
    result = maxValue;
  }

  return result;
}

function positionAuthDialog() {
  const elements = getElements();
  const dialog = elements.authDialog;
  const isOpen = dialog.open === true || dialog.hasAttribute("open") === true;

  if (isOpen === true) {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const margin = 12;
    let width = dialog.offsetWidth;
    let height = dialog.offsetHeight;

    if (width <= 0) {
      width = Math.min(400, viewportWidth - margin * 2);
    }
    if (height <= 0) {
      height = 380;
    }

    let left = (viewportWidth - width) / 2;
    let top = margin;
    let trailX = width / 2;
    let placeAbove = false;
    const anchor = appState.authAnchor;

    if (anchor !== null && anchor !== undefined && typeof anchor.getBoundingClientRect === "function") {
      const anchorRect = anchor.getBoundingClientRect();
      const anchorCenter = anchorRect.left + anchorRect.width / 2;
      left = anchorCenter - width / 2;
      left = clampNumber(left, margin, Math.max(margin, viewportWidth - width - margin));

      const belowTop = anchorRect.bottom + 34;
      const aboveTop = anchorRect.top - height - 34;
      const maxTop = Math.max(margin, viewportHeight - height - margin);
      if (belowTop <= maxTop) {
        top = belowTop;
      } else if (aboveTop >= margin) {
        top = aboveTop;
        placeAbove = true;
      } else {
        top = maxTop;
      }

      trailX = clampNumber(anchorCenter - left, 26, width - 26);
    } else {
      top = Math.max(margin, (viewportHeight - height) / 2);
    }

    dialog.style.setProperty("--bubble-left", Math.round(left) + "px");
    dialog.style.setProperty("--bubble-top", Math.round(top) + "px");
    dialog.style.setProperty("--trail-x", Math.round(trailX) + "px");
    if (placeAbove === true) {
      dialog.classList.add("is-above");
    } else {
      dialog.classList.remove("is-above");
    }
  }
}

function positionAccountDialog() {
  const elements = getElements();
  const dialog = elements.accountDialog;
  const isOpen = dialog.open === true || dialog.hasAttribute("open") === true;

  if (isOpen === true) {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const margin = 12;
    let width = dialog.offsetWidth;
    let height = dialog.offsetHeight;

    if (width <= 0) {
      width = Math.min(392, viewportWidth - margin * 2);
    }
    if (height <= 0) {
      height = 360;
    }

    let left = Math.max(margin, viewportWidth - width - margin);
    let top = margin;
    let arrowX = width - 46;
    let placeAbove = false;
    const anchor = appState.accountAnchor;

    if (anchor !== null && anchor !== undefined && typeof anchor.getBoundingClientRect === "function") {
      const anchorRect = anchor.getBoundingClientRect();
      const anchorCenter = anchorRect.left + anchorRect.width / 2;
      left = anchorRect.right - width;
      left = clampNumber(left, margin, Math.max(margin, viewportWidth - width - margin));

      const belowTop = anchorRect.bottom + 16;
      const aboveTop = anchorRect.top - height - 16;
      const maxTop = Math.max(margin, viewportHeight - height - margin);
      if (belowTop <= maxTop) {
        top = belowTop;
      } else if (aboveTop >= margin) {
        top = aboveTop;
        placeAbove = true;
      } else {
        top = maxTop;
      }

      arrowX = clampNumber(anchorCenter - left, 26, width - 26);
    } else {
      top = Math.max(margin, (viewportHeight - height) / 2);
    }

    dialog.style.setProperty("--account-left", Math.round(left) + "px");
    dialog.style.setProperty("--account-top", Math.round(top) + "px");
    dialog.style.setProperty("--account-arrow-x", Math.round(arrowX) + "px");
    if (placeAbove === true) {
      dialog.classList.add("is-above");
    } else {
      dialog.classList.remove("is-above");
    }
  }
}

function handleViewportChange() {
  const elements = getElements();
  if (elements.authDialog.open === true) {
    positionAuthDialog();
  }
  if (elements.accountDialog.open === true) {
    positionAccountDialog();
  }
}

function applyPreferencesFromRow(row) {
  const elements = getElements();
  let subfields = [];

  if (row !== null && row !== undefined) {
    if (Array.isArray(row.preferred_subfields) === true) {
      let index = 0;
      while (index < row.preferred_subfields.length) {
        const subfieldId = normalizeText(row.preferred_subfields[index]);
        if (SUBFIELD_NAMES[subfieldId] !== undefined && subfields.includes(subfieldId) === false) {
          subfields.push(subfieldId);
        }
        index = index + 1;
      }
    }

    if (row.open_access_only === true) {
      elements.oaOnlyInput.checked = true;
    } else {
      elements.oaOnlyInput.checked = false;
    }

    if (typeof row.from_year === "number" && Number.isFinite(row.from_year) === true) {
      elements.fromYearInput.value = String(row.from_year);
    } else {
      elements.fromYearInput.value = "";
    }

    if (row.default_tab === "recent" || row.default_tab === "for-you") {
      appState.activeTab = row.default_tab;
    }
  }

  appState.preferredSubfields = subfields;
  persistPreferences();
  renderPreferenceChips();
  updateActiveTabUI();
  updateYearError(validateFromYear(elements.fromYearInput.value));
}

async function syncWithServer() {
  const client = appState.supabaseClient;
  const userId = appState.userId;

  if (client !== null && userId !== "") {
    const preferencesResult = await client
      .from("user_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    const savedResult = await client
      .from("saved_works")
      .select("work_id, work_snapshot, saved_at")
      .eq("user_id", userId)
      .order("saved_at", { ascending: false });
    const readResult = await client
      .from("read_works")
      .select("work_id")
      .eq("user_id", userId);
    let hasError = false;

    if (preferencesResult.error !== null && preferencesResult.error !== undefined) {
      hasError = true;
    }
    if (savedResult.error !== null && savedResult.error !== undefined) {
      hasError = true;
    }
    if (readResult.error !== null && readResult.error !== undefined) {
      hasError = true;
    }

    if (hasError === true) {
      showToast("Não foi possível sincronizar os dados da conta.");
    } else {
      const mergedSaved = new Map();
      const localWorksToUpload = [];
      let savedRows = [];
      let index = 0;

      if (Array.isArray(savedResult.data) === true) {
        savedRows = savedResult.data;
      }
      while (index < savedRows.length) {
        const row = savedRows[index];
        const workId = normalizeText(row.work_id);
        const snapshot = row.work_snapshot;
        if (workId !== "" && snapshot !== null && snapshot !== undefined && typeof snapshot === "object") {
          if (normalizeText(snapshot.id) === "") {
            snapshot.id = workId;
          }
          mergedSaved.set(workId, snapshot);
        }
        index = index + 1;
      }

      const localEntries = Array.from(appState.savedWorks.entries());
      index = 0;
      while (index < localEntries.length) {
        const workId = localEntries[index][0];
        const work = localEntries[index][1];
        if (mergedSaved.has(workId) === false && work !== null && work !== undefined) {
          mergedSaved.set(workId, work);
          localWorksToUpload.push({
            user_id: userId,
            work_id: workId,
            work_snapshot: work,
            saved_at: new Date().toISOString()
          });
        }
        index = index + 1;
      }
      appState.savedWorks = mergedSaved;
      if (localWorksToUpload.length > 0) {
        const savedUpsert = await client
          .from("saved_works")
          .upsert(localWorksToUpload, { onConflict: "user_id,work_id" });
        if (savedUpsert.error !== null && savedUpsert.error !== undefined) {
          console.warn("Falha ao enviar artigos salvos locais:", savedUpsert.error.message);
        }
      }

      const mergedRead = new Set();
      const localReadToUpload = [];
      let readRows = [];
      if (Array.isArray(readResult.data) === true) {
        readRows = readResult.data;
      }
      index = 0;
      while (index < readRows.length) {
        const workId = normalizeText(readRows[index].work_id);
        if (workId !== "") {
          mergedRead.add(workId);
        }
        index = index + 1;
      }

      const localReadIds = Array.from(appState.readIds);
      index = 0;
      while (index < localReadIds.length) {
        const workId = normalizeText(localReadIds[index]);
        if (workId !== "" && mergedRead.has(workId) === false) {
          mergedRead.add(workId);
          localReadToUpload.push({
            user_id: userId,
            work_id: workId,
            read_at: new Date().toISOString()
          });
        }
        index = index + 1;
      }
      appState.readIds = mergedRead;
      if (localReadToUpload.length > 0) {
        const readUpsert = await client
          .from("read_works")
          .upsert(localReadToUpload, { onConflict: "user_id,work_id" });
        if (readUpsert.error !== null && readUpsert.error !== undefined) {
          console.warn("Falha ao enviar artigos lidos locais:", readUpsert.error.message);
        }
      }

      persistSavedWorks();
      persistReadIds();

      if (preferencesResult.data !== null && preferencesResult.data !== undefined) {
        applyPreferencesFromRow(preferencesResult.data);
      } else {
        const elements = getElements();
        const payload = buildPreferencesRow(
          userId,
          appState.preferredSubfields,
          appState.activeTab,
          elements.oaOnlyInput.checked,
          elements.fromYearInput.value
        );
        const preferencesUpsert = await client
          .from("user_preferences")
          .upsert(payload, { onConflict: "user_id" });
        if (preferencesUpsert.error !== null && preferencesUpsert.error !== undefined) {
          console.warn("Falha ao salvar preferências iniciais:", preferencesUpsert.error.message);
        }
      }

      if (appState.activeTab === "saved") {
        renderSavedFeed();
      } else {
        triggerSearchNow();
      }
    }
  }
}

async function applySession(session) {
  let userId = "";
  let email = "";

  if (session !== null && session !== undefined && session.user !== null && session.user !== undefined) {
    userId = normalizeText(session.user.id);
    email = normalizeText(session.user.email);
  }

  if (userId !== "" && userId !== appState.userId) {
    appState.userId = userId;
    appState.userEmail = email;
    updateAccountUI();
    try {
      await syncWithServer();
    } catch (error) {
      showToast("Não foi possível sincronizar os dados da conta.");
    }
  } else if (userId !== "" && userId === appState.userId) {
    appState.userEmail = email;
    updateAccountUI();
  } else if (userId === "" && appState.userId !== "") {
    appState.userId = "";
    appState.userEmail = "";
    updateAccountUI();
  }
}

async function initAuth() {
  appState.supabaseClient = initSupabaseClient();
  updateAccountUI();

  if (appState.supabaseClient !== null) {
    try {
      const sessionResult = await appState.supabaseClient.auth.getSession();
      let session = null;

      if (sessionResult.data !== null && sessionResult.data !== undefined) {
        session = sessionResult.data.session;
      }
      await applySession(session);

      if (appState.authListenerAttached === false) {
        appState.authListenerAttached = true;
        appState.supabaseClient.auth.onAuthStateChange(function (event, newSession) {
          window.setTimeout(function () {
            let sessionToApply = newSession;
            if (event === "SIGNED_OUT") {
              sessionToApply = null;
            }
            applySession(sessionToApply).catch(function () {
              showToast("Não foi possível atualizar sua sessão.");
            });
          }, 0);
        });
      }
    } catch (error) {
      showToast("Não foi possível carregar sua sessão.");
    }
  }
}

function handleLoginClick(event) {
  let anchor = null;
  if (event !== null && event !== undefined && event.currentTarget !== null && event.currentTarget !== undefined) {
    anchor = event.currentTarget;
  }
  openAuthDialog("login", anchor);
}

function handleSignupClick(event) {
  let anchor = null;
  if (event !== null && event !== undefined && event.currentTarget !== null && event.currentTarget !== undefined) {
    anchor = event.currentTarget;
  }
  openAuthDialog("signup", anchor);
}

function handleAuthSwitchMode() {
  if (appState.authMode === "signup") {
    openAuthDialog("login", appState.authAnchor);
  } else {
    openAuthDialog("signup", appState.authAnchor);
  }
}

function handleAuthDialogCancel(event) {
  event.preventDefault();
  closeAuthDialog();
}

function isOutsideDialog(dialog, event) {
  let outside = false;

  if (event.target === dialog) {
    const rect = dialog.getBoundingClientRect();
    outside = event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
  }

  return outside;
}

function handleAuthDialogClick(event) {
  if (isOutsideDialog(event.currentTarget, event) === true) {
    closeAuthDialog();
  }
}

function handleAccountDialogClick(event) {
  if (isOutsideDialog(event.currentTarget, event) === true) {
    closeAccountDialog();
  }
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  const elements = getElements();
  const email = normalizeText(elements.authEmail.value).toLowerCase();
  const password = elements.authPassword.value;

  if (appState.supabaseClient === null) {
    setAuthMessage("Serviço de conta indisponível no momento.", true);
  } else if (email === "" || password.length < 6) {
    setAuthMessage("Informe um e-mail válido e uma senha com pelo menos 6 caracteres.", true);
  } else {
    elements.authSubmit.disabled = true;
    setAuthMessage("", false);

    try {
      if (appState.authMode === "signup") {
        const result = await appState.supabaseClient.auth.signUp({
          email: email,
          password: password,
          options: {
            emailRedirectTo: window.location.origin + window.location.pathname
          }
        });
        if (result.error !== null && result.error !== undefined) {
          setAuthMessage(translateAuthError(result.error.message), true);
        } else if (result.data !== null && result.data !== undefined && result.data.session === null) {
          appState.authPendingConfirmation = true;
          enterAuthOnboarding();
        } else {
          appState.authPendingConfirmation = false;
          enterAuthOnboarding();
        }
      } else {
        const result = await appState.supabaseClient.auth.signInWithPassword({
          email: email,
          password: password
        });
        if (result.error !== null && result.error !== undefined) {
          setAuthMessage(translateAuthError(result.error.message), true);
        } else {
          closeAuthDialog();
          showToast("Login realizado.");
        }
      }
    } catch (error) {
      setAuthMessage("Não foi possível conectar ao serviço de conta. Tente novamente.", true);
    }

    elements.authSubmit.disabled = false;
  }
}

async function handleLogout() {
  let message = "Você saiu da conta.";

  if (appState.supabaseClient !== null) {
    try {
      const result = await appState.supabaseClient.auth.signOut();
      if (result.error !== null && result.error !== undefined) {
        message = "Não foi possível sair da conta.";
      }
    } catch (error) {
      message = "Não foi possível sair da conta.";
    }
  }

  showToast(message);
}

async function savePreferencesToServer() {
  const client = appState.supabaseClient;
  const userId = appState.userId;

  if (client !== null && userId !== "") {
    const elements = getElements();
    const payload = buildPreferencesRow(
      userId,
      appState.preferredSubfields,
      appState.activeTab,
      elements.oaOnlyInput.checked,
      elements.fromYearInput.value
    );
    const result = await client
      .from("user_preferences")
      .upsert(payload, { onConflict: "user_id" });
    if (result.error !== null && result.error !== undefined) {
      console.warn("Falha ao salvar preferências:", result.error.message);
    }
  }
}

async function syncSavedWork(workId, work, isSaved) {
  const client = appState.supabaseClient;
  const userId = appState.userId;

  if (client !== null && userId !== "" && workId !== "") {
    if (isSaved === true && work !== null && work !== undefined) {
      const result = await client
        .from("saved_works")
        .upsert({
          user_id: userId,
          work_id: workId,
          work_snapshot: work,
          saved_at: new Date().toISOString()
        }, { onConflict: "user_id,work_id" });
      if (result.error !== null && result.error !== undefined) {
        console.warn("Falha ao salvar artigo na conta:", result.error.message);
      }
    } else {
      const result = await client
        .from("saved_works")
        .delete()
        .eq("user_id", userId)
        .eq("work_id", workId);
      if (result.error !== null && result.error !== undefined) {
        console.warn("Falha ao remover artigo da conta:", result.error.message);
      }
    }
  }
}

async function syncReadWork(workId, isRead) {
  const client = appState.supabaseClient;
  const userId = appState.userId;

  if (client !== null && userId !== "" && workId !== "") {
    if (isRead === true) {
      const result = await client
        .from("read_works")
        .upsert({
          user_id: userId,
          work_id: workId,
          read_at: new Date().toISOString()
        }, { onConflict: "user_id,work_id" });
      if (result.error !== null && result.error !== undefined) {
        console.warn("Falha ao marcar artigo como lido na conta:", result.error.message);
      }
    } else {
      const result = await client
        .from("read_works")
        .delete()
        .eq("user_id", userId)
        .eq("work_id", workId);
      if (result.error !== null && result.error !== undefined) {
        console.warn("Falha ao desmarcar artigo como lido na conta:", result.error.message);
      }
    }
  }
}

async function syncSavedWorksBulk(workIds) {
  const client = appState.supabaseClient;
  const userId = appState.userId;
  const rows = [];
  let index = 0;

  if (client !== null && userId !== "" && Array.isArray(workIds) === true) {
    while (index < workIds.length) {
      const workId = normalizeText(workIds[index]);
      const work = appState.savedWorks.get(workId);
      if (workId !== "" && work !== null && work !== undefined) {
        rows.push({
          user_id: userId,
          work_id: workId,
          work_snapshot: work,
          saved_at: new Date().toISOString()
        });
      }
      index = index + 1;
    }
    if (rows.length > 0) {
      const result = await client
        .from("saved_works")
        .upsert(rows, { onConflict: "user_id,work_id" });
      if (result.error !== null && result.error !== undefined) {
        console.warn("Falha ao enviar artigos importados:", result.error.message);
      }
    }
  }
}

function cleanCoverWord(value) {
  let result = normalizeText(value);
  result = result.replace(/^[^\p{L}]+/u, "");
  result = result.replace(/[^\p{L}]+$/u, "");
  return result;
}

function isCoverStopword(word) {
  let result = false;
  const normalizedWord = normalizeText(word).toLocaleLowerCase("pt-BR");

  if (COVER_STOPWORDS.indexOf(normalizedWord) !== -1) {
    result = true;
  }

  return result;
}

function getTitleInitials(title) {
  const text = normalizeText(title);
  const rawWords = text.split(/[\s\-–—:;,.!?()\[\]{}"“”'‘’/\\|]+/);
  const initials = [];
  let fallbackWord = "";
  let index = 0;

  while (index < rawWords.length && initials.length < 2) {
    const word = cleanCoverWord(rawWords[index]);
    if (word !== "" && isCoverStopword(word) === false) {
      const letters = Array.from(word);
      if (initials.length === 0) {
        fallbackWord = word;
      }
      initials.push(letters[0].toUpperCase());
    }
    index = index + 1;
  }

  let result = "CC";
  if (initials.length === 1) {
    const fallbackLetters = Array.from(fallbackWord);
    if (fallbackLetters.length > 1) {
      result = initials[0] + fallbackLetters[1].toUpperCase();
    } else {
      result = initials[0];
    }
  } else if (initials.length >= 2) {
    result = initials.join("");
  }

  return result;
}

function getSubfieldAbbreviation(work) {
  let result = "CC";
  let subfieldName = "";

  if (work !== null && work !== undefined && work.primary_topic !== null && work.primary_topic !== undefined && work.primary_topic.subfield !== null && work.primary_topic.subfield !== undefined) {
    subfieldName = normalizeText(work.primary_topic.subfield.display_name);
  }

  if (subfieldName !== "") {
    const rawWords = subfieldName.split(/[\s\-–—:;,.!?()\[\]{}"“”'‘’/\\|]+/);
    const letters = [];
    let index = 0;

    while (index < rawWords.length && letters.length < 3) {
      const word = cleanCoverWord(rawWords[index]);
      if (word !== "" && isCoverStopword(word) === false) {
        const wordLetters = Array.from(word);
        letters.push(wordLetters[0].toUpperCase());
      }
      index = index + 1;
    }

    if (letters.length > 0) {
      result = letters.join("");
    }
  }

  return result;
}

function hashText(value) {
  const text = normalizeText(value);
  let hash = 0;
  let index = 0;

  while (index < text.length) {
    hash = ((hash << 5) - hash + text.charCodeAt(index)) | 0;
    index = index + 1;
  }

  return hash >>> 0;
}

function getCoverTone(work) {
  let seed = "";

  if (work !== null && work !== undefined) {
    seed = normalizeText(work.id);
    if (seed === "") {
      seed = normalizeText(work.display_name);
    }
  }

  const tone = hashText(seed) % COVER_TONE_COUNT;
  return tone;
}

function buildWorkCoverHtml(work, position) {
  let title = "";
  let yearValue = null;
  let positionNumber = 1;
  let workId = "";
  let articleUrl = "";

  if (work !== null && work !== undefined) {
    title = normalizeText(work.display_name);
    yearValue = work.publication_year;
    workId = normalizeText(work.id);
    articleUrl = sanitizeUrl(getWorkLink(work));
    if (articleUrl === "") {
      articleUrl = sanitizeUrl(work.id);
    }
  }
  if (typeof position === "number" && position > 0) {
    positionNumber = position;
  }

  let yearText = "s/d";
  if (yearValue !== null && yearValue !== undefined && String(yearValue) !== "") {
    yearText = String(yearValue);
  }

  let imageHtml = "";
  if (articleUrl !== "" && workId !== "") {
    imageHtml =
      '<img class="result-thumb" data-og-work-id="' + escapeHtml(workId) + '" data-og-url="' + escapeHtml(articleUrl) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">';
  }

  const html =
    '<div class="result-cover cover-tone-' + String(getCoverTone(work)) + '" aria-hidden="true">' +
      imageHtml +
      '<div class="cover-art">' +
        '<div class="cover-top">' +
          '<span class="cover-index">' + String(positionNumber).padStart(2, "0") + "</span>" +
          '<span class="cover-code">' + escapeHtml(getSubfieldAbbreviation(work)) + "</span>" +
        "</div>" +
        '<span class="cover-monogram">' + escapeHtml(getTitleInitials(title)) + "</span>" +
        '<span class="cover-year">' + escapeHtml(yearText) + "</span>" +
      "</div>" +
    "</div>";

  return html;
}

function renderTags(tags) {
  let html = "";
  let index = 0;

  while (index < tags.length) {
    const tag = tags[index];
    let className = "tag";
    if (tag.kind === "subfield") {
      className = "tag tag-subfield";
    }
    html = html + '<span class="' + className + '">' + escapeHtml(tag.label) + "</span>";
    index = index + 1;
  }

  return html;
}

function buildWorkCardHtml(work, position) {
  let html = "";
  let sourceName = "OpenAlex";
  const workId = normalizeText(work.id);

  if (work.source === "arxiv") {
    sourceName = "arXiv";
  } else if (work.source === "crossref") {
    sourceName = "Crossref";
  } else if (work.source === "doaj") {
    sourceName = "DOAJ";
  } else if (work.source === "datacite") {
    sourceName = "DataCite";
  } else {
    if (work.primary_location !== null && work.primary_location !== undefined && work.primary_location.source !== null && work.primary_location.source !== undefined) {
      const sourceDisplay = normalizeText(work.primary_location.source.display_name);
      if (sourceDisplay !== "" && work.source !== undefined && work.source !== null && work.source !== "") {
        sourceName = sourceDisplay;
      }
    }
  }

  let titleText = normalizeText(work.display_name);
  if (titleText === "") {
    titleText = "Sem título";
  }
  const title = escapeHtml(titleText);
  let link = sanitizeUrl(getWorkLink(work));
  if (link === "") {
    link = sanitizeUrl(work.id);
  }
  const authors = buildAuthorsHtml(work.authorships);
  const venue = escapeHtml(getVenueName(work));
  const yearValue = work.publication_year;
  let yearText = "s/d";
  const citationCount = formatNumber(work.cited_by_count);
  const oaInfo = getOaInfo(work);
  let oaClass = "oa-badge is-closed";
  let oaLinkHtml = "";
  let doiLinkHtml = "";
  let openAlexLinkHtml = "";
  const tags = getTopicTags(work);
  const tagsHtml = renderTags(tags);
  let abstractText = buildAbstractText(work.abstract_inverted_index);
  let previewHtml = "";
  let hoverText = "";

  if (abstractText === "" && typeof work.abstract === "string") {
    abstractText = buildAbstractText(work.abstract);
  }
  hoverText = abstractText;
  const titleAria = escapeHtml(titleText);
  let cardClass = "result-card";
  let saveClass = "card-action";
  let savePressed = "false";
  let saveLabel = "Salvar";
  let readClass = "card-action";
  let readPressed = "false";
  let readLabel = "Marcar como lido";
  const isSaved = appState.savedWorks.has(workId);
  const isRead = appState.readIds.has(workId);

  if (yearValue !== null && yearValue !== undefined) {
    yearText = String(yearValue);
  }

  if (isRead === true) {
    cardClass = "result-card is-read";
    readClass = "card-action is-active";
    readPressed = "true";
    readLabel = "Lido";
  }

  if (isSaved === true) {
    saveClass = "card-action is-active";
    savePressed = "true";
    saveLabel = "Salvo";
  }

  if (oaInfo.isOpen === true) {
    oaClass = "oa-badge";
  }

  if (oaInfo.url !== "") {
    oaLinkHtml = '<a class="result-link" href="' + escapeHtml(oaInfo.url) + '" target="_blank" rel="noopener noreferrer" aria-label="Abrir acesso aberto de ' + titleAria + '">Ler acesso aberto</a>';
  }

  if (work.doi !== null && work.doi !== undefined && work.doi !== "") {
    const doiUrl = sanitizeUrl(work.doi);
    if (doiUrl !== "") {
      doiLinkHtml = '<a class="result-link result-link-muted" href="' + escapeHtml(doiUrl) + '" target="_blank" rel="noopener noreferrer" aria-label="Abrir DOI de ' + titleAria + '">DOI</a>';
    }
  }

  if (abstractText !== "") {
    const previewId = "preview-" + String(position);
    previewHtml =
      '<div class="result-preview-wrap">' +
        '<button type="button" class="preview-toggle" data-action="toggle-preview" aria-expanded="false" aria-controls="' + previewId + '">Ver prévia</button>' +
        '<div class="result-preview" id="' + previewId + '" hidden>' +
          '<p class="result-preview-text">' + escapeHtml(abstractText) + "</p>" +
        "</div>" +
      "</div>";
  } else {
    hoverText = "Resumo não disponível no " + sourceName + " para este artigo. Abra o título para acessar o trabalho.";
  }

  const titleHoverHtml =
    '<div class="title-hover-preview" aria-hidden="true">' +
      '<p class="title-hover-label">Prévia do resumo</p>' +
      '<p class="title-hover-text">' + escapeHtml(hoverText) + "</p>" +
    "</div>";

  const workUrl = sanitizeUrl(work.id);
  if (workUrl !== "") {
    openAlexLinkHtml = '<a class="result-link result-link-muted" href="' + escapeHtml(workUrl) + '" target="_blank" rel="noopener noreferrer" aria-label="Abrir registro no ' + sourceName + ' de ' + titleAria + '">' + sourceName + '</a>';
  }

  html =
    '<article class="' + cardClass + '" data-work-id="' + escapeHtml(workId) + '">' +
      '<div class="result-top">' +
        buildWorkCoverHtml(work, position) +
        '<div class="result-main">' +
          '<div class="result-title-wrap">' +
            '<h3 class="result-title">' +
              '<a href="' + escapeHtml(link) + '" target="_blank" rel="noopener noreferrer">' + title + "</a>" +
            "</h3>" +
            titleHoverHtml +
          "</div>" +
          '<p class="result-meta-line">' +
            '<span class="result-authors">' + authors + "</span>" +
            '<span class="meta-sep" aria-hidden="true">·</span>' +
            '<span class="result-venue">' + venue + "</span>" +
            '<span class="meta-sep" aria-hidden="true">·</span>' +
            '<span class="result-year">' + escapeHtml(yearText) + "</span>" +
          "</p>" +
          previewHtml +
        "</div>" +
        '<div class="result-side">' +
          '<div class="citation-badge" aria-label="' + escapeHtml(citationCount) + ' citações">' +
            '<span class="citation-count">' + citationCount + "</span>" +
            '<span class="citation-label">citações</span>' +
          "</div>" +
          '<span class="' + oaClass + '"><span class="oa-dot" aria-hidden="true"></span>' + escapeHtml(oaInfo.label) + "</span>" +
        "</div>" +
      "</div>" +
      '<div class="result-bottom">' +
        '<div class="result-tags">' + tagsHtml + "</div>" +
        '<div class="result-links">' +
          oaLinkHtml +
          doiLinkHtml +
          openAlexLinkHtml +
        "</div>" +
      "</div>" +
      '<div class="result-actions">' +
        '<button type="button" class="' + saveClass + '" data-action="toggle-save" data-work-id="' + escapeHtml(workId) + '" aria-pressed="' + savePressed + '">' + saveLabel + "</button>" +
        '<button type="button" class="' + readClass + '" data-action="toggle-read" data-work-id="' + escapeHtml(workId) + '" aria-pressed="' + readPressed + '">' + readLabel + "</button>" +
        '<button type="button" class="card-action" data-action="share-work" data-work-id="' + escapeHtml(workId) + '">Compartilhar</button>' +
      "</div>" +
    "</article>";

  return html;
}

function buildWorkCardsHtml(works, startIndex) {
  let html = "";
  let index = 0;

  while (index < works.length) {
    const position = startIndex + index + 1;
    html = html + buildWorkCardHtml(works[index], position);
    index = index + 1;
  }

  return html;
}

function storeOgImage(workId, imageUrl) {
  if (appState.ogImageByWorkId.size >= OG_IMAGE_CACHE_LIMIT && appState.ogImageByWorkId.has(workId) === false) {
    const oldestKey = appState.ogImageByWorkId.keys().next().value;
    if (oldestKey !== undefined) {
      appState.ogImageByWorkId.delete(oldestKey);
    }
  }
  appState.ogImageByWorkId.set(workId, imageUrl);
}

function applyOgImageToCards(workId, imageUrl) {
  const elements = getElements();
  const images = elements.resultsList.querySelectorAll("img[data-og-work-id]");
  let index = 0;

  while (index < images.length) {
    const img = images[index];
    if (img.getAttribute("data-og-work-id") === workId) {
      img.onerror = function () {
        img.classList.remove("is-loaded");
        const cover = img.closest(".result-cover");
        if (cover !== null) {
          cover.classList.remove("has-image");
        }
      };
      img.onload = function () {
        img.classList.add("is-loaded");
        const cover = img.closest(".result-cover");
        if (cover !== null) {
          cover.classList.add("has-image");
        }
      };
      if (img.getAttribute("src") !== imageUrl) {
        img.src = imageUrl;
      }
    }
    index = index + 1;
  }
}

async function fetchOgImageForWork(workId, articleUrl) {
  let imageUrl = "";

  if (workId !== "" && articleUrl !== "" && appState.ogPending.has(workId) === false) {
    if (appState.ogImageByWorkId.has(workId) === true) {
      imageUrl = appState.ogImageByWorkId.get(workId);
      if (imageUrl !== "") {
        applyOgImageToCards(workId, imageUrl);
      }
    } else {
      appState.ogPending.add(workId);
      try {
        const endpoint = "https://api.microlink.io/?url=" + encodeURIComponent(articleUrl) + "&meta=false&screenshot=false&video=false&audio=false";
        const response = await fetch(endpoint, { method: "GET", headers: { "Accept": "application/json" } });
        if (response.ok === true) {
          const payload = await response.json();
          if (payload !== null && payload !== undefined && payload.status === "success" && payload.data !== null && payload.data !== undefined && payload.data.image !== null && payload.data.image !== undefined) {
            const candidate = sanitizeUrl(payload.data.image.url);
            if (candidate !== "") {
              imageUrl = candidate;
              storeOgImage(workId, imageUrl);
              applyOgImageToCards(workId, imageUrl);
            } else {
              storeOgImage(workId, "");
            }
          } else {
            storeOgImage(workId, "");
          }
        } else {
          storeOgImage(workId, "");
        }
      } catch (error) {
        storeOgImage(workId, "");
      }
      appState.ogPending.delete(workId);
    }
  }

  return imageUrl;
}

function observeOgImages() {
  const elements = getElements();
  const images = elements.resultsList.querySelectorAll("img[data-og-work-id]");
  let index = 0;

  while (index < images.length) {
    const img = images[index];
    const workId = normalizeText(img.getAttribute("data-og-work-id"));
    if (appState.ogImageByWorkId.has(workId) === true) {
      const imageUrl = appState.ogImageByWorkId.get(workId);
      if (imageUrl !== "") {
        applyOgImageToCards(workId, imageUrl);
      }
    } else if (appState.ogObserver !== null) {
      appState.ogObserver.observe(img);
    } else {
      const articleUrl = normalizeText(img.getAttribute("data-og-url"));
      fetchOgImageForWork(workId, articleUrl);
    }
    index = index + 1;
  }
}

function createOgObserver() {
  if (typeof window !== "undefined" && "IntersectionObserver" in window) {
    appState.ogObserver = new IntersectionObserver(function (entries) {
      let index = 0;
      while (index < entries.length) {
        const entry = entries[index];
        if (entry.isIntersecting === true) {
          const img = entry.target;
          const workId = normalizeText(img.getAttribute("data-og-work-id"));
          const articleUrl = normalizeText(img.getAttribute("data-og-url"));
          appState.ogObserver.unobserve(img);
          fetchOgImageForWork(workId, articleUrl);
        }
        index = index + 1;
      }
    }, { rootMargin: "200px 0px" });
  }
}

function renderLoading() {
  const elements = getElements();
  const skeletons = [];
  let index = 0;

  elements.statusBanner.className = "status-banner is-visible is-loading";
  elements.statusBanner.textContent = "Buscando artigos no OpenAlex e no arXiv...";
  elements.resultsMeta.textContent = "Carregando...";
  elements.resultsList.className = "results-list";

  while (index < 6) {
    skeletons.push(
      '<div class="skeleton-card" aria-hidden="true">' +
        '<div class="skeleton-line skeleton-line-title"></div>' +
        '<div class="skeleton-line skeleton-line-meta"></div>' +
        '<div class="skeleton-line skeleton-line-tags"></div>' +
      "</div>"
    );
    index = index + 1;
  }

  elements.resultsList.innerHTML = skeletons.join("");
}

function renderUpdating() {
  const elements = getElements();
  elements.statusBanner.className = "status-banner is-visible is-loading";
  elements.statusBanner.textContent = "Atualizando resultados...";
  elements.resultsMeta.textContent = "Atualizando...";
  elements.resultsList.classList.add("is-updating");
}

function renderLoadingMore() {
  const elements = getElements();
  elements.statusBanner.className = "status-banner";
  elements.statusBanner.textContent = "";
  elements.loadMoreBtn.disabled = true;
  elements.loadMoreBtn.textContent = "Carregando mais...";
}

function renderErrorBanner(message) {
  const elements = getElements();
  elements.statusBanner.className = "status-banner is-visible is-error";
  elements.statusBanner.innerHTML =
    '<span class="status-message">' + escapeHtml(message) + "</span>" +
    '<button type="button" class="btn-retry" data-action="retry">Tentar novamente</button>';
}

function renderWarningBanner(message) {
  const elements = getElements();
  elements.statusBanner.className = "status-banner is-visible";
  elements.statusBanner.textContent = message;
}

function renderError(message) {
  const elements = getElements();
  renderErrorBanner(message);
  elements.resultsList.className = "results-list";
  elements.resultsList.innerHTML = "";
  elements.resultsMeta.textContent = "Erro";
}

function renderEmpty() {
  const elements = getElements();
  elements.statusBanner.className = "status-banner";
  elements.statusBanner.textContent = "";
  elements.resultsList.className = "results-list";
  elements.resultsList.innerHTML =
    '<div class="empty-state">' +
      '<p class="empty-state-title">Nenhum resultado encontrado</p>' +
      '<p class="empty-state-text">Tente termos mais gerais, troque a categoria ou ajuste os filtros.</p>' +
      '<button type="button" class="btn-ghost" data-action="clear-filters">Limpar filtros</button>' +
    "</div>";
}

function renderSavedEmpty() {
  const elements = getElements();
  elements.statusBanner.className = "status-banner";
  elements.statusBanner.textContent = "";
  elements.resultsList.className = "results-list";
  elements.resultsList.innerHTML =
    '<div class="empty-state">' +
      '<p class="empty-state-title">Nenhum artigo salvo ainda</p>' +
      '<p class="empty-state-text">Use o botão “Salvar” nos cards para montar sua biblioteca.</p>' +
      '<button type="button" class="btn-ghost" data-action="go-for-you">Explorar artigos</button>' +
    "</div>";
}

function getTodayText() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return String(now.getFullYear()) + "-" + month + "-" + day;
}

function getTomorrowText() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const month = String(tomorrow.getMonth() + 1).padStart(2, "0");
  const day = String(tomorrow.getDate()).padStart(2, "0");
  return String(tomorrow.getFullYear()) + "-" + month + "-" + day;
}

function getWorkPublicationState(work) {
  const date = getWorkSortDate(work);

  if (date === "") {
    return "sem-data";
  }

  if (date > getTodayText()) {
    return "embargo";
  }

  return "publicado";
}

function splitWorksByPublicationState(works) {
  let published = [];
  let embargo = [];
  let unpublished = [];
  let index = 0;

  while (index < works.length) {
    const state = getWorkPublicationState(works[index]);

    if (state === "publicado") {
      published.push(works[index]);
    } else if (state === "embargo") {
      embargo.push(works[index]);
    } else {
      unpublished.push(works[index]);
    }
    index = index + 1;
  }

  return { published: published, embargo: embargo, unpublished: unpublished };
}

function buildPublicationSectionHtml(label, ariaLabel) {
  return '<section class="publication-section" aria-label="' + ariaLabel + '">' +
    '<h4 class="publication-section-title">' + label + "</h4>" +
  "</section>";
}

function buildWorksHtmlWithStateSplit(works, startIndex) {
  const split = splitWorksByPublicationState(works);
  let html = buildWorkCardsHtml(split.published, startIndex);

  if (split.embargo.length > 0) {
    html = html + buildPublicationSectionHtml("Em embargo", "Artigos em embargo");
    html = html + buildWorkCardsHtml(split.embargo, startIndex + split.published.length);
  }

  if (split.unpublished.length > 0) {
    html = html + buildPublicationSectionHtml("Sem data de publicação", "Artigos sem data de publicação");
    html = html + buildWorkCardsHtml(split.unpublished, startIndex + split.published.length + split.embargo.length);
  }

  return html;
}

function filterPublishedWorks(works) {
  let published = [];
  let index = 0;

  while (index < works.length) {
    if (getWorkPublicationState(works[index]) === "publicado") {
      published.push(works[index]);
    }
    index = index + 1;
  }

  return published;
}

function renderResults(works) {
  const elements = getElements();

  elements.statusBanner.className = "status-banner";
  elements.statusBanner.textContent = "";
  elements.resultsList.className = "results-list";
  elements.resultsList.innerHTML = buildWorksHtmlWithStateSplit(works, 0);
  observeOgImages();
}

function appendResults(works, startIndex) {
  const elements = getElements();

  elements.resultsList.classList.remove("is-updating");
  elements.resultsList.insertAdjacentHTML("beforeend", buildWorksHtmlWithStateSplit(works, startIndex));
  observeOgImages();
}

function updateMeta(meta) {
  const elements = getElements();
  let text = "0 resultados";
  let total = 0;
  let shown = appState.feedWorks.length;

  if (meta !== null && meta !== undefined && typeof meta.count === "number") {
    total = meta.count;
  }

  if (total > 0 && shown > 0) {
    if (shown > total) {
      shown = total;
    }
    text = "Mostrando " + formatNumber(shown) + " de " + formatNumber(total) + " resultados";
  }

  elements.resultsMeta.textContent = text;
}

function updateSavedMeta() {
  const elements = getElements();
  const total = appState.savedWorks.size;
  let text = "0 artigos salvos";

  if (total === 1) {
    text = "1 artigo salvo";
  } else if (total > 1) {
    text = formatNumber(total) + " artigos salvos";
  }

  elements.resultsMeta.textContent = text;
}

function hasMoreResults() {
  let hasMore = false;

  if (appState.nextCursor !== "" && appState.nextCursor !== null && appState.nextCursor !== undefined) {
    hasMore = true;
  } else if (appState.nextPage > 0) {
    hasMore = true;
  }

  return hasMore;
}

function updateLoadMoreState() {
  const elements = getElements();
  const isSavedTab = appState.activeTab === "saved";
  const hasWorks = appState.feedWorks.length > 0;
  const hasMore = hasMoreResults();
  let showBar = false;

  if (isSavedTab === false && hasWorks === true && (hasMore === true || appState.isLoading === true)) {
    showBar = true;
  }

  if (showBar === true) {
    elements.loadMoreBar.hidden = false;
    elements.feedEnd.hidden = true;
    if (appState.isLoading === true) {
      elements.loadMoreBtn.disabled = true;
      elements.loadMoreBtn.textContent = "Carregando mais...";
    } else {
      elements.loadMoreBtn.disabled = false;
      elements.loadMoreBtn.textContent = "Carregar mais artigos";
    }
  } else {
    elements.loadMoreBar.hidden = true;
    if (isSavedTab === false && hasWorks === true && hasMore === false && appState.isLoading === false && appState.pendingRetry === "") {
      elements.feedEnd.hidden = false;
    } else {
      elements.feedEnd.hidden = true;
    }
  }

  observeLoadMore();
}

function observeLoadMore() {
  const observer = appState.loadMoreObserver;

  if (observer !== null) {
    observer.disconnect();
    let canObserve = false;
    if (appState.activeTab !== "saved" && appState.feedWorks.length > 0 && hasMoreResults() === true && appState.isLoading === false && appState.pendingRetry === "") {
      canObserve = true;
    }
    if (canObserve === true) {
      observer.observe(getElements().feedSentinel);
    }
  }
}

function updateYearError(validation) {
  const elements = getElements();

  if (validation.isValid === true) {
    elements.fromYearInput.removeAttribute("aria-invalid");
    elements.fromYearInput.classList.remove("is-invalid");
    elements.fromYearError.textContent = "";
  } else {
    elements.fromYearInput.setAttribute("aria-invalid", "true");
    elements.fromYearInput.classList.add("is-invalid");
    elements.fromYearError.textContent = validation.message;
  }
}

function validateYearInput() {
  const elements = getElements();
  const validation = validateFromYear(elements.fromYearInput.value);
  updateYearError(validation);
  return validation;
}

function updateTitle() {
  const elements = getElements();
  const query = normalizeText(elements.queryInput.value);
  const subfield = elements.subfieldSelect.value;
  let title = "Para você";

  if (appState.activeTab === "saved") {
    title = "Artigos salvos";
  } else if (query !== "") {
    title = "Resultados para \"" + query + "\"";
  } else if (subfield !== "" && SUBFIELD_NAMES[subfield] !== undefined) {
    title = SUBFIELD_NAMES[subfield];
  } else if (appState.activeTab === "recent") {
    title = "Publicações recentes";
  } else if (appState.activeTab === "embargo") {
    title = "Em embargo";
  }

  elements.resultsTitle.textContent = title;
}

function storeCachedResponse(url, data) {
  if (appState.cache.has(url) === false && appState.cache.size >= CACHE_LIMIT) {
    const oldestKey = appState.cache.keys().next().value;
    appState.cache.delete(oldestKey);
  }
  appState.cache.set(url, data);
}

function getFirstNamespaceText(node, namespace, tagName) {
  let result = "";
  const nodes = node.getElementsByTagNameNS(namespace, tagName);

  if (nodes.length > 0 && nodes[0].textContent !== null && nodes[0].textContent !== undefined) {
    result = normalizeText(nodes[0].textContent.replace(/\s+/g, " "));
  }

  return result;
}

function normalizeArxivId(value) {
  let result = "";
  const text = normalizeText(value);
  const match = text.match(/arxiv\.org\/(?:abs|pdf)\/([^?#\s]+)/);

  if (match !== null && match[1] !== "") {
    result = match[1].replace(/v\d+$/, "");
  }

  return result;
}

function buildArxivAbstractIndex(summary) {
  let result = {};
  const text = normalizeText(summary);

  if (text !== "") {
    const words = text.split(/\s+/);
    let index = 0;

    while (index < words.length) {
      const word = words[index];
      if (Array.isArray(result[word]) === false) {
        result[word] = [];
      }
      result[word].push(index);
      index = index + 1;
    }
  }

  return result;
}

function readArxivEntry(entry) {
  let result = {
    id: "",
    title: "",
    summary: "",
    published: "",
    authors: [],
    categories: [],
    primaryCategory: "",
    absUrl: "",
    pdfUrl: "",
    doi: ""
  };
  let index = 0;

  result.id = getFirstNamespaceText(entry, ATOM_NS, "id");
  result.title = getFirstNamespaceText(entry, ATOM_NS, "title");
  result.summary = getFirstNamespaceText(entry, ATOM_NS, "summary");
  result.published = getFirstNamespaceText(entry, ATOM_NS, "published");

  const authorNodes = entry.getElementsByTagNameNS(ATOM_NS, "author");
  while (index < authorNodes.length) {
    const name = getFirstNamespaceText(authorNodes[index], ATOM_NS, "name");
    if (name !== "") {
      result.authors.push(name);
    }
    index = index + 1;
  }

  index = 0;
  const categoryNodes = entry.getElementsByTagNameNS(ATOM_NS, "category");
  while (index < categoryNodes.length) {
    const term = normalizeText(categoryNodes[index].getAttribute("term"));
    if (term !== "" && result.categories.includes(term) === false) {
      result.categories.push(term);
    }
    index = index + 1;
  }

  const primaryNodes = entry.getElementsByTagNameNS(ARXIV_NS, "primary_category");
  if (primaryNodes.length > 0) {
    result.primaryCategory = normalizeText(primaryNodes[0].getAttribute("term"));
  }
  if (result.primaryCategory === "" && result.categories.length > 0) {
    result.primaryCategory = result.categories[0];
  }

  index = 0;
  const linkNodes = entry.getElementsByTagNameNS(ATOM_NS, "link");
  while (index < linkNodes.length) {
    const link = linkNodes[index];
    const href = normalizeText(link.getAttribute("href"));
    const rel = normalizeText(link.getAttribute("rel"));
    const title = normalizeText(link.getAttribute("title"));

    if (rel === "alternate" && result.absUrl === "") {
      result.absUrl = href;
    }
    if (title === "pdf" && result.pdfUrl === "") {
      result.pdfUrl = href;
    }
    index = index + 1;
  }

  result.doi = getFirstNamespaceText(entry, ARXIV_NS, "doi");
  return result;
}

function arxivEntryToWork(entry) {
  let result = null;
  let entryId = "";

  if (entry !== null && entry !== undefined) {
    entryId = normalizeArxivId(entry.id);
  }

  if (entryId !== "") {
    let absUrl = sanitizeUrl(entry.absUrl);
    const pdfUrl = sanitizeUrl(entry.pdfUrl);
    const primaryCategory = normalizeText(entry.primaryCategory);
    const authorships = [];
    const topics = [];
    let primarySubfieldId = "";
    let primarySubfieldPath = "";
    let primarySubfieldName = "Ciência da Computação";
    let doi = null;
    let publicationYear = null;
    let authorIndex = 0;
    let categoryIndex = 0;

    if (absUrl === "") {
      absUrl = "https://arxiv.org/abs/" + entryId;
    }
    if (ARXIV_CATEGORY_SUBFIELDS[primaryCategory] !== undefined) {
      primarySubfieldId = ARXIV_CATEGORY_SUBFIELDS[primaryCategory];
      primarySubfieldPath = "subfields/" + primarySubfieldId;
      primarySubfieldName = SUBFIELD_NAMES[primarySubfieldId];
    }

    const yearMatch = normalizeText(entry.published).match(/^(\d{4})/);
    if (yearMatch !== null) {
      publicationYear = Number(yearMatch[1]);
    }

    while (authorIndex < entry.authors.length) {
      authorships.push({
        author: { display_name: entry.authors[authorIndex] }
      });
      authorIndex = authorIndex + 1;
    }

    while (categoryIndex < entry.categories.length) {
      const category = entry.categories[categoryIndex];
      if (ARXIV_CATEGORY_SUBFIELDS[category] !== undefined) {
        const subfieldId = ARXIV_CATEGORY_SUBFIELDS[category];
        const subfieldPath = "subfields/" + subfieldId;
        let alreadyAdded = false;
        let topicIndex = 0;

        while (topicIndex < topics.length && alreadyAdded === false) {
          if (topics[topicIndex].subfield.id === subfieldPath) {
            alreadyAdded = true;
          }
          topicIndex = topicIndex + 1;
        }

        if (alreadyAdded === false) {
          topics.push({
            display_name: SUBFIELD_NAMES[subfieldId],
            subfield: {
              id: subfieldPath,
              display_name: SUBFIELD_NAMES[subfieldId]
            }
          });
        }
      }
      categoryIndex = categoryIndex + 1;
    }

    if (entry.doi !== "") {
      doi = sanitizeUrl("https://doi.org/" + entry.doi);
      if (doi === "") {
        doi = null;
      }
    }

    result = {
      id: "https://arxiv.org/abs/" + entryId,
      display_name: normalizeText(entry.title),
      publication_year: publicationYear,
      publication_date: normalizeText(entry.published).slice(0, 10),
      cited_by_count: 0,
      open_access: { is_oa: true, oa_url: pdfUrl },
      primary_location: {
        landing_page_url: absUrl,
        pdf_url: pdfUrl,
        source: { display_name: "arXiv" }
      },
      best_oa_location: { landing_page_url: absUrl, pdf_url: pdfUrl },
      authorships: authorships,
      primary_topic: {
        subfield: {
          id: primarySubfieldPath,
          display_name: primarySubfieldName
        }
      },
      topics: topics,
      doi: doi,
      type: "preprint",
      abstract_inverted_index: buildArxivAbstractIndex(entry.summary),
      source: "arxiv"
    };
  }

  return result;
}

function parseArxivDocument(doc) {
  let result = { ok: false, error: "", data: null };
  const totalText = getFirstNamespaceText(doc, OPENSEARCH_NS, "totalResults");
  const entries = doc.getElementsByTagNameNS(ATOM_NS, "entry");
  const works = [];
  let total = 0;
  let index = 0;
  let errorMessage = "";

  if (/^\d+$/.test(totalText) === true) {
    total = Number(totalText);
  }

  while (index < entries.length) {
    const entryId = getFirstNamespaceText(entries[index], ATOM_NS, "id");

    if (entryId.indexOf("/api/errors#") >= 0) {
      errorMessage = getFirstNamespaceText(entries[index], ATOM_NS, "summary");
      if (errorMessage === "") {
        errorMessage = "A consulta ao arXiv não foi aceita. Revise os filtros e tente novamente.";
      }
    } else {
      const work = arxivEntryToWork(readArxivEntry(entries[index]));
      if (work !== null) {
        works.push(work);
      }
    }
    index = index + 1;
  }

  if (errorMessage === "") {
    result = {
      ok: true,
      error: "",
      data: { results: works, meta: { count: total } }
    };
  } else {
    result = { ok: false, error: errorMessage, data: null };
  }

  return result;
}

function parseArxivFeed(xml) {
  let result = { ok: false, error: "", data: null };
  const text = normalizeText(xml);

  if (text === "") {
    result.error = "O arXiv não retornou uma resposta válida.";
  } else if (typeof DOMParser === "undefined") {
    result.error = "Este navegador não consegue ler a resposta do arXiv.";
  } else {
    try {
      const doc = new DOMParser().parseFromString(text, "application/xml");
      const parserErrors = doc.getElementsByTagNameNS("http://www.w3.org/1999/xhtml", "parsererror");

      if (parserErrors.length > 0) {
        result.error = "A resposta do arXiv não pôde ser lida.";
      } else {
        result = parseArxivDocument(doc);
      }
    } catch (error) {
      result.error = "A resposta do arXiv não pôde ser lida.";
    }
  }

  return result;
}

async function fetchArxivFeed(url, signal) {
  let result = {
    ok: false,
    data: null,
    error: "",
    aborted: false
  };

  if (appState.cache.has(url) === true) {
    result = {
      ok: true,
      data: appState.cache.get(url),
      error: "",
      aborted: false
    };
  } else {
    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Accept": "application/atom+xml"
        },
        signal: signal
      });

      if (response.ok === true) {
        const parsed = parseArxivFeed(await response.text());

        if (parsed.ok === true) {
          storeCachedResponse(url, parsed.data);
          result = {
            ok: true,
            data: parsed.data,
            error: "",
            aborted: false
          };
        } else {
          result = {
            ok: false,
            data: null,
            error: parsed.error,
            aborted: false
          };
        }
      } else {
        let message = "Não foi possível carregar os artigos do arXiv (HTTP " + String(response.status) + ").";

        if (response.status === 404) {
          message = "O proxy do arXiv não está disponível. Configure proxyUrl em arxiv-config.js ou publique a função em api/arxiv.js.";
        } else if (response.status >= 500) {
          message = "O arXiv está instável no momento (HTTP " + String(response.status) + "). Tente novamente em instantes.";
        }
        result = {
          ok: false,
          data: null,
          error: message,
          aborted: false
        };
      }
    } catch (error) {
      if (error !== null && error !== undefined && error.name === "AbortError") {
        result = {
          ok: false,
          data: null,
          error: "A busca no arXiv demorou mais que o esperado. Tente novamente.",
          aborted: true
        };
      } else {
        result = {
          ok: false,
          data: null,
          error: "Falha de conexão com o proxy do arXiv. Verifique sua internet e a configuração em arxiv-config.js.",
          aborted: false
        };
      }
    }
  }

  return result;
}


function normalizeDoiUrl(doi) {
  let result = "";
  const value = normalizeText(doi);

  if (value !== "") {
    if (value.indexOf("http://") === 0 || value.indexOf("https://") === 0) {
      result = value;
    } else {
      result = "https://doi.org/" + value.replace(/^doi:\s*/i, "");
    }
  }

  return result;
}

function getSourceRegistry() {
  return [
    {
      id: "openalex",
      label: "OpenAlex",
      isEnabled: function () { return isSourceEnabled("openalex", true); },
      fetch: fetchWorks,
      buildUrl: function (formState, sourceState) {
        const state = Object.assign({}, formState);
        state.page = sourceState.page;
        if (sourceState.cursor !== "") {
          state.cursor = sourceState.cursor;
        } else if (hasOpenAlexApiKey() === true) {
          state.cursor = "*";
        } else {
          state.cursor = null;
        }
        return buildApiUrl(state, getOpenAlexConfig());
      },
      getWorks: function (data) { return Array.isArray(data.results) ? data.results : []; },
      getTotal: function (data) { return (data.meta && typeof data.meta.count === "number") ? data.meta.count : 0; },
      advance: function (sourceState, data, returnedCount) {
        let nextCursor = "";
        if (data.meta !== null && data.meta !== undefined && typeof data.meta.next_cursor === "string") {
          nextCursor = data.meta.next_cursor;
        }
        if (nextCursor !== "") {
          sourceState.cursor = nextCursor;
        } else {
          sourceState.cursor = "";
          sourceState.page = sourceState.page + 1;
        }
        if (returnedCount < PER_PAGE || sourceState.page * PER_PAGE >= MAX_PAGINATION_RESULTS) {
          sourceState.exhausted = true;
        }
      }
    },
    {
      id: "arxiv",
      label: "arXiv",
      isEnabled: function () { return getArxivConfig().enabled === true; },
      fetch: fetchArxivFeed,
      buildUrl: function (formState, sourceState) {
        return buildArxivUrl(Object.assign({}, formState, { arxivStart: sourceState.offset }), getArxivConfig());
      },
      getWorks: function (data) { return Array.isArray(data.results) ? data.results : []; },
      getTotal: function (data) { return (data.meta && typeof data.meta.count === "number") ? data.meta.count : 0; },
      advance: function (sourceState, data, returnedCount) {
        sourceState.offset = sourceState.offset + returnedCount;
        if (returnedCount < ARXIV_PER_PAGE || sourceState.offset >= 30000) {
          sourceState.exhausted = true;
        }
      }
    }
  ];
}

function getEnabledSources() {
  const sources = getSourceRegistry();
  const result = [];
  let index = 0;

  while (index < sources.length) {
    if (sources[index].isEnabled() === true) {
      result.push(sources[index]);
    }
    index = index + 1;
  }

  return result;
}

async function fetchJsonSourceGeneric(url, signal, sourceLabel) {
  let result = { ok: false, data: null, error: "", aborted: false };
  const label = normalizeText(sourceLabel) || "fonte";

  if (appState.cache.has(url) === true) {
    result = { ok: true, data: appState.cache.get(url), error: "", aborted: false };
  } else {
    try {
      const response = await fetch(url, { method: "GET", headers: { "Accept": "application/json" }, signal: signal });
      if (response.ok === true) {
        const data = await response.json();
        storeCachedResponse(url, data);
        result = { ok: true, data: data, error: "", aborted: false };
      } else {
        result = { ok: false, data: null, error: "Não foi possível carregar resultados de " + label + " (HTTP " + String(response.status) + ").", aborted: false };
      }
    } catch (error) {
      if (error !== null && error !== undefined && error.name === "AbortError") {
        result = { ok: false, data: null, error: "A busca em " + label + " demorou mais que o esperado.", aborted: true };
      } else {
        result = { ok: false, data: null, error: "Falha de conexão ao consultar " + label + ".", aborted: false };
      }
    }
  }

  return result;
}

async function fetchWorks(url, signal) {
  let result = {
    ok: false,
    data: null,
    error: "",
    aborted: false
  };

  if (appState.cache.has(url) === true) {
    result = {
      ok: true,
      data: appState.cache.get(url),
      error: "",
      aborted: false
    };
  } else {
    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Accept": "application/json"
        },
        signal: signal
      });

      if (response.ok === true) {
        const data = await response.json();
        storeCachedResponse(url, data);
        result = {
          ok: true,
          data: data,
          error: "",
          aborted: false
        };
      } else {
        let responseBody = null;
        let errorMessage = "";
        let reason = "";
        let message = "Não foi possível carregar os resultados (HTTP " + String(response.status) + ").";

        try {
          responseBody = await response.json();
        } catch (error) {
          responseBody = null;
        }

        if (responseBody !== null && responseBody !== undefined && typeof responseBody === "object") {
          if (typeof responseBody.message === "string") {
            errorMessage = responseBody.message;
          }
          if (typeof responseBody.reason === "string") {
            reason = responseBody.reason;
          }
        }

        if (response.status === 429) {
          if (reason === "daily_budget" || errorMessage.toLowerCase().includes("daily budget") === true) {
            message = "O limite diário gratuito do OpenAlex foi atingido. Aguarde a renovação do limite ou configure uma chave de API.";
          } else {
            message = "Muitas requisições ao OpenAlex no momento. Aguarde um pouco e tente novamente.";
          }
        } else if (response.status === 401) {
          if (hasOpenAlexApiKey() === true) {
            message = "A chave de API do OpenAlex foi recusada (HTTP 401). Revise a configuração em openalex-config.js.";
          } else {
            message = "O OpenAlex exigiu uma chave de API para esta consulta (HTTP 401). Atualize a página e tente novamente.";
          }
        } else if (response.status >= 500) {
          message = "O OpenAlex está instável no momento (HTTP " + String(response.status) + "). Tente novamente em instantes.";
        } else if (response.status === 400) {
          message = "A consulta não foi aceita pelo OpenAlex (HTTP 400). Revise os filtros e tente novamente.";
        }
        result = {
          ok: false,
          data: null,
          error: message,
          aborted: false
        };
      }
    } catch (error) {
      if (error !== null && error !== undefined && error.name === "AbortError") {
        result = {
          ok: false,
          data: null,
          error: "A busca demorou mais que o esperado. Verifique sua conexão e tente novamente.",
          aborted: true
        };
      } else {
        result = {
          ok: false,
          data: null,
          error: "Falha de conexão ao consultar o OpenAlex. Verifique sua internet e tente novamente.",
          aborted: false
        };
      }
    }
  }

  return result;
}

async function fetchMergedFeed(formState, signal) {
  let result = { ok: false, error: "", warning: "" };
  let round = 0;
  let anySuccess = false;
  let abortedError = "";
  const errors = [];
  const sources = getEnabledSources();

  while (round < MERGED_MAX_ROUNDS && appState.mergedBuffer.length < PER_PAGE && hasUnfetchedSource() === true && abortedError === "") {
    const jobs = [];
    const activeSources = [];
    let sourceIndex = 0;

    while (sourceIndex < sources.length) {
      const source = sources[sourceIndex];
      const sourceState = getSourceState(source.id);
      let shouldFetch = sourceState.exhausted === false;

      if (shouldFetch === true && formState.tab === "embargo" && source.id === "arxiv") {
        sourceState.exhausted = true;
        shouldFetch = false;
      }

      if (shouldFetch === true && formState.brOnly === true && source.id === "arxiv") {
        sourceState.exhausted = true;
        shouldFetch = false;
        if (errors.includes("arXiv: filtro de país/afiliação não suportado; exibindo apenas fontes compatíveis.") === false) {
          errors.push("arXiv: filtro de país/afiliação não suportado; exibindo apenas fontes compatíveis.");
        }
      }

      if (shouldFetch === true && normalizeText(formState.institution) !== "" && source.id === "arxiv") {
        sourceState.exhausted = true;
        shouldFetch = false;
        if (errors.includes("arXiv: filtro de instituição não suportado; exibindo apenas fontes compatíveis.") === false) {
          errors.push("arXiv: filtro de instituição não suportado; exibindo apenas fontes compatíveis.");
        }
      }

      if (shouldFetch === true) {
        activeSources.push(source);
        jobs.push(source.fetch(source.buildUrl(formState, sourceState), signal));
      }

      sourceIndex = sourceIndex + 1;
    }

    if (jobs.length > 0) {
      const responses = await Promise.all(jobs);
      const workGroups = [];
      let responseIndex = 0;

      while (responseIndex < responses.length && abortedError === "") {
        const source = activeSources[responseIndex];
        const response = responses[responseIndex];
        const sourceState = getSourceState(source.id);

        if (response.ok === true) {
          anySuccess = true;
          const data = response.data;
          const works = source.getWorks(data);
          const total = source.getTotal(data);

          if (Number.isFinite(total) === true && total >= 0) {
            sourceState.total = total;
          }
          source.advance(sourceState, data, works.length);
          workGroups.push(works);
        } else {
          if (response.aborted === true) {
            abortedError = response.error;
          } else {
            sourceState.exhausted = true;
            errors.push(source.label + ": " + response.error);
          }
        }

        responseIndex = responseIndex + 1;
      }

      if (workGroups.length > 0) {
        addMergedWorksFromGroups(workGroups);
      }
    }

    round = round + 1;
  }

  if (abortedError !== "") {
    result = { ok: false, error: abortedError, warning: "" };
  } else if (anySuccess === true || appState.mergedBuffer.length > 0) {
    result = { ok: true, error: "", warning: errors.join(" ") };
  } else {
    let noSourceMessage = errors.join(" ") || "Não foi possível carregar os artigos.";
    if (sources.length === 0) {
      noSourceMessage = "Selecione ao menos uma fonte para pesquisar.";
    }
    result = {
      ok: false,
      error: noSourceMessage,
      warning: ""
    };
  }

  return result;
}

function syncUrl(formState) {
  if (typeof window !== "undefined" && window.history !== undefined && typeof window.history.replaceState === "function") {
    const params = new URLSearchParams();
    if (formState.query !== "") {
      params.set("q", formState.query);
    }
    if (formState.subfield !== "") {
      params.set("subfield", formState.subfield);
    }
    if (formState.tab !== "for-you") {
      params.set("tab", formState.tab);
    }
    if (formState.fromYear !== "") {
      params.set("from", formState.fromYear);
    }
    if (formState.oaOnly === true) {
      params.set("oa", "1");
    }
    if (formState.brOnly === true) {
      params.set("br", "1");
    }
    if (formState.institution !== "") {
      params.set("inst", formState.institution);
    }
    if (appState.authorFilter.id !== "") {
      params.set("author_id", appState.authorFilter.id);
      params.set("author_name", appState.authorFilter.name);
    } else if (appState.authorFilter.name !== "") {
      params.set("author_name", appState.authorFilter.name);
    }

    const queryString = params.toString();
    let nextUrl = window.location.pathname;
    if (queryString !== "") {
      nextUrl = nextUrl + "?" + queryString;
    }

    try {
      window.history.replaceState(null, "", nextUrl);
    } catch (error) {
      // Histórico indisponível (ex.: file:// em alguns navegadores).
    }
  }
}

function restoreStateFromUrl() {
  const elements = getElements();
  const currentYear = new Date().getFullYear();

  elements.fromYearInput.min = String(MIN_YEAR);
  elements.fromYearInput.max = String(currentYear);

  if (typeof window !== "undefined" && window.location !== undefined) {
    const params = new URLSearchParams(window.location.search);
    const query = params.get("q");
    const subfield = params.get("subfield");
    const tab = params.get("tab");
    const sort = params.get("sort");
    const fromYear = params.get("from");
    const oa = params.get("oa");
    const br = params.get("br");
    const institution = params.get("inst");
    const authorId = params.get("author_id");
    const authorName = params.get("author_name");

    if (authorId !== null || authorName !== null) {
      let restoredId = "";
      let restoredName = "";

      if (authorId !== null) {
        restoredId = authorId;
      }
      if (authorName !== null) {
        restoredName = authorName;
      }

      appState.authorFilter = { id: restoredId, name: restoredName };
    }
    if (query !== null) {
      elements.queryInput.value = query;
    }
    if (subfield !== null && SUBFIELD_NAMES[subfield] !== undefined) {
      elements.subfieldSelect.value = subfield;
    }
    if (tab !== null && FEED_TABS.includes(tab) === true) {
      appState.activeTab = tab;
    } else if (sort !== null) {
      if (sort === "publication_date:desc" || sort === "publication_year:desc") {
        appState.activeTab = "recent";
      } else if (sort === "relevance_score:desc") {
        appState.activeTab = "for-you";
      }
    }
    if (fromYear !== null && parseFromYear(fromYear) !== "") {
      elements.fromYearInput.value = fromYear;
    }
    if (oa === "1") {
      elements.oaOnlyInput.checked = true;
    }
    if (br === "1") {
      elements.brOnlyInput.checked = true;
    }
    if (institution !== null && normalizeText(institution) !== "") {
      elements.institutionInput.value = normalizeText(institution);
    }
  }
}

function registerWorks(works) {
  let index = 0;

  while (index < works.length) {
    const work = works[index];
    let workId = "";
    if (work !== null && work !== undefined) {
      workId = normalizeText(work.id);
    }
    if (workId !== "") {
      appState.worksById.set(workId, work);
    }
    index = index + 1;
  }
}

function filterNewWorks(works) {
  const result = [];
  let index = 0;

  while (index < works.length) {
    const work = works[index];
    let workId = "";
    if (work !== null && work !== undefined) {
      workId = normalizeText(work.id);
    }
    if (workId !== "" && appState.worksById.has(workId) === false) {
      result.push(work);
    }
    index = index + 1;
  }

  return result;
}

function showToast(message) {
  const elements = getElements();

  if (appState.toastTimerId !== null) {
    window.clearTimeout(appState.toastTimerId);
  }
  elements.toast.textContent = message;
  elements.toast.className = "toast is-visible";
  appState.toastTimerId = window.setTimeout(function () {
    appState.toastTimerId = null;
    elements.toast.className = "toast";
    elements.toast.textContent = "";
  }, 2400);
}

function updateWorkCardState(workId) {
  const elements = getElements();
  const cards = elements.resultsList.querySelectorAll(".result-card");
  const isSaved = appState.savedWorks.has(workId);
  const isRead = appState.readIds.has(workId);
  let cardIndex = 0;

  while (cardIndex < cards.length) {
    const card = cards[cardIndex];
    if (card.getAttribute("data-work-id") === workId) {
      let cardClass = "result-card";
      if (isRead === true) {
        cardClass = "result-card is-read";
      }
      card.className = cardClass;

      const actions = card.querySelectorAll("[data-action]");
      let actionIndex = 0;
      while (actionIndex < actions.length) {
        const button = actions[actionIndex];
        const action = button.getAttribute("data-action");
        if (action === "toggle-save") {
          let saveClass = "card-action";
          let saveLabel = "Salvar";
          let savePressed = "false";
          if (isSaved === true) {
            saveClass = "card-action is-active";
            saveLabel = "Salvo";
            savePressed = "true";
          }
          button.className = saveClass;
          button.textContent = saveLabel;
          button.setAttribute("aria-pressed", savePressed);
        } else if (action === "toggle-read") {
          let readClass = "card-action";
          let readLabel = "Marcar como lido";
          let readPressed = "false";
          if (isRead === true) {
            readClass = "card-action is-active";
            readLabel = "Lido";
            readPressed = "true";
          }
          button.className = readClass;
          button.textContent = readLabel;
          button.setAttribute("aria-pressed", readPressed);
        }
        actionIndex = actionIndex + 1;
      }
    }
    cardIndex = cardIndex + 1;
  }
}

function markWorkAsRead(workId) {
  if (workId !== "" && appState.readIds.has(workId) === false) {
    appState.readIds.add(workId);
    persistReadIds();
    updateWorkCardState(workId);
    syncReadWork(workId, true);
  }
}

function toggleReadWork(workId) {
  let isRead = false;

  if (workId !== "") {
    if (appState.readIds.has(workId) === true) {
      appState.readIds.delete(workId);
      showToast("Marcado como não lido.");
    } else {
      appState.readIds.add(workId);
      isRead = true;
      showToast("Marcado como lido.");
    }
    persistReadIds();
    updateWorkCardState(workId);
    syncReadWork(workId, isRead);
  }
}

function toggleSavedWork(workId) {
  if (workId !== "") {
    const work = appState.worksById.get(workId) || appState.savedWorks.get(workId) || null;
    let isSavedNow = false;

    if (appState.savedWorks.has(workId) === true) {
      appState.savedWorks.delete(workId);
      showToast("Artigo removido dos salvos.");
    } else if (work !== null) {
      appState.savedWorks.set(workId, work);
      appState.worksById.set(workId, work);
      isSavedNow = true;
      showToast("Artigo salvo.");
    }
    persistSavedWorks();
    syncSavedWork(workId, work, isSavedNow);
    if (appState.activeTab === "saved") {
      renderSavedFeed();
    } else {
      updateWorkCardState(workId);
    }
  }
}

async function copyTextToClipboard(text, successMessage) {
  let copied = false;

  if (typeof navigator !== "undefined" && navigator.clipboard !== undefined && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch (error) {
      copied = false;
    }
  }

  if (copied === true) {
    showToast(successMessage);
  } else {
    showToast("Não foi possível copiar o link.");
  }
}

async function shareWork(workId) {
  const work = appState.worksById.get(workId) || appState.savedWorks.get(workId) || null;
  let workUrl = "";
  let title = "Artigo científico";
  let handled = false;

  if (work !== null) {
    workUrl = sanitizeUrl(getWorkLink(work));
    title = normalizeText(work.display_name);
    if (title === "") {
      title = "Artigo científico";
    }
  }
  if (workUrl === "") {
    workUrl = sanitizeUrl(workId);
  }

  if (workUrl !== "" && typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: title,
        url: workUrl
      });
      handled = true;
    } catch (error) {
      if (error !== null && error !== undefined && error.name === "AbortError") {
        handled = true;
      }
    }
  }

  if (handled === false && workUrl !== "") {
    await copyTextToClipboard(workUrl, "Link copiado.");
  }
}

function renderPreferenceChips() {
  const elements = getElements();
  const ids = Object.keys(SUBFIELD_NAMES);
  let html = "";
  let index = 0;

  while (index < ids.length) {
    const subfieldId = ids[index];
    let chipClass = "pref-chip";
    let pressed = "false";
    if (appState.preferredSubfields.includes(subfieldId) === true) {
      chipClass = "pref-chip is-selected";
      pressed = "true";
    }
    html = html +
      '<button type="button" class="' + chipClass + '" data-pref-subfield="' + escapeHtml(subfieldId) + '" aria-pressed="' + pressed + '">' +
        escapeHtml(SUBFIELD_NAMES[subfieldId]) +
      "</button>";
    index = index + 1;
  }

  elements.preferenceChips.innerHTML = html;
  updatePreferencesStatus();
}

function updatePreferencesStatus() {
  const elements = getElements();
  let text = "Abra “Temas” no topo para escolher assuntos e personalizar o feed.";

  if (appState.userId !== "") {
    text = "Nenhum tema escolhido ainda. Abra sua conta para escolher temas.";
  }

  if (appState.preferredSubfields.length > 0) {
    const names = [];
    let index = 0;
    while (index < appState.preferredSubfields.length) {
      const subfieldId = appState.preferredSubfields[index];
      if (SUBFIELD_NAMES[subfieldId] !== undefined) {
        names.push(SUBFIELD_NAMES[subfieldId]);
      }
      index = index + 1;
    }
    text = "Temas escolhidos: " + names.join(", ") + ".";
  }

  elements.preferencesStatus.textContent = text;
}

function updatePreferenceChip(subfieldId) {
  const elements = getElements();
  const chips = elements.preferenceChips.querySelectorAll("[data-pref-subfield]");
  let index = 0;

  while (index < chips.length) {
    const chip = chips[index];
    if (chip.getAttribute("data-pref-subfield") === subfieldId) {
      let chipClass = "pref-chip";
      let pressed = "false";
      if (appState.preferredSubfields.includes(subfieldId) === true) {
        chipClass = "pref-chip is-selected";
        pressed = "true";
      }
      chip.className = chipClass;
      chip.setAttribute("aria-pressed", pressed);
    }
    index = index + 1;
  }
}

function togglePreference(subfieldId) {
  if (subfieldId !== "" && SUBFIELD_NAMES[subfieldId] !== undefined) {
    const index = appState.preferredSubfields.indexOf(subfieldId);
    if (index >= 0) {
      appState.preferredSubfields.splice(index, 1);
    } else {
      appState.preferredSubfields.push(subfieldId);
    }
    persistPreferences();
    updatePreferenceChip(subfieldId);
    updatePreferencesStatus();
    savePreferencesToServer();
    if (appState.activeTab === "for-you") {
      triggerSearchNow();
    }
  }
}

function handlePreferencesClick(event) {
  const target = event.target;

  if (target !== null && target !== undefined && typeof target.closest === "function") {
    const chip = target.closest("[data-pref-subfield]");
    if (chip !== null) {
      togglePreference(chip.getAttribute("data-pref-subfield"));
    }
  }
}

function handleClearPreferences() {
  appState.preferredSubfields = [];
  persistPreferences();
  savePreferencesToServer();
  renderPreferenceChips();
  if (appState.activeTab === "for-you") {
    triggerSearchNow();
  }
}

function openAccountDialog(anchor) {
  const elements = getElements();
  appState.accountAnchor = anchor;
  if (appState.userId !== "") {
    elements.accountDialogKicker.textContent = "Sua conta";
    elements.accountSyncNote.textContent = "Sincronizado com sua conta.";
  } else {
    elements.accountDialogKicker.textContent = "Preferências do feed";
    elements.accountSyncNote.textContent = "Salvo apenas neste navegador.";
  }
  renderPreferenceChips();
  if (typeof elements.accountDialog.showModal === "function") {
    if (elements.accountDialog.open === false) {
      elements.accountDialog.showModal();
    }
  } else {
    elements.accountDialog.setAttribute("open", "");
  }
  positionAccountDialog();
}

function closeAccountDialog() {
  const elements = getElements();

  if (elements.accountDialog.open === true) {
    elements.accountDialog.close();
  } else {
    elements.accountDialog.removeAttribute("open");
  }
  appState.accountAnchor = null;
}

function handleAccountDialogClosed() {
  appState.accountAnchor = null;
}

function handleAccountTriggerClick(event) {
  let anchor = null;
  if (event !== null && event !== undefined && event.currentTarget !== null && event.currentTarget !== undefined) {
    anchor = event.currentTarget;
  }
  openAccountDialog(anchor);
}

function updateActiveTabUI() {
  const elements = getElements();
  let index = 0;

  while (index < elements.feedTabs.length) {
    const tab = elements.feedTabs[index];
    const tabName = tab.getAttribute("data-feed-tab");
    let isActive = false;
    let tabClass = "feed-tab";
    let selected = "false";
    if (tabName === appState.activeTab) {
      isActive = true;
      tabClass = "feed-tab is-active";
      selected = "true";
    }
    tab.className = tabClass;
    tab.setAttribute("aria-selected", selected);
    index = index + 1;
  }

  if (appState.activeTab === "saved") {
    elements.savedTools.hidden = false;
  } else {
    elements.savedTools.hidden = true;
  }

  if (appState.activeTab === "for-you") {
    elements.preferencesPanel.hidden = false;
  } else {
    elements.preferencesPanel.hidden = true;
  }
}

function updateAuthorFilterUI() {
  const elements = getElements();
  const name = normalizeText(appState.authorFilter.name);

  if (name === "" || elements.authorFilterBar === null || elements.authorFilterBar === undefined) {
    if (elements.authorFilterBar !== null && elements.authorFilterBar !== undefined) {
      elements.authorFilterBar.hidden = true;
    }
  } else {
    elements.authorFilterBar.hidden = false;
    elements.authorFilterName.textContent = name;
  }
}

function applyAuthorFilter(id, name) {
  const elements = getElements();

  elements.queryInput.value = "";
  elements.subfieldSelect.value = "";
  elements.fromYearInput.value = "";
  elements.oaOnlyInput.checked = false;
  updateYearError(validateFromYear(""));

  appState.authorFilter = {
    id: normalizeText(id),
    name: normalizeText(name)
  };
  updateAuthorFilterUI();
  if (appState.activeTab === "saved") {
    appState.activeTab = "for-you";
    updateActiveTabUI();
  }
  triggerSearchNow();
}

function clearAuthorFilter() {
  appState.authorFilter = { id: "", name: "" };
  updateAuthorFilterUI();
  triggerSearchNow();
}

function setActiveTab(tab) {
  if (FEED_TABS.includes(tab) === true && tab !== appState.activeTab) {
    appState.activeTab = tab;
    updateActiveTabUI();
    if (tab !== "saved") {
      savePreferencesToServer();
    }
    triggerSearchNow();
  }
}

function handleTabClick(event) {
  const button = event.currentTarget;
  let tab = "";

  if (button !== null && button !== undefined) {
    const value = button.getAttribute("data-feed-tab");
    if (value !== null && value !== undefined) {
      tab = value;
    }
  }

  if (tab !== "") {
    setActiveTab(tab);
  }
}

function renderSavedFeed() {
  const elements = getElements();
  const formState = readFormState(null, 1);
  const works = Array.from(appState.savedWorks.values());

  if (appState.activeController !== null) {
    appState.activeController.abort();
    appState.activeController = null;
  }
  appState.isLoading = false;
  appState.nextCursor = "";
  appState.nextPage = 0;
  appState.pendingRetry = "";
  appState.feedWorks = works;
  elements.searchBtn.disabled = false;
  elements.resultsSection.setAttribute("aria-busy", "false");
  updateTitle();
  syncUrl(formState);

  if (works.length === 0) {
    renderSavedEmpty();
  } else {
    renderResults(works);
  }
  appState.hasCompletedSearch = true;
  updateSavedMeta();
  updateLoadMoreState();
}

function exportSavedWorks() {
  const works = Array.from(appState.savedWorks.values());
  const payload = JSON.stringify(works, null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "opencsarticles-salvos.json";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showToast("Biblioteca exportada.");
}

async function handleImportSaved(event) {
  const input = event.target;
  let imported = 0;

  if (input.files !== null && input.files !== undefined && input.files.length > 0) {
    try {
      const text = await input.files[0].text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed) === true) {
        const importedIds = [];
        let index = 0;
        while (index < parsed.length) {
          const work = parsed[index];
          let workId = "";
          if (work !== null && work !== undefined && typeof work === "object") {
            workId = normalizeText(work.id);
          }
          if (workId !== "") {
            appState.savedWorks.set(workId, work);
            appState.worksById.set(workId, work);
            importedIds.push(workId);
            imported = imported + 1;
          }
          index = index + 1;
        }
        persistSavedWorks();
        syncSavedWorksBulk(importedIds);
        if (appState.activeTab === "saved") {
          renderSavedFeed();
        }
        showToast(String(imported) + " artigo(s) importado(s).");
      } else {
        showToast("Arquivo inválido: esperado uma lista de artigos.");
      }
    } catch (error) {
      showToast("Não foi possível importar o arquivo.");
    }
  }

  input.value = "";
}

async function requestFeedPage(cursorValue, pageValue, append) {
  const elements = getElements();
  const yearValidation = validateYearInput();

  if (yearValidation.isValid === true) {
    const requestId = appState.lastRequestId + 1;
    const formState = readFormState(cursorValue, pageValue);
    const appendMode = append === true;
    let shouldApply = false;

    if (appState.activeController !== null) {
      appState.activeController.abort();
    }
    const controller = new AbortController();
    appState.activeController = controller;
    appState.lastRequestId = requestId;
    appState.isLoading = true;
    elements.searchBtn.disabled = true;
    elements.resultsSection.setAttribute("aria-busy", "true");

    if (appendMode === false) {
      updateTitle();
      syncUrl(formState);
      if (appState.hasCompletedSearch === true) {
        renderUpdating();
      } else {
        renderLoading();
      }
    } else {
      renderLoadingMore();
    }
    updateLoadMoreState();

    const timeoutId = window.setTimeout(function () {
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    const response = await fetchMergedFeed(formState, controller.signal);
    window.clearTimeout(timeoutId);

    if (requestId === appState.lastRequestId) {
      shouldApply = true;
    }

    if (shouldApply === true) {
      if (appState.activeController === controller) {
        appState.activeController = null;
      }
      appState.isLoading = false;
      elements.searchBtn.disabled = false;
      elements.resultsSection.setAttribute("aria-busy", "false");

      if (response.ok === true) {
        let works = takeMergedWorks(PER_PAGE);

        if (formState.tab === "recent" || formState.tab === "for-you") {
          works = filterPublishedWorks(works);
        } else if (formState.tab === "embargo") {
          works = works.filter(function (work) {
            return getWorkPublicationState(work) === "embargo";
          });
        }

        const meta = { count: getMergedTotal() };
        let hasMore = false;

        if (appState.mergedBuffer.length > 0 || hasUnfetchedSource() === true) {
          hasMore = true;
        }

        appState.nextCursor = "";
        if (hasMore === true) {
          appState.nextPage = formState.page + 1;
        } else {
          appState.nextPage = 0;
        }

        if (appendMode === true) {
          const startIndex = appState.feedWorks.length;
          const newWorks = filterNewWorks(works);
          registerWorks(newWorks);
          appState.feedWorks = appState.feedWorks.concat(newWorks);
          appendResults(newWorks, startIndex);
        } else {
          registerWorks(works);
          appState.feedWorks = works;
          if (works.length === 0) {
            renderEmpty();
          } else {
            renderResults(works);
          }
          appState.hasCompletedSearch = true;
        }

        updateMeta(meta);
        appState.pendingRetry = "";

        if (response.warning !== "") {
          renderWarningBanner(response.warning);
        }

        updateLoadMoreState();
      } else {
        if (appendMode === true) {
          appState.pendingRetry = "more";
          renderErrorBanner(response.error);
        } else {
          appState.feedWorks = [];
          appState.nextCursor = "";
          appState.nextPage = 0;
          appState.pendingRetry = "search";
          appState.hasCompletedSearch = false;
          renderError(response.error);
          updateMeta({ count: 0 });
        }
        updateLoadMoreState();
      }
    }
  }
}

async function performSearch() {
  if (appState.activeTab === "saved") {
    renderSavedFeed();
  } else {
    resetMergedState();
    appState.feedWorks = [];
    appState.worksById = new Map();
    appState.nextCursor = "";
    appState.nextPage = 0;
    appState.pendingRetry = "";
    await requestFeedPage(null, 1, false);
  }
}

function loadMoreResults() {
  if (appState.activeTab !== "saved" && appState.isLoading === false) {
    if (appState.nextCursor !== "" && appState.nextCursor !== null && appState.nextCursor !== undefined) {
      requestFeedPage(appState.nextCursor, 1, true);
    } else if (appState.nextPage > 0) {
      requestFeedPage(null, appState.nextPage, true);
    }
  }
}

function cancelScheduledSearch() {
  if (appState.debounceTimerId !== null) {
    window.clearTimeout(appState.debounceTimerId);
    appState.debounceTimerId = null;
  }
}

function triggerSearchNow() {
  cancelScheduledSearch();
  performSearch();
}

function scheduleSearch() {
  cancelScheduledSearch();
  appState.debounceTimerId = window.setTimeout(function () {
    appState.debounceTimerId = null;
    performSearch();
  }, SEARCH_DEBOUNCE_MS);
}

function handleSearch(event) {
  event.preventDefault();
  triggerSearchNow();
}

function handleClear() {
  const elements = getElements();
  elements.queryInput.value = "";
  elements.subfieldSelect.value = "";
  elements.fromYearInput.value = "";
  elements.oaOnlyInput.checked = false;
  elements.brOnlyInput.checked = false;
  elements.institutionInput.value = "";
  appState.authorFilter = { id: "", name: "" };
  updateAuthorFilterUI();
  updateYearError(validateFromYear(""));
  savePreferencesToServer();
  triggerSearchNow();
}

function handleQueryInput() {
  const elements = getElements();
  const query = normalizeText(elements.queryInput.value);
  scheduleSearch();
  if (query !== "" && appState.activeTab === "saved") {
    setActiveTab("for-you");
  }
}

function handleFilterChange() {
  savePreferencesToServer();
  if (appState.activeTab === "saved") {
    setActiveTab("for-you");
  } else {
    triggerSearchNow();
  }
}

function handleYearInput() {
  const validation = validateYearInput();

  if (validation.isValid === true) {
    scheduleSearch();
  } else {
    cancelScheduledSearch();
  }
}

function handleYearChange() {
  const validation = validateYearInput();

  if (appState.activeTab === "saved") {
    savePreferencesToServer();
    setActiveTab("for-you");
  } else if (validation.isValid === true) {
    savePreferencesToServer();
    triggerSearchNow();
  } else {
    cancelScheduledSearch();
  }
}

function togglePreview(button) {
  const controlsId = button.getAttribute("aria-controls");

  if (controlsId !== null && controlsId !== undefined && controlsId !== "") {
    const preview = document.getElementById(controlsId);
    if (preview !== null) {
      const expanded = button.getAttribute("aria-expanded") === "true";
      if (expanded === true) {
        button.setAttribute("aria-expanded", "false");
        button.textContent = "Ver prévia";
        preview.hidden = true;
      } else {
        button.setAttribute("aria-expanded", "true");
        button.textContent = "Ocultar prévia";
        preview.hidden = false;
      }
    }
  }
}

function getWorkIdFromTarget(target) {
  let result = "";
  const card = target.closest(".result-card");

  if (card !== null) {
    result = normalizeText(card.getAttribute("data-work-id"));
  }

  return result;
}

function handleResultsListClick(event) {
  const target = event.target;

  if (target !== null && target !== undefined && typeof target.closest === "function") {
    const workId = getWorkIdFromTarget(target);
    const link = target.closest("a");
    const actionButton = target.closest("[data-action]");

    if (actionButton !== null) {
      const action = actionButton.getAttribute("data-action");
      let actionKey = action + ":" + workId;
      if (action === "author") {
        actionKey = "author:" + normalizeText(actionButton.getAttribute("data-author-id")) + ":" + normalizeText(actionButton.getAttribute("data-author-name"));
      }
      const now = Date.now();
      let shouldHandle = true;
      if (appState.lastActionKey === actionKey && now - appState.lastActionTime < 350) {
        shouldHandle = false;
      }
      if (shouldHandle === true) {
        appState.lastActionKey = actionKey;
        appState.lastActionTime = now;

        if (action === "author") {
          applyAuthorFilter(actionButton.getAttribute("data-author-id"), actionButton.getAttribute("data-author-name"));
        } else if (action === "toggle-preview") {
          togglePreview(actionButton);
          if (workId !== "") {
            markWorkAsRead(workId);
          }
        } else if (action === "clear-filters") {
          handleClear();
        } else if (action === "go-for-you") {
          setActiveTab("for-you");
        } else if (action === "toggle-save") {
          toggleSavedWork(workId);
        } else if (action === "toggle-read") {
          toggleReadWork(workId);
        } else if (action === "share-work") {
          shareWork(workId);
        }
      }
    } else if (link !== null && workId !== "") {
      markWorkAsRead(workId);
    }
  }
}

function handleStatusBannerClick(event) {
  const target = event.target;

  if (target !== null && target !== undefined && typeof target.closest === "function") {
    const actionButton = target.closest("[data-action]");
    if (actionButton !== null && actionButton.getAttribute("data-action") === "retry") {
      if (appState.pendingRetry === "more") {
        loadMoreResults();
      } else {
        triggerSearchNow();
      }
    }
  }
}

function handleLoadMoreClick() {
  loadMoreResults();
}

function handleHintChipClick(event) {
  const elements = getElements();
  const button = event.currentTarget;
  let query = "";

  if (button !== null && button !== undefined) {
    const value = button.getAttribute("data-query");
    if (value !== null && value !== undefined) {
      query = value;
    }
  }

  if (query !== "") {
    elements.queryInput.value = query;
    if (appState.activeTab === "saved") {
      appState.activeTab = "for-you";
      updateActiveTabUI();
    }
    triggerSearchNow();
  }
}

function bindHintChips() {
  const elements = getElements();
  let index = 0;

  while (index < elements.hintChips.length) {
    const chip = elements.hintChips[index];
    chip.addEventListener("click", handleHintChipClick);
    index = index + 1;
  }
}

function bindFeedTabs() {
  const elements = getElements();
  let index = 0;

  while (index < elements.feedTabs.length) {
    const tab = elements.feedTabs[index];
    tab.addEventListener("click", handleTabClick);
    index = index + 1;
  }
}

function createLoadMoreObserver() {
  if (typeof IntersectionObserver !== "undefined") {
    appState.loadMoreObserver = new IntersectionObserver(function (entries) {
      let index = 0;
      let shouldLoad = false;
      while (index < entries.length) {
        if (entries[index].isIntersecting === true) {
          shouldLoad = true;
        }
        index = index + 1;
      }
      if (shouldLoad === true) {
        loadMoreResults();
      }
    }, {
      rootMargin: "300px 0px"
    });
  }
}

function init() {
  const elements = getElements();

  loadLocalState();
  loadSourcePreferences();
  restoreStateFromUrl();
  applyTheme(resolveInitialTheme());
  updateActiveTabUI();
  updateAuthorFilterUI();
  renderPreferenceChips();
  syncSourceToggles();

  elements.themeToggle.addEventListener("click", handleThemeToggle);
  elements.form.addEventListener("submit", handleSearch);
  elements.clearBtn.addEventListener("click", handleClear);
  elements.queryInput.addEventListener("input", handleQueryInput);
  elements.subfieldSelect.addEventListener("change", handleFilterChange);
  elements.fromYearInput.addEventListener("input", handleYearInput);
  elements.fromYearInput.addEventListener("change", handleYearChange);
  elements.oaOnlyInput.addEventListener("change", handleFilterChange);
  elements.brOnlyInput.addEventListener("change", handleFilterChange);
  elements.institutionInput.addEventListener("input", scheduleSearch);
  if (elements.clearAuthorFilterBtn !== null && elements.clearAuthorFilterBtn !== undefined) {
    elements.clearAuthorFilterBtn.addEventListener("click", clearAuthorFilter);
  }
  elements.resultsList.addEventListener("click", handleResultsListClick);
  elements.statusBanner.addEventListener("click", handleStatusBannerClick);
  elements.loadMoreBtn.addEventListener("click", handleLoadMoreClick);
  elements.preferenceChips.addEventListener("click", handlePreferencesClick);
  elements.clearPreferencesBtn.addEventListener("click", handleClearPreferences);
  elements.guestTopicsBtn.addEventListener("click", handleAccountTriggerClick);
  elements.accountTrigger.addEventListener("click", handleAccountTriggerClick);
  elements.accountClose.addEventListener("click", closeAccountDialog);
  elements.accountDoneBtn.addEventListener("click", closeAccountDialog);
  elements.accountDialog.addEventListener("close", handleAccountDialogClosed);
  elements.accountDialog.addEventListener("click", handleAccountDialogClick);
  elements.exportSavedBtn.addEventListener("click", exportSavedWorks);
  elements.importSavedInput.addEventListener("change", handleImportSaved);
  elements.loginBtn.addEventListener("click", handleLoginClick);
  elements.signupBtn.addEventListener("click", handleSignupClick);
  elements.logoutBtn.addEventListener("click", handleLogout);
  elements.authForm.addEventListener("submit", handleAuthSubmit);
  elements.authDialog.addEventListener("cancel", handleAuthDialogCancel);
  elements.authDialog.addEventListener("click", handleAuthDialogClick);
  elements.authCancel.addEventListener("click", closeAuthDialog);
  elements.authSwitchMode.addEventListener("click", handleAuthSwitchMode);
  elements.authTopicChips.addEventListener("click", handleAuthTopicClick);
  elements.authOnboardingDone.addEventListener("click", handleAuthOnboardingDone);
  window.addEventListener("resize", handleViewportChange);
  window.addEventListener("scroll", handleViewportChange, { passive: true });

  bindHintChips();
  bindFeedTabs();
  bindSourceToggles();
  createLoadMoreObserver();
  createOgObserver();
  performSearch();
  initAuth();
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", init);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    escapeHtml,
    formatNumber,
    normalizeText,
    sanitizeUrl,
    parseFromYear,
    validateFromYear,
    getSortForTab,
    getArxivSort,
    buildApiUrl,
    buildArxivUrl,
    buildArxivCategoryExpression,
    buildArxivDateExpression,
    normalizeArxivId,
    buildArxivAbstractIndex,
    readArxivEntry,
    arxivEntryToWork,
    parseArxivDocument,
    getNextPage,
    getWorkDedupKey,
    getWorkSortDate,
    sortMergedWorks,
    mergeWorks,
    mergeWorkGroups,
    splitWorksByPublicationState,
    filterPublishedWorks,
    buildWorksHtmlWithStateSplit,
    getMergedTotal,
    getWorkLink,
    getOaInfo,
    formatAuthors,
    getAuthorIdentity,
    buildAuthorsHtml,
    getVenueName,
    getTopicTags,
    buildAbstractText,
    getSubfieldNumericId,
    workMatchesPreferences,
    scoreWork,
    sortWorksForYou,
    buildPreferencesRow,
    translateAuthError,
    renderTags,
    getTitleInitials,
    getSubfieldAbbreviation,
    getCoverTone,
    buildWorkCoverHtml
  };
}





