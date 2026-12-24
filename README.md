# OpenCSArticles

OpenCSArticles é um site minimalista ([opencsarticles.vercel.app](https://opencsarticles.vercel.app/)) para explorar artigos científicos de **Ciência da Computação** e seus subtemas, usando APIs públicas de fontes acadêmicas. Por padrão consulta [OpenAlex](https://openalex.org) e [arXiv](https://arxiv.org); a arquitetura suporta novas fontes (ex.: Semantic Scholar, Crossref e integrações institucionais) por adaptadores.

## O que o projeto faz

- Busca artigos por palavra-chave (com debounce e cancelamento de requisições antigas), mesclando os artigos das fontes habilitadas.
- Consulta o arXiv por proxy próprio (`api/arxiv.js`), já que `export.arxiv.org` não envia cabeçalhos CORS para o navegador.
- Filtra por subtemas de Ciência da Computação (IA, redes, visão computacional, engenharia de software, etc.).
- Organiza o conteúdo em um feed dinâmico com abas **Para você** e **Recentes**; artigos sem data de publicação são exibidos em seção separada.
- Carrega mais artigos por paginação + scroll infinito, com botão acessível “Carregar mais artigos” como alternativa.
- Permite escolher **temas preferidos**, que filtram e ranqueiam localmente o feed “Para você”; os temas são alterados pelo botão “Temas” no topo (ou pela própria conta, quando logado).
- Salva artigos e marca artigos como lidos, com ações de compartilhar, exportar e importar a biblioteca em JSON.
- Permite criar conta (e-mail e senha) para **sincronizar preferências, artigos salvos e lidos** entre dispositivos via Supabase, mantendo `localStorage` como fallback para quem não está logado.
- Após criar a conta, oferece uma etapa para selecionar **temas de interesse** e montar o feed “Para você” já na primeira visita.
- Permite filtrar por ano inicial (validado entre 1900 e o ano atual) e por acesso aberto.
- Exibe metadados úteis: autores, veículo, ano, contagem de citações, tópicos e links (DOI/OpenAlex/acesso aberto).
- Mostra uma **prévia do artigo** com o resumo científico quando disponível no OpenAlex, ao passar o mouse sobre o título ou pelo botão “Ver prévia”.
- Mantém a busca sincronizada com a URL, permitindo compartilhar e recarregar a mesma consulta.
- Possui estados de carregamento, erro com botão de nova tentativa e estado vazio com ação para limpar filtros.
- Possui **modo noturno** com botão no cabeçalho e persistência em `localStorage`; o tema claro é o padrão na primeira visita.

## Como executar

Como é um site estático, basta abrir o arquivo `index.html` no navegador.

Alternativa (recomendada) com um servidor local:

```bash
npm run dev
```

Depois acesse:

```text
http://localhost:8000
```

O `npm run dev` é necessário para usar as fontes que dependem de proxy em desenvolvimento (ex.: **arXiv**): ele serve os arquivos estáticos e emula `/api/*`. Com `python3 -m http.server` as fontes sem CORS/proxy podem não funcionar.

## Testes

Os testes unitários cobrem as funções puras de consulta, validação, formatação e prévia:

```bash
npm test
```

Equivale a:

```bash
node --test tests
```

## Estrutura

```text
.
├── index.html                 # Estrutura da página
├── styles.css                 # Estilos (layout responsivo, temas claro e noturno)
├── app.js                     # Integração com fontes, estado e renderização
├── openalex-config.js         # Configuração pública opcional do OpenAlex (chave e mailto)
├── arxiv-config.js            # Configuração do proxy do arXiv
├── crossref-config.js         # Configuração do Crossref (fonte opcional)
├── doaj-config.js             # Configuração do DOAJ (fonte opcional)
├── datacite-config.js         # Configuração do DataCite (fonte opcional)
├── api/
│   └── arxiv.js               # Função Vercel: proxy do arXiv (CORS)
├── dev-server.js              # Servidor local que emula os proxies em /api/*
├── supabase-config.js         # URL e chave publishable pública do Supabase
├── supabase/
│   └── migrations/
│       └── 20261218000000_init.sql  # Tabelas, índices, trigger e políticas RLS
├── tests/
│   └── app.test.js            # Testes unitários com node:test
├── package.json               # Scripts de testes e servidor local (sem dependências)
└── README.md
```

## Contas e sincronização (Supabase)

O projeto usa o Supabase para autenticação e banco Postgres, sem backend próprio:

- **Auth**: cadastro/login por e-mail e senha, sessão persistida pelo `@supabase/supabase-js` via CDN.
- **Tabelas**: `user_preferences`, `saved_works` e `read_works`, todas com **Row Level Security** (`auth.uid() = user_id`) e acesso revogado para `anon`.
- **Sincronização**: ao entrar, o frontend mescla os dados locais com os da conta e envia o que faltar; alterações posteriores de preferências, salvos e lidos são gravadas no Supabase.
- **Fallback local**: sem login (ou se o SDK não carregar), preferências, salvos e lidos continuam funcionando em `localStorage`.
- **Configuração pública**: `supabase-config.js` contém apenas a URL do projeto e a chave `publishable`/`anon`, que são próprias para o frontend. Nunca coloque a `service_role` ou a senha do banco no repositório.

> Se a senha do banco ou uma chave secreta for exposta, faça o reset no dashboard do Supabase e revise as políticas RLS.

## Melhorias implementadas

### Feed dinâmico

- **Abas de feed**: `Para você` (personalizado) e `Recentes` (data de publicação); `Salvos` (biblioteca local).
- **Paginação + scroll infinito**: sem chave de API, o feed usa paginação básica do OpenAlex (`page`) até o limite de 10.000 resultados, funcionando por padrão sem configuração. Com uma chave gratuita em `openalex-config.js`, passa a usar `cursor` (permitindo passar de 10.000 resultados) e aproveita o orçamento diário maior da chave. O `IntersectionObserver` dispara novas páginas automaticamente e o botão “Carregar mais artigos” funciona como fallback acessível.
- **Ranking local do “Para você”**: combina afinidade com temas preferidos, recência, citações (escala logarítmica), acesso aberto e desempate por citações.
- **Temas preferidos**: chips de subtemas de Ciência da Computação persistidos em `localStorage` e sincronizados na conta; quando há preferências e nenhuma categoria manual selecionada, a consulta usa os subcampos escolhidos com OR.
- **Salvar e lido**: botões nos cards com atualização otimista, estado visual e persistência local + Supabase; abrir links ou expandir a prévia marca o artigo como lido.
- **Compartilhar**: usa a Web Share API quando disponível e cai para cópia do link na área de transferência.
- **Capa gerada localmente**: cada artigo ganha uma capa editorial determinística com paleta, monograma do título, ano e sigla do subcampo, sem imagens externas e adaptada aos temas claro e noturno.
- **Exportar/importar biblioteca**: os artigos salvos podem ser baixados e reimportados como JSON.
- **Retry preservando o feed**: erro ao carregar “mais” itens mantém os cards já exibidos e oferece nova tentativa sem perder a posição.

### Robustez e correção de estado

- **Cancelamento de requisições concorrentes e timeout**: cada busca cancela a requisição anterior e usa `AbortController` com timeout de 15 s, evitando skeleton infinito e desperdício de requisições.
- **Validação real do ano**: o campo `A partir de` aceita apenas inteiro de 4 dígitos entre 1900 e o ano atual, mostra mensagem de erro acessível e não dispara consultas com valores parciais. O `max` do input é atualizado dinamicamente.
- **Correção do selo/link de acesso aberto**: o link “Ler acesso aberto” só aparece quando o artigo é realmente aberto; `best_oa_location` é usado apenas como fallback para artigos abertos.
- **Retry sem perder o feed**: erro ao buscar uma nova consulta oferece “Tentar novamente”; erro ao carregar mais mantém os cards já exibidos.
- **Cache de respostas**: respostas são cacheadas em memória por URL (limite de 30 entradas), reduzindo chamadas repetidas ao voltar para filtros/páginas já consultados.
- **URLs externas validadas**: links vindos da API só são usados se forem `http:` ou `https:`.
- **Sincronização tolerante a falhas**: erros de sessão ou sincronização mostram aviso e mantêm os dados locais sem travar o feed.

### Experiência de uso

- **URL sincronizada**: parâmetros `q`, `subfield`, `tab`, `from` e `oa` são gravados na URL via `history.replaceState` e restaurados ao carregar ou recarregar a página.
- **Atualização sem apagar resultados**: na primeira busca aparece o skeleton; nas buscas seguintes os resultados anteriores ficam visíveis com opacidade reduzida e `aria-busy`, evitando “pisca-pisca”.
- **Mensagens de erro mais específicas**: diferencia HTTP 400, 401, 429 (incluindo limite diário do OpenAlex), 5xx, timeout e falha de conexão.
- **Estado vazio acionável**: inclui botão “Limpar filtros”.
- **Polite pool do OpenAlex**: preencha `mailto` em `openalex-config.js` para enviar o parâmetro `mailto` e entrar no polite pool da API.

### Prévia dos artigos

A prévia usa o campo `abstract_inverted_index` retornado pelo OpenAlex. O resumo é reconstruído pela posição das palavras e exibido em um bloco expansível no card, com botão **“Ver prévia” / “Ocultar prévia”** (`aria-expanded` e `aria-controls`).

Limitações dessa prévia:

- Depende de o artigo ter resumo indexado no OpenAlex; quando não há resumo, o botão não é exibido.
- É uma prévia **textual do resumo**, não o texto completo nem o PDF.
- Para artigos de acesso aberto, o link “Ler acesso aberto” continua levando à página/PDF indicado pelo OpenAlex.
- Uma prévia com PDF embutido ou texto completo exigiria backend/proxy ou integração com outras fontes (por exemplo, Unpaywall, Crossref, Semantic Scholar), além de atenção a CORS e aos termos de uso de cada fonte.

### Acessibilidade

- `aria-busy` na seção de resultados durante carregamento e `aria-live="polite"` na contagem de resultados.
- `aria-label` contextual nos links repetidos (“DOI”, “OpenAlex”, “Ler acesso aberto”), incluindo o título do artigo.
- Foco visível (`:focus-visible`) para botões, links, chips, inputs e selects.
- Contraste ajustado para textos pequenos e estilos de erro acessíveis com `role="alert"`.
- Botões de prévia com estado expandido/colapsado anunciado por leitores de tela.

### Qualidade

- Funções puras exportadas condicionalmente para testes em Node sem alterar o funcionamento no navegador.
- Testes unitários com `node:test`, sem dependências externas.
- Remoção de CSS morto e substituição de `transition: all` por propriedades específicas.

## Fontes de dados

O motor de busca usa um registro de **adaptadores por fonte** (`getSourceRegistry()` em `app.js`). Cada fonte habilitada implementa: montagem de URL, fetch/parse, normalização para o formato interno de `work`, paginação e regra de exaustão. Os resultados são mesclados por data e deduplicados por DOI/título.

### OpenAlex (padrão)

- https://api.openalex.org/works
- Base em Ciência da Computação (`primary_topic.field.id:17`) e refino por subcampos do OpenAlex.
- Paginação por `cursor` (com chave) ou por `page` (sem chave).

### arXiv (padrão)

- https://export.arxiv.org/api/query (via proxy `api/arxiv.js`, por CORS).
- Sem cadastro/chave. Categorias OpenAlex são mapeadas para categorias arXiv (`cs.*`).
- Paginação por `start`/`max_results` (offset).



Detalhes da integração:

- As fontes são **mescladas**: cada busca consulta as fontes habilitadas em paralelo e intercala os resultados por data (mais recentes primeiro), removendo duplicatas por DOI ou título.
- A paginação é independente por fonte (cursor, página ou offset), controlada pelo estado genérico de cada adaptador.
- Erros de uma fonte não derrubam a busca: os resultados das outras fontes são mantidos e um aviso é exibido.
- A aba **Recentes** lista apenas artigos publicados (data de publicação até hoje); artigos em embargo (data futura) e sem data de publicação não aparecem nela.
- Para o arXiv, submissões não entram na aba de embargo (não há data futura).

### Autores clicáveis

Os nomes dos autores nos cards são clicáveis. Ao clicar em um nome, a busca passa a filtrar pelas artigos daquele autor, nas duas fontes:

- OpenAlex: filtra por `authorships.author.id` (quando o autor tem ID) ou por `raw_author_name.search` (por nome).
- arXiv: filtra por `au:"<nome>"`.

O filtro ativo aparece em uma barra removível. O parâmetro de URL `author_id` (e/ou `author_name`) restaura o filtro ao recarregar a página.

Atribuição exigida pelos termos de uso: **“Thank you to arXiv for use of its open access interoperability.”**

Documentação oficial: https://info.arxiv.org/help/api/index.html

## Deploy no Vercel

O projeto é um site estático puro (sem build e sem dependências de runtime). Para publicar:

1. Importe o repositório no Vercel.
2. Framework preset: **Other**.
3. Build command: vazio (ou `echo "sem build"`).
4. Output directory: `.` (raiz do projeto).

O Vercel detecta automaticamente os arquivos em `api/` como Serverless Functions (ex.: `/api/arxiv`). Nenhuma configuração adicional é necessária; confirme apenas que as funções aparecem na aba **Functions** do deploy.

### Variáveis de ambiente

**Nenhuma é obrigatória.** A URL e a chave publishable do Supabase já estão em `supabase-config.js`, e essa chave é pública por design. Não adicione `SUPABASE_SERVICE_ROLE_KEY`, senha do banco ou `service_role` no frontend nem em variáveis expostas.

Se quiser usar outra instância do Supabase, basta editar `supabase-config.js` antes do deploy.

A chave de API do OpenAlex é **opcional**: sem ela, o site funciona com paginação básica e o orçamento gratuito compartilhado do OpenAlex. Para aumentar o limite diário e liberar cursor paging, crie uma chave gratuita em <https://openalex.org/settings/api-key> e preencha `apiKey` em `openalex-config.js`. Como o site é estático, essa chave fica visível no frontend; use uma chave própria e rotacione-a se necessário.

### Configuração do Supabase Auth para produção

No dashboard do Supabase, em **Authentication → URL Configuration**:

- **Site URL**: `https://opencsarticles.vercel.app`
- **Redirect URLs**: adicione `https://opencsarticles.vercel.app/**` (e `http://localhost:8000/**` para desenvolvimento local).

Isso é necessário porque o cadastro usa confirmação por e-mail e o link enviado redireciona de volta para o site.

## Observações e limitações

- O OpenAlex possui limites de uso para requisições sem chave de API. Para uso mais intenso, consulte: https://openalex.org/settings/api
- Não há backend próprio: o frontend consulta o OpenAlex diretamente e usa o Supabase (Auth + PostgREST com RLS) para contas. Por isso a chave publishable fica no frontend; a segurança dos dados depende das políticas RLS.
- O feed usa paginação por cursor quando há chave do OpenAlex e paginação básica por página sem chave (limitada a 10.000 resultados pelo OpenAlex).
- A sincronização com a URL usa `replaceState`, priorizando links compartilháveis e recarregamento; não cria uma entrada de histórico para cada busca.
- Salvos, lidos e temas preferidos usam `localStorage` como cópia/fallback local e são sincronizados na conta quando há login.
- Novas contas exigem confirmação de e-mail por padrão no Supabase; o usuário só terá sessão após clicar no link de confirmação (a menos que a confirmação automática seja habilitada no dashboard).
- As fontes IBM Plex ainda são carregadas do Google Fonts.
