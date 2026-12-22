# Site Cayus (C4yus/c4yus.github.io, GitHub Pages)

Site estático, sem build de JS. Publicado em https://c4yus.github.io/ (repositório renomeado de cayus-livros a 20 nov 2026)
Secções: Livros, Vídeos, Modelos 3D. O João responde em português de Portugal; o texto do site é em inglês.

## Antes de mexer
1. Ler `MARCA.md` (cores, tipos, regras). O site tem de ficar com um toque de steampunk (pedido do João, 20 nov 2026), sem perder o contraste 4,5:1 nem as regras da marca.
2. As páginas `livros/<slug>/index.html` são GERADAS por `python3 tools/build_books.py`. Nunca editar à mão: alterar a lista `BOOKS` no script e correr o build.
3. As restantes páginas (`index.html`, `livros/index.html`, `videos/`, `modelos/`) são editadas à mão.

## Skill unslop (instalada a 28/11, revista: sem chamadas externas)
Usar só em **modo polish** (o site tem marca própria): corrigir o que a auditoria encontrar, sem inventar direção nova. `MARCA.md` e o pedido do João mandam sobre o unslop: o steampunk fica (engrenagens a rodar encaixadas e o CAYUS a imprimir são "motion que explica", não slop), cores e tipos da marca não mudam. Mostrar a auditoria ao João antes de editar. 28/11: pontos 1-4 aplicados (texto honesto sobre IA, rebites só nas salas e placas, sem bordas de latão nas capas e amostras, vapor e chama param depois da impressão, espaçamentos múltiplos de 4). Ponto 5 (28/11): peso 800 só no logótipo, no CAYUS da impressora e nos h1; o resto a 700. Cópia revista em `skills_externas\site\unslop` (licença CC BY 4.0, manter o crédito a @heydamir).

## Ferramentas
| Ficheiro | Para que serve | Como se corre |
|---|---|---|
| `tools/build_books.py` | gera as 4 páginas de livro a partir de `BOOKS` | `python3 tools/build_books.py` (raiz do repo) |
| `tools/imagem_partilha.html` | imagem de partilha 1200x630 (`img/partilha.png`, og:image da página inicial), feita com a impressora do `index.html` | `"C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --hide-scrollbars --window-size=1200,630 --virtual-time-budget=3000 --screenshot=C:\googledrive\claude\projectos\site-cayus\img\partilha.png file:///C:/googledrive/claude/projectos/site-cayus/tools/imagem_partilha.html`; se a impressora do index mudar, refazer o html |
| `tools/testar_vinis.html` | testa o reconhecimento de capas da app dos vinis (`v-oljj43beuj/`) com capas e fotos falsas: acertos, trocas, "talvez", capas diferentes no mesmo sítio da mesma mesa (erro de 10/12/2026) e velocidade | abrir no Chrome com duplo clique (ou `chrome --headless=new --virtual-time-budget=600000 --dump-dom file:///.../tools/testar_vinis.html`); o título diz OK ou FALHOU. Correr sempre que mudar `core.js` ou os limites SURE/MAYBE (ou CONF_NAO/CONF_OK da confirmação em `core.js`) |
| `tools/testar_pesquisa.js` | testa a pesquisa por nome da app dos vinis (`v-oljj43beuj/pesquisa.js`): erros de escrita, acentos, maiúsculas, ordem dos resultados | `node tools/testar_pesquisa.js` (raiz do repo; sai com 1 se falhar). Correr sempre que mudar `pesquisa.js` |
| `tools/testar_musica.js` | testa as funções de música da app dos vinis (`v-oljj43beuj/musica.js`): escolha do álbum na Apple, faixas e lados, sugestão do dia, resumo, ligações | `node tools/testar_musica.js` (raiz do repo). Correr sempre que mudar `musica.js` |
| `tools/testar_app_vinis.js` | teste completo da app dos vinis num iPhone simulado (Playwright), com a Apple e o MusicBrainz simulados, sem rede e modo escuro; capturas em `~/vinis-teste` | `python3 -m http.server 8765` na raiz e `node tools/testar_app_vinis.js`; termina com TUDO OK. Correr antes de publicar mudanças na app |
| `tools/vinis_versoes.py` | versões da app dos vinis: Casa (`v-oljj43beuj/`, a da mulher do Cayus) e Testes (`t-q7m2xk9vbe/`), com base de dados, chaves e cache separadas | `python3 tools/vinis_versoes.py teste` (Casa -> Testes), `promover` (Testes -> Casa, só com o sim do Cayus; exige subir a cache), `verificar` |
| `tools/testar_versoes_vinis.js` | confirma num iPhone simulado que a versão de Testes nunca mexe nos discos, na chave do Gemini nem na cache da de Casa | `python3 -m http.server 8765` na raiz e `node tools/testar_versoes_vinis.js`; termina com TUDO OK |
| `tools/testar_atualizacao_vinis.js` | prova que atualizar a app de Casa não perde discos: cria discos com a versão que está no ar, troca pela de Testes promovida e compara campo a campo, também sem rede a meio da atualização | `node tools/testar_atualizacao_vinis.js` (raiz do repo; TUDO OK). Correr sempre antes de `promover` |
| `tools/verificar_site.py` | verifica estrutura, SEO, acessibilidade, links, Amazon, sitemap, contraste, CSS, livros == build | `python3 -I tools/verificar_site.py` (sai com 1 se houver ERRO) |

