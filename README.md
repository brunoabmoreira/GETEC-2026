# GETEC 2026 — Que nunca nos falte conexão.

Frontend estático e responsivo, em HTML/CSS/JavaScript, sem npm, CDN ou build.
Projetado para a API Google Apps Script v2.1.0 que foi desenvolvida para este projeto.

## Configuração (obrigatória)

1. Abra `js/config.js`.
2. Substitua `COLE_AQUI_A_URL_EXEC_DO_APPS_SCRIPT` pela URL da implantação atual, terminada em `/exec`.
3. NÃO coloque senhas, hashes, tokens, segredos ou IDs de pastas privadas no repositório.
4. Opcionalmente personalize o texto de apresentação e informe um contato de recuperação de senha autorizado.
5. Defina a data de inauguração na aba `configuracoes`, em `data_inauguracao`. A página inicial usa esse valor para calcular os dias de conexão.

## Teste local

No terminal, dentro da pasta que contém index.html:

```bash
python -m http.server 8080 --bind 127.0.0.1
```

Abra http://localhost:8080/ (não abra o HTML via file://).
O aplicativo utiliza dados reais da API configurada. Não há login fictício nem modo de demonstração no site.

## Publicação no seu GitHub Pages

1. Crie um repositório pessoal (por exemplo, getec-2026).
2. Envie o **conteúdo** desta pasta à raiz do repositório: index.html, css/, js/, README.md e .nojekyll.
3. Nas configurações do repositório, abra Pages, selecione a origem de publicação por branch e a branch main, pasta /(root). Aguarde a publicação.
4. Abra a URL fornecida pelo GitHub Pages. Teste pelo celular e em uma janela anônima.
5. Só imprima o QR Code após conferir o endereço definitivo. Evite renomear o repositório depois.

O frontend não contém dados pessoais reais nem credenciais, apenas a URL pública do backend (quando preenchida), código, identidade visual e texto de apresentação. O GitHub Pages entrega esses arquivos ao navegador; o controle de acesso efetivo reside no Apps Script. Não inclua fotos pessoais nem caricaturas privadas como arquivos estáticos.

## Funcionalidades

- Login individual e troca obrigatória da senha inicial; alteração voluntária em Minha conta.
- Sessões de sete dias, conforme regra do backend: sessionStorage por padrão; localStorage apenas ao marcar "Continuar conectado". A senha não é persistida pelo código. Sair limpa a sessão local, sem revogar o token no servidor.
- Página inicial com texto, contador de dias e últimas publicações.
- Mural com filtros por autor e ano, cursor "Carregar mais", publicação, edição e exclusão próprias.
- Cápsulas com filtros por autor/situação, data de abertura, contagem regressiva e exclusão, incluindo as cápsulas reveladas no mural. Não permite editá-las.
- Galeria de fotos; compressão JPEG e miniatura no navegador, metadados, paginação, visualização ampliada, edição dos metadados e exclusão próprias. O backend conserva os arquivos excluídos. HEIC e outros formatos podem não ser suportados pelo navegador; nesse caso, converta para JPEG ou PNG.
- Equipe e caricaturas individuais autenticadas. Iniciais quando não há caricatura.
- Caricatura coletiva opcional: publique a caricatura como uma foto da galeria privada; copie o UUID **do registro na aba fotos** (não o ID do Drive) e defina `caricaturaColetivaFotoId` em js/config.js. Ela também aparecerá na galeria enquanto ativa. Nenhuma alteração no backend é necessária.
- Nenhuma curtida, reação, comentário encadeado ou cadastro público.

## Testes de aceitação antes da entrega das canecas

Use uma conta de teste/administrador e conteúdos fictícios, evitando dados pessoais.
- Acesso em janela anônima pelo endereço /exec e pelo GitHub Pages.
- Login inicial, restrição até troca de senha, login posterior, saída e sessão expirada.
- Mensagem própria: publicar, editar e excluir; tentar editar conteúdo de outra conta e confirmar a rejeição.
- Mensagens e fotos: mais de um lote, filtros por autor e ano, sem duplicações.
- Cápsula fechada: sem conteúdo no retorno; abrir apenas cápsula de teste via data da planilha; verificar mural e exclusão de ambas as situações.
- Galeria: enviar uma foto, confirmar JPEG e miniatura, editar descrição/data, excluir e tentar recuperar a imagem excluída. Confirme o Drive privado e teste telefone.
- Acessos sem token e tokens adulterados devem ser rejeitados pelo backend.

Mantenha a implantação atualizada (mesma URL /exec) e backups privados da planilha, fotos e código do Apps Script. Guarde o SEGREDO_SENHAS separadamente em local seguro. A senha inicial compartilhada permite tomada de conta antes da primeira ativação: acompanhe o primeiro acesso de todos. Oriente o uso de senha exclusiva. Revise as políticas de inatividade/quotas de tempos em tempos.

**Limitações:** este frontend não adiciona uma rota administrativa, recuperação automática por e-mail ou backup automático. O arquivamento/restauração e redefinição continuam no Apps Script/planilha. A API existente valida autoria e privacidade; imagens ou mensagens previamente copiadas por um membro não podem ser recolhidas. As operações de escrita não são repetidas automaticamente quando há erro de rede, para reduzir duplicações. Os textos, data de inauguração e caricaturas reais deverão ser finalizados por você. A URL da API é configurável e não foi fornecida.
