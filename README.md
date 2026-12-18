# OpenCC

OpenCC é um site minimalista para explorar artigos científicos de **Ciência da Computação** e seus subtemas, usando a API pública do [OpenAlex](https://openalex.org).

## O que o projeto faz

- Busca artigos por palavra-chave (com debounce e cancelamento de requisições antigas).
- Filtra por subtemas de Ciência da Computação (IA, redes, visão computacional, engenharia de software, etc.).
- Organiza o conteúdo em um feed dinâmico com abas **Para você**, **Recentes**, **Mais citados** e **Salvos**.
- Carrega mais artigos por **cursor + scroll infinito**, com botão acessível “Carregar mais artigos” como alternativa.
- Permite escolher **temas preferidos**, que filtram e ranqueiam localmente o feed “Para você”.
- Salva artigos e marca artigos como lidos no próprio navegador (`localStorage`), com ações de compartilhar, exportar e importar a biblioteca em JSON.
- Permite filtrar por ano inicial (validado entre 1900 e o ano atual) e por acesso aberto.
- Exibe metadados úteis: autores, veículo, ano, contagem de citações, tópicos e links (DOI/OpenAlex/acesso aberto).
- Mostra uma **prévia do artigo** com o resumo científico quando disponível no OpenAlex.
- Mantém a busca sincronizada com a URL, permitindo compartilhar e recarregar a mesma consulta.
- Possui estados de carregamento, erro com botão de nova tentativa e estado vazio com ação para limpar filtros.

## Como executar

Como é um site estático, basta abrir o arquivo `index.html` no navegador.

Alternativa (recomendada) com um servidor local:

```bash
python3 -m http.server 8000
```

Depois acesse:

```text
http://localhost:8000
```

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
├── index.html          # Estrutura da página
├── styles.css          # Estilos (layout minimalista e responsivo)
├── app.js              # Integração com o OpenAlex, estado e renderização
├── tests/
│   └── app.test.js     # Testes unitários com node:test
├── package.json        # Script de testes (sem dependências de runtime)
└── README.md
```

## Melhorias implementadas

### Feed dinâmico

- **Abas de feed**: `Para você` (personalizado), `Recentes` (data de publicação), `Mais citados` (citações) e `Salvos` (biblioteca local).
- **Cursor + scroll infinito**: em vez de paginação numerada, o feed usa `cursor` do OpenAlex, acumulando resultados e evitando o limite de 10.000 itens da paginação por página. O `IntersectionObserver` dispara novas páginas automaticamente e o botão “Carregar mais artigos” funciona como fallback acessível.
- **Ranking local do “Para você”**: combina afinidade com temas preferidos, recência, citações (escala logarítmica), acesso aberto e desempate por citações.
- **Temas preferidos**: chips de subtemas de Ciência da Computação persistidos em `localStorage`; quando há preferências e nenhuma categoria manual selecionada, a consulta usa os subcampos escolhidos com OR.
- **Salvar e lido**: botões nos cards com atualização otimista, estado visual e persistência local; abrir links ou expandir a prévia marca o artigo como lido.
- **Compartilhar**: usa a Web Share API quando disponível e cai para cópia do link na área de transferência.
- **Exportar/importar biblioteca**: os artigos salvos podem ser baixados e reimportados como JSON.
- **Retry preservando o feed**: erro ao carregar “mais” itens mantém os cards já exibidos e oferece nova tentativa sem perder a posição.

### Robustez e correção de estado

- **Cancelamento de requisições concorrentes e timeout**: cada busca cancela a requisição anterior e usa `AbortController` com timeout de 15 s, evitando skeleton infinito e desperdício de requisições.
- **Correção do debounce na paginação**: o timer pendente é cancelado ao trocar de página, impedindo que uma busca digitada volte para a página 1 depois de paginar.
- **Validação real do ano**: o campo `A partir de` aceita apenas inteiro de 4 dígitos entre 1900 e o ano atual, mostra mensagem de erro acessível e não dispara consultas com valores parciais. O `max` do input é atualizado dinamicamente.
- **Correção do selo/link de acesso aberto**: o link “Ler acesso aberto” só aparece quando o artigo é realmente aberto; `best_oa_location` é usado apenas como fallback para artigos abertos.
- **Ordenação preservada**: digitar ou limpar a busca altera a ordenação padrão somente se o usuário ainda não tiver escolhido uma ordenação manualmente.
- **Paginação após erro**: o estado volta para a página 1 de forma consistente e o erro oferece “Tentar novamente”.
- **Paginação limitada**: a navegação respeita o limite de 10.000 resultados da paginação por `page` do OpenAlex e evita páginas fora desse intervalo.
- **Cache de respostas**: respostas são cacheadas em memória por URL (limite de 30 entradas), reduzindo chamadas repetidas ao voltar para filtros/páginas já consultados.
- **URLs externas validadas**: links vindos da API só são usados se forem `http:` ou `https:`.

### Experiência de uso

- **URL sincronizada**: parâmetros `q`, `subfield`, `tab`, `from` e `oa` são gravados na URL via `history.replaceState` e restaurados ao carregar ou recarregar a página.
- **Atualização sem apagar resultados**: na primeira busca aparece o skeleton; nas buscas seguintes os resultados anteriores ficam visíveis com opacidade reduzida e `aria-busy`, evitando “pisca-pisca”.
- **Mensagens de erro mais específicas**: diferencia HTTP 400, 429, 5xx, timeout e falha de conexão.
- **Estado vazio acionável**: inclui botão “Limpar filtros”.
- **Polite pool do OpenAlex**: basta preencher a constante `OPENALEX_MAILTO` no topo de `app.js` para enviar o parâmetro `mailto` e entrar no polite pool da API.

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

## Fonte de dados

Os dados são consultados diretamente da API do OpenAlex:

- https://api.openalex.org/works

O projeto usa o campo de Ciência da Computação (`primary_topic.field.id:17`) como base e permite refinar por subcampos (subfields) do próprio OpenAlex.

## Observações e limitações

- O OpenAlex possui limites de uso para requisições sem chave de API. Para uso mais intenso, consulte: https://openalex.org/settings/api
- Este projeto não possui backend; toda a consulta, o feed, os salvos e os temas preferidos ficam no navegador.
- O feed usa paginação por cursor do OpenAlex; o botão/scroll infinito carrega os próximos lotes até o fim dos resultados.
- A sincronização com a URL usa `replaceState`, priorizando links compartilháveis e recarregamento; não cria uma entrada de histórico para cada busca.
- Salvos, lidos e temas preferidos usam `localStorage`: ficam restritos ao dispositivo/navegador e são exportáveis/importáveis em JSON (salvos).
- As fontes IBM Plex ainda são carregadas do Google Fonts.