## Novo livro
1. Acrescentar o dict em `BOOKS` (slug, ASIN, textos, capa).
2. Capa em `img/<slug>.jpg` e 4 amostras `img/samples/<slug>-1..4.jpg`.
3. Correr o build; acrescentar o livro em `livros/index.html` e a URL em `sitemap.xml`.
4. Correr o verificador.

## Quando está pronto (passar item a item, dizer no relatório o que foi verificado)
- [ ] `python3 -I tools/verificar_site.py` termina com 0 erros (ler a saída, não só o código de saída)
- [ ] Se mexi no CSS ou em cores: contraste dos pares novos calculado (>= 4,5:1) e cores dentro da paleta
- [ ] Vi a página em telemóvel, tablet e PC (skill `revisao-visual-site`) e li a consola sem erros
- [ ] Auditoria SEO/acessibilidade/conversão feita (skill `auditoria-site`) quando a mudança é grande
- [ ] Links "Buy on Amazon" abrem o ASIN certo
- [ ] Só depois de o João dizer sim: publicar (skill `publicar-site`) e abrir o URL público para provar que está no ar

## Regras
- Publicar só com o sim do João. Mostrar primeiro o que muda.
- Sem gradientes decorativos (exceto o wordmark listrado), sem cartões todos iguais, movimento reduzido respeitado, foco visível.
- Arte e nome StarNet não se reutilizam. Imagens pesadas e chaves nunca vão para o repositório.
- Não editar o repositório privado `cayus-projetos` a partir daqui.
- App dos vinis (regra do Cayus, 20/12/2026): tudo o que é novo entra primeiro na versão de Testes (`t-q7m2xk9vbe/`), testa-se lá (`VINIS_BASE=http://localhost:8765/t-q7m2xk9vbe/ node tools/testar_app_vinis.js`) e só passa para a de Casa com `tools/vinis_versoes.py promover` depois do sim dele. A versão de Casa nunca pede login nem pagamento. A versão comercial (The Vinyl Collectors, com login) vive noutro repositório.
- App dos vinis, código novo que a página precisa ao abrir: pôr no `index.html`, ou carregar só quando se usa (como `zxing.min.js`). A página vem da rede mas os outros `.js` vêm da cache antiga na 1.ª abertura depois de uma atualização.
- Skills e plugins: nenhum pode enviar dados para fora (regra do João, 22 nov 2026). Se for bom mas enviar, escrever uma versão nossa só local; na dúvida, escrever sempre a nossa. Ver skill `regras-skills-cayus` e `.claude/LISTA-SKILLS.md`.
