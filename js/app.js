"use strict";
(() => {
  const C = window.GETEC_CONFIG;
  const app = document.getElementById("app");
  const modal = document.getElementById("modal");
  const modalBody = document.getElementById("modal-corpo");
  const STORAGE = "getec2026.sessao.v2";
  const defaults = {
    fuso_horario: "America/Fortaleza",
    mural_ativo: true,
    capsulas_ativas: true,
    galeria_ativa: true,
    limite_caracteres_mensagem: 5000,
    limite_caracteres_capsula: 5000,
    limite_caracteres_descricao_foto: 1000,
    resolucao_maxima_foto: 1920,
    resolucao_miniatura: 400,
    tamanho_maximo_foto_mb: 5,
  };
  const state = {
    token: null,
    user: null,
    remember: false,
    config: { ...defaults },
    members: [],
    generation: 0,
    page: null,
  };
  const routes = {
    inicio: ["Início", "⌂"],
    mural: ["Mural", "▤"],
    capsulas: ["Cápsulas", "⌛"],
    galeria: ["Galeria", "▧"],
    equipe: ["Equipe", "♧"],
  };
  const areas = {
    COORDENACAO: ["Coordenação", "coord"],
    DESENVOLVIMENTO: ["Desenvolvimento", "dev"],
    INFRAESTRUTURA: ["Infraestrutura", "infra"],
    DADOS: ["Dados", "data"],
  };
  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const isoDate = (d = new Date()) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: state.config.fuso_horario || defaults.fuso_horario,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(d);
    return ["year", "month", "day"]
      .map((k) => parts.find((p) => p.type === k).value)
      .join("-");
  };
  const tomorrow = () => {
    const d = new Date(isoDate() + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  };
  const dateOnly = (s) => {
    const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? m[3] + "/" + m[2] + "/" + m[1] : "";
  };
  function dateTime(s, short = false) {
    if (!s) return "";
    const d = new Date(s);
    if (isNaN(d)) return "";
    return new Intl.DateTimeFormat("pt-BR", {
      timeZone: state.config.fuso_horario || defaults.fuso_horario,
      dateStyle: short ? "short" : "long",
      ...(!short ? { timeStyle: "short" } : {}),
    }).format(d);
  }
  const openDate = (s) => {
    try {
      return dateOnly(isoDate(new Date(s)));
    } catch {
      return "Data indisponível";
    }
  };
  const own = (r) =>
    !!state.user &&
    String(r.integrante_id) === String(state.user.integrante_id);
  const initials = (name) =>
    String(name || "GETEC")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .filter((_, i, arr) => i === 0 || i === arr.length - 1)
      .map((x) => x[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  const ico = (x) =>
    '<span class="ico" aria-hidden="true">' + esc(x) + "</span>";
  const mark = () =>
    '<div class="marca"><span class="marca-pontos" aria-hidden="true"><i></i><i></i><i></i></span> GETEC <b>2026</b></div>';
  const pillars = () =>
    '<div class="pillars"><span><i></i> Dados</span><span><i></i> Desenvolvimento</span><span><i></i> Infraestrutura</span></div>';
  const orbital = () =>
    '<div class="orbital" aria-hidden="true"><div class="orbit"></div><div class="orbit"></div><div class="orbit"></div><div class="center-dot">∞</div><div class="orbit-node data"><span>▤</span> Dados</div><div class="orbit-node dev"><span>&lt;/&gt;</span> Desenvolvimento</div><div class="orbit-node infra"><span>▥</span> Infraestrutura</div></div>';
  const load = () => '<div class="loading" role="status">Carregando…</div>';
  const empty = (title, desc = "") =>
    '<div class="empty"><h3>' +
    esc(title) +
    "</h3>" +
    (desc ? "<p>" + esc(desc) + "</p>" : "") +
    "</div>";
  const avataresLocais = Object.freeze({
    bruno: "Bruno.png",
    rafaela: "Rafaela.png",
    rodrigo: "Rodrigo.png",
    caio: "Caio.png",
    levy: "Levy.png",
    jack: "Jack.png",
    jackson: "Jack.png",
    emanuel: "Isaac.png",
    isaac: "Isaac.png",
    luiz: "Felipe.png",
    felipe: "Felipe.png",
    mariana: "Mariana.png",
    isabel: "Isabel.png",
    ynayara: "Ynayara.png",
  });

  function obterArquivoAvatar(nome) {
    const primeiroNome = String(nome || "")
      .trim()
      .toLowerCase()
      .split(/\s+/)[0];

    return Object.hasOwn(avataresLocais, primeiroNome)
      ? avataresLocais[primeiroNome]
      : "";
  }

  const avatar = (id, name, has, extra = "") => {
    const arquivo = obterArquivoAvatar(name);

    const atributo = arquivo
      ? 'data-avatar-local="' + esc("./assets/" + arquivo) + '"'
      : has && id
        ? 'data-avatar="' + esc(id) + '"'
        : "";

    return (
      '<span class="avatar ' +
      esc(extra) +
      '" ' +
      atributo +
      ' aria-hidden="true">' +
      esc(initials(name)) +
      "</span>"
    );
  };
  function toast(message, error = false) {
    const t = document.createElement("div");
    t.className = "toast" + (error ? " erro" : "");
    t.textContent = message;
    document.getElementById("avisos").append(t);
    setTimeout(() => t.remove(), 5500);
  }
  function localGet() {
    for (const storage of [sessionStorage, localStorage]) {
      try {
        const str = storage.getItem(STORAGE);
        if (str) return { token: str, remember: storage === localStorage };
      } catch {}
    }
    return null;
  }
  function clearStored() {
    for (const storage of [sessionStorage, localStorage])
      try {
        storage.removeItem(STORAGE);
      } catch {}
  }
  function saveSession(result, remember = state.remember) {
    state.token = result.token;
    state.user = result.usuario;
    state.remember = remember;
    clearStored();
    try {
      (remember ? localStorage : sessionStorage).setItem(STORAGE, state.token);
    } catch {}
  }
  function validApi() {
    try {
      const u = new URL(C.urlApi);
      return (
        u.protocol === "https:" &&
        u.hostname === "script.google.com" &&
        !u.username &&
        !u.password &&
        !u.port &&
        !u.search &&
        !u.hash &&
        /^\/macros\/s\/[^/]+\/exec$/.test(u.pathname)
      );
    } catch {
      return false;
    }
  }
  class ApiError extends Error {
    constructor(msg, code = "") {
      super(msg);
      this.code = code;
    }
  }
  async function api(acao, dados = {}, authenticated = true) {
    if (!validApi())
      throw new ApiError(
        "Configure a URL /exec em js/config.js antes de acessar o site.",
        "CONFIG",
      );
    const token = state.token;
    const body = { acao, dados };
    if (authenticated && token) body.token = token;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 90000);
    try {
      const response = await fetch(C.urlApi, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: JSON.stringify(body),
        redirect: "follow",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: ctrl.signal,
      });
      if (!response.ok)
        throw new ApiError(
          "Falha na comunicação (HTTP " + response.status + ").",
        );
      let payload;
      try {
        payload = await response.json();
      } catch {
        throw new ApiError(
          "A API não retornou JSON. Confira a implantação do Apps Script.",
        );
      }
      if (payload?.sucesso !== true) {
        const code = payload?.erro?.codigo || "ERRO";
        if (
          authenticated &&
          token &&
          token === state.token &&
          code === "SESSAO_INVALIDA"
        ) {
          logout(false);
          toast("Sua sessão expirou. Entre novamente.", true);
        }
        if (
          authenticated &&
          token &&
          token === state.token &&
          code === "ALTERACAO_SENHA_OBRIGATORIA" &&
          state.user
        ) {
          state.user.alterar_senha = true;
          renderAuth("senha");
        }
        throw new ApiError(
          payload?.erro?.mensagem || "Operação rejeitada.",
          code,
        );
      }
      if (authenticated && token !== state.token)
        throw new ApiError("Sessão alterada.", "SESSAO_ALTERADA");
      return payload.dados;
    } catch (e) {
      if (e instanceof ApiError) throw e;
      throw new ApiError(
        e.name === "AbortError"
          ? "A solicitação demorou demais. Confira se a operação foi concluída antes de tentar novamente."
          : "Não foi possível conectar à API. Confira a conexão e a implantação.",
        "REDE",
      );
    } finally {
      clearTimeout(timer);
    }
  }
  function setBusy(form, value) {
    form.querySelectorAll("button,input,textarea,select").forEach((el) => {
      if (value) {
        if (!el.disabled) {
          el.dataset.busy = "1";
          el.disabled = true;
        }
      } else if (el.dataset.busy) {
        delete el.dataset.busy;
        el.disabled = false;
      }
    });
  }
  function bindForm(form, handler) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (form.dataset.running) return;
      const fd = new FormData(form);
      const feedback = $(".feedback", form);
      if (feedback) feedback.textContent = "";
      form.dataset.running = "1";
      setBusy(form, true);
      try {
        await handler(fd, form);
      } catch (err) {
        if (feedback && form.isConnected) feedback.textContent = err.message;
        else if (!["SESSAO_INVALIDA", "SESSAO_ALTERADA"].includes(err.code))
          toast(err.message, true);
      } finally {
        delete form.dataset.running;
        setBusy(form, false);
      }
    });
  }
  function showModal(title, content) {
    modalBody.innerHTML =
      '<div class="modal-head"><h2 id="modal-titulo">' +
      esc(title) +
      '</h2><button class="close" type="button" aria-label="Fechar">×</button></div>' +
      content;
    $(".close", modalBody).onclick = () => {
      if (!$("[data-running]", modalBody)) modal.close();
    };
    if (!modal.open) modal.showModal();
    else modal.scrollTop = 0;
  }
  modal.addEventListener("cancel", (e) => {
    if ($("[data-running]", modalBody)) e.preventDefault();
  });
  modal.addEventListener("close", () => {
    modalBody.replaceChildren();
  });
  function field(label, name, value = "", type = "text", other = "") {
    return (
      '<div class="form-field"><label for="f-' +
      name +
      '">' +
      esc(label) +
      '</label><input id="f-' +
      name +
      '" name="' +
      name +
      '" type="' +
      type +
      '" value="' +
      esc(value) +
      '" ' +
      other +
      "></div>"
    );
  }
  function textarea(label, name, value, max, required = true) {
    return (
      '<div class="form-field"><label for="f-' +
      name +
      '">' +
      esc(label) +
      '</label><textarea id="f-' +
      name +
      '" name="' +
      name +
      '" maxlength="' +
      max +
      '" ' +
      (required ? "required" : "") +
      ">" +
      esc(value) +
      '</textarea><div class="count" data-count="' +
      name +
      '"></div></div>'
    );
  }
  function bindCounts(root) {
    $$("textarea[maxlength]", root).forEach((el) => {
      const count = $('[data-count="' + el.name + '"]', root);
      const update = () => {
        count.textContent = el.value.length + " / " + el.maxLength;
      };
      el.addEventListener("input", update);
      update();
    });
  }
  const formEnd = (label, cancel = true) =>
    '<p class="feedback" role="alert"></p><div class="modal-foot">' +
    (cancel
      ? '<button type="button" class="btn secondary" data-cancel>Cancelar</button>'
      : "") +
    '<button type="submit" class="btn">' +
    esc(label) +
    "</button></div>";
  function bindCancel() {
    const btn = $("[data-cancel]", modalBody);
    if (btn) btn.onclick = () => modal.close();
  }
  function logout(notify = true) {
    state.generation++;
    state.token = null;
    state.user = null;
    state.members = [];
    state.config = { ...defaults };
    clearStored();
    clearImages();
    if (modal.open) modal.close();
    renderAuth("login");
    if (notify) toast("Você saiu deste dispositivo.");
  }
  function renderAuth(mode = "login") {
    state.generation++;
    if (modal.open) modal.close();
    const change = mode === "senha";
    app.innerHTML =
      '<div class="auth"><section class="auth-art">' +
      mark() +
      "<div>" +
      orbital() +
      "<h1>Que nunca nos<br>falte <em>conexão.</em></h1><p>Um lugar para guardar o que vivemos juntos e compartilhar as histórias que ainda virão.</p></div>" +
      pillars() +
      '</section><main class="auth-panel" id="conteudo"><div class="auth-form"><h2>' +
      (change ? "Sua senha pessoal" : "Bem-vindo de volta.") +
      '</h2><p class="muted">' +
      (change
        ? "Olá, " +
          esc(state.user?.nome_exibicao) +
          ". Escolha uma senha exclusiva para este espaço."
        : "Entre com o login da sua caneca e sua senha.") +
      '</p><form id="auth-form">' +
      (change
        ? field(
            "Senha atual",
            "senha_atual",
            "",
            "password",
            'required autocomplete="current-password"',
          ) +
          field(
            "Nova senha",
            "nova_senha",
            "",
            "password",
            'required minlength="6" maxlength="128" autocomplete="new-password"',
          ) +
          field(
            "Confirme a nova senha",
            "confirmacao",
            "",
            "password",
            'required minlength="6" maxlength="128" autocomplete="new-password"',
          ) +
          '<p class="hint">Não reutilize senhas de suas contas pessoais, profissionais ou bancárias. Após a troca, a senha anterior deixa de funcionar.</p>'
        : field(
            "Login",
            "login",
            "",
            "text",
            'required maxlength="50" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="seu.login"',
          ) +
          field(
            "Senha",
            "senha",
            "",
            "password",
            'required maxlength="128" autocomplete="current-password"',
          ) +
          '<label class="check"><input type="checkbox" name="lembrar"> Continuar conectado neste dispositivo</label>') +
      '<p id="auth-feedback" class="feedback" role="alert">' +
      (!validApi()
        ? esc("A URL da API ainda não foi configurada. Confira js/config.js.")
        : "") +
      '</p><button class="btn wide" type="submit">' +
      (change ? "Salvar senha e entrar" : "Entrar") +
      '</button></form><p class="auth-foot">' +
      (change
        ? '<button class="link-btn" id="voltar-login">Voltar ao login</button>'
        : '<button class="link-btn" id="esqueci">Esqueci minha senha</button>') +
      '</p><p class="auth-foot">Um espaço reservado à equipe GETEC de 2026.</p></div></main></div>';
    const form = $("#auth-form");
    bindForm(form, async (fd) => {
      if (change) {
        if (fd.get("nova_senha") !== fd.get("confirmacao"))
          throw new Error("As senhas não coincidem.");
        const r = await api("alterar_senha", {
          senha_atual: fd.get("senha_atual"),
          nova_senha: fd.get("nova_senha"),
        });
        saveSession(r);
        await enter();
      } else {
        const r = await api(
          "autenticar",
          { login: fd.get("login"), senha: fd.get("senha") },
          false,
        );
        saveSession(r, fd.get("lembrar") === "on");
        form.reset();
        if (r.usuario.alterar_senha) renderAuth("senha");
        else await enter();
      }
    });
    if (change) $("#voltar-login").onclick = () => logout(false);
    else
      $("#esqueci").onclick = () =>
        showModal(
          "Recuperação de senha",
          "<p>O acesso é individual e não há cadastro público. Solicite ao administrador do GETEC 2026 a redefinição da sua senha.</p>" +
            (C.contatoSuporte
              ? "<p>Contato: " + esc(C.contatoSuporte) + "</p>"
              : "") +
            '<p class="muted small">Uma nova senha temporária será definida para você.</p>',
        );
  }
  function route() {
    const r = location.hash.slice(1);
    return Object.hasOwn(routes, r) ? r : "inicio";
  }
  function nav() {
    return Object.entries(routes)
      .map(
        ([k, [label, symbol]]) =>
          '<a class="nav-link" href="#' +
          k +
          '" ' +
          (route() === k ? 'aria-current="page"' : "") +
          ">" +
          ico(symbol) +
          "<span>" +
          label +
          "</span></a>",
      )
      .join("");
  }
  function profile() {
    return (
      '<button class="profile-trigger" type="button" data-profile aria-label="Minha conta">' +
      avatar(
        state.user.integrante_id,
        state.user.nome_exibicao,
        state.user.possui_caricatura,
      ) +
      '<span class="profile-name">' +
      esc(state.user.nome_exibicao) +
      '</span><span aria-hidden="true">⌄</span></button>'
    );
  }
  function shell() {
    app.innerHTML =
      '<div class="shell"><aside class="sidebar"><div>' +
      mark() +
      '<p class="slogan">Que nunca nos falte conexão.</p></div><nav aria-label="Navegação principal">' +
      nav() +
      '</nav><div class="sidebar-bottom">' +
      profile() +
      '</div></aside><main class="main" id="conteudo"><header class="topbar"><p>GETEC 2026 / ' +
      esc(routes[route()][0]) +
      "</p>" +
      profile() +
      '</header><div id="pagina"></div><footer class="footer">GETEC 2026 · Que nunca nos falte conexão.</footer></main><nav class="mobilebar" aria-label="Navegação móvel">' +
      nav() +
      "</nav></div>";
    $$("[data-profile]", app).forEach((b) => (b.onclick = accountModal));
    hydrateImages(app);
  }
  async function enter() {
    if (!state.user || !state.token) return;
    if (state.user.alterar_senha) {
      renderAuth("senha");
      return;
    }
    const generation = ++state.generation;
    const token = state.token;
    app.innerHTML =
      '<main class="boot" id="conteudo">' + mark() + load() + "</main>";
    try {
      const conf = await api("obter_configuracoes");
      if (token !== state.token || generation !== state.generation) return;
      state.config = { ...defaults, ...conf };
      for (const k of [
        "limite_caracteres_mensagem",
        "limite_caracteres_capsula",
        "limite_caracteres_descricao_foto",
        "resolucao_maxima_foto",
        "resolucao_miniatura",
        "tamanho_maximo_foto_mb",
      ]) {
        const n = Number(state.config[k]);
        if (!Number.isFinite(n) || n < 1) state.config[k] = defaults[k];
      }
      state.members = await api("listar_integrantes");
      if (token !== state.token || generation !== state.generation) return;
      renderPage();
    } catch (e) {
      if (token !== state.token || generation !== state.generation) return;
      app.innerHTML =
        '<main class="boot" id="conteudo">' +
        mark() +
        "<p>" +
        esc(e.message) +
        '</p><button class="btn" id="retry">Tentar novamente</button><button class="btn secondary" id="exit">Sair</button></main>';
      $("#retry").onclick = enter;
      $("#exit").onclick = () => logout();
    }
  }
  function accountModal() {
    showModal(
      "Minha conta",
      '<div class="post-head">' +
        avatar(
          state.user.integrante_id,
          state.user.nome_exibicao,
          state.user.possui_caricatura,
          "large",
        ) +
        '<div class="identity"><strong>' +
        esc(state.user.nome_exibicao) +
        '</strong><span class="muted small">' +
        esc(state.user.login) +
        '</span></div></div><p class="muted">' +
        esc(state.user.funcao || "") +
        '</p><div class="modal-foot"><button class="btn secondary" id="sair">Sair</button><button class="btn" id="trocar">Alterar senha</button></div>',
    );
    hydrateImages(modalBody);
    $("#sair").onclick = () => logout();
    $("#trocar").onclick = () => showPasswordModal();
  }
  function showPasswordModal() {
    showModal(
      "Alterar senha",
      '<form id="modal-form">' +
        field(
          "Senha atual",
          "senha_atual",
          "",
          "password",
          'required autocomplete="current-password"',
        ) +
        field(
          "Nova senha",
          "nova_senha",
          "",
          "password",
          'required minlength="6" maxlength="128" autocomplete="new-password"',
        ) +
        field(
          "Confirme a nova senha",
          "confirmacao",
          "",
          "password",
          'required minlength="6" maxlength="128" autocomplete="new-password"',
        ) +
        '<p class="hint">Use uma senha exclusiva para este site. As sessões anteriores serão encerradas.</p>' +
        formEnd("Salvar senha") +
        "</form>",
    );
    bindCancel();
    bindForm($("#modal-form"), async (fd) => {
      if (fd.get("nova_senha") !== fd.get("confirmacao"))
        throw new Error("As senhas não coincidem.");
      const r = await api("alterar_senha", {
        senha_atual: fd.get("senha_atual"),
        nova_senha: fd.get("nova_senha"),
      });
      saveSession(r);
      modal.close();
      clearImages();
      toast("Senha alterada.");
      await enter();
    });
  }
  function renderPage() {
    if (!state.token || !state.user || state.user.alterar_senha) return;
    const gen = ++state.generation;
    state.page = null;
    shell();
    const r = route();
    if (r === "inicio") renderHome(gen);
    else if (r === "equipe") renderTeam();
    else renderList(r, gen);
  }
  window.addEventListener("hashchange", () => {
    if (state.token && state.user && !state.user.alterar_senha) {
      if (modal.open) modal.close();
      window.scrollTo(0, 0);
      renderPage();
    }
  });
  function pageHead(title, desc, button = "", enabled = true) {
    return (
      '<div class="page-head"><div><h1>' +
      esc(title) +
      "</h1><p>" +
      esc(desc) +
      "</p></div>" +
      (button
        ? '<button class="btn" id="new-post" ' +
          (!enabled ? "disabled" : "") +
          ">" +
          esc(button) +
          "</button>"
        : "") +
      "</div>"
    );
  }
  function renderHome(gen) {
    const intro = state.config.data_inauguracao;
    const start = intro ? Date.parse(intro + "T00:00:00Z") : NaN;
    const now = Date.parse(isoDate() + "T00:00:00Z");
    const count = Number.isFinite(start)
      ? Math.max(0, Math.floor((now - start) / 86400000))
      : null;
    $("#pagina").innerHTML =
      '<section class="hero"><div><p class="small">Nossa história continua</p><h1>Que nunca nos<br>falte <em>conexão.</em></h1><p>Não importa quanto tempo passou. Este espaço continua sendo nosso.</p><a href="#mural" class="btn">Visitar o mural ›</a></div><div class="hero-visual" id="hero-visual">' +
      orbital() +
      "</div></section>" +
      '<section class="panel equipe-banner">' +
      '<img src="./assets/GETEC.png" alt="Equipe GETEC 2026">' +
      "</section>" +
      '<div class="home-grid"><section class="panel story"><h2>Nossa história</h2>' +
      C.historia.map((p) => "<p>" + esc(p) + "</p>").join("") +
      '</section><section class="panel counter"><span class="small muted">Desde a inauguração deste espaço</span>' +
      (count === null
        ? '<strong>2026</strong><p>Nossa origem, nossas memórias.</p><p class="small muted">A data de inauguração ainda será definida.</p>'
        : "<strong>" +
          count.toLocaleString("pt-BR") +
          '</strong><p>dias de conexão</p><p class="small muted">Desde ' +
          esc(dateOnly(intro)) +
          "</p>") +
      '</section></div><section class="quick-grid"><a href="#mural" class="quick">' +
      ico("▤") +
      '<strong>Mural de mensagens</strong><small>Conte como você está.</small></a><a href="#capsulas" class="quick">' +
      ico("⌛") +
      '<strong>Cápsulas do tempo</strong><small>Deixe uma lembrança para o futuro.</small></a><a href="#galeria" class="quick">' +
      ico("▧") +
      '<strong>Galeria de memórias</strong><small>Revisite os nossos momentos.</small></a></section><section class="home-recent"><div class="section-head"><h2>Últimas mensagens</h2><a href="#mural">Ver mural</a></div><div id="recents" class="feed">' +
      load() +
      "</div></section>";
    if (C.caricaturaColetivaFotoId) {
      const target = $("#hero-visual");
      getPhoto(C.caricaturaColetivaFotoId, "COMPLETA")
        .then((url) => {
          if (gen !== state.generation || !target.isConnected) return;
          target.innerHTML =
            '<img class="coletiva" alt="Caricatura coletiva da equipe GETEC 2026">';
          target.classList.add("has-image");
          $("img", target).src = url;
        })
        .catch(() => {});
    }
    api("listar_mensagens", {})
      .then((r) => {
        if (gen !== state.generation) return;
        const holder = $("#recents");
        const rows = (r.registros || []).slice(0, 3);
        holder.innerHTML = rows.length
          ? rows.map((x) => renderPost(x, false)).join("")
          : empty(
              "Nossa história está começando.",
              "Seja a primeira pessoa a deixar uma mensagem.",
            );
        hydrateImages(holder);
      })
      .catch((e) => {
        if (gen === state.generation)
          $("#recents").innerHTML = empty(
            "Não foi possível carregar as mensagens.",
            e.message,
          );
      });
  }
  function renderTeam() {
    const members = state.members;
    $("#pagina").innerHTML =
      pageHead(
        "A nossa equipe",
        "As pessoas que construíram esta história em 2026.",
      ) +
      (members.length
        ? '<div class="team-grid">' +
          members
            .map(
              (m) =>
                '<article class="team-card">' +
                avatar(m.id, m.nome_exibicao || m.nome, m.possui_caricatura) +
                "<h3>" +
                esc(m.nome_exibicao || m.nome) +
                '</h3><span class="small muted">' +
                esc(m.funcao || "") +
                '</span><div class="area-name"><i class="area-dot ' +
                esc(areas[m.area]?.[1] || "coord") +
                '"></i>' +
                esc(areas[m.area]?.[0] || m.area || "") +
                "</div>" +
                (m.apresentacao ? "<p>" + esc(m.apresentacao) + "</p>" : "") +
                "</article>",
            )
            .join("") +
          "</div>"
        : empty("A equipe ainda não foi cadastrada."));
    hydrateImages($("#pagina"));
  }
  function postHeader(r, actions = "") {
    return (
      '<div class="post-head">' +
      avatar(r.integrante_id, r.autor, r.possui_caricatura) +
      '<div class="identity"><strong>' +
      esc(r.autor || "Integrante") +
      '</strong><span class="date">' +
      esc(dateTime(r.data_publicacao)) +
      (r.data_atualizacao ? " · editado" : "") +
      "</span></div>" +
      actions +
      "</div>"
    );
  }
  function manageButtons(r, kind) {
    if (!own(r)) return "";
    return (
      '<div class="actions">' +
      (kind !== "capsula"
        ? '<button type="button" data-do="edit" data-id="' +
          esc(r.id) +
          '" data-kind="' +
          kind +
          '">Editar</button>'
        : "") +
      '<button type="button" class="delete" data-do="delete" data-id="' +
      esc(r.id) +
      '" data-kind="' +
      kind +
      '">Excluir</button></div>'
    );
  }
  function renderPost(r, manage = true) {
    const capsule = r.tipo === "CAPSULA";
    return (
      '<article class="post">' +
      postHeader(
        r,
        manage ? manageButtons(r, capsule ? "capsula" : "mensagem") : "",
      ) +
      (capsule
        ? '<div class="capsule-label">⌛ Uma mensagem que atravessou o tempo</div>' +
          (r.titulo ? "<h3>" + esc(r.titulo) + "</h3>" : "") +
          '<p class="small muted">Escrita em ' +
          esc(dateTime(r.data_criacao_capsula, true)) +
          " · Revelada em " +
          esc(openDate(r.data_abertura)) +
          "</p>"
        : "") +
      '<p class="post-text">' +
      esc(r.mensagem) +
      "</p></article>"
    );
  }
  function renderCapsule(r) {
    let days = Math.ceil((new Date(r.data_abertura) - Date.now()) / 86400000);
    return (
      '<article class="capsule ' +
      (r.aberta ? "open" : "") +
      '">' +
      postHeader(r) +
      "<h3>" +
      esc(r.titulo || "Uma mensagem para o futuro") +
      '</h3><div class="sealed">' +
      ico(r.aberta ? "✉" : "⌛") +
      "<p>" +
      (r.aberta ? "Cápsula revelada" : "Cápsula fechada") +
      "</p><small>" +
      (r.aberta ? "Aberta em " : "Disponível em ") +
      esc(openDate(r.data_abertura)) +
      "</small>" +
      (!r.aberta && Number.isFinite(days)
        ? "<small>" +
          Math.max(0, days).toLocaleString("pt-BR") +
          " dia(s) para a abertura</small>"
        : "") +
      "</div>" +
      (r.aberta ? '<p class="post-text">' + esc(r.mensagem) + "</p>" : "") +
      manageButtons(r, "capsula") +
      "</article>"
    );
  }
  function renderTile(r) {
    return (
      '<button type="button" class="photo-tile" data-do="photo" data-id="' +
      esc(r.id) +
      '" aria-label="Ver fotografia de ' +
      esc(r.autor || "integrante") +
      '"><span class="photo-fallback">▧<br>Carregando foto</span><span class="small" data-thumb="' +
      esc(r.id) +
      '"></span></button>'
    );
  }
  const listMeta = {
    mural: {
      title: "Mural de mensagens",
      desc: "Um espaço para nossas histórias, de ontem e de hoje.",
      button: "Escrever mensagem",
      enabled: "mural_ativo",
      action: "listar_mensagens",
      empty: "Ainda não há mensagens.",
      cls: "feed",
      kind: "mensagem",
    },
    capsulas: {
      title: "Cápsulas do tempo",
      desc: "Mensagens que esperam pelo momento certo.",
      button: "Criar cápsula",
      enabled: "capsulas_ativas",
      action: "listar_capsulas",
      empty: "Ainda não há cápsulas.",
      cls: "capsule-grid",
      kind: "capsula",
    },
    galeria: {
      title: "Galeria de memórias",
      desc: "Pequenos momentos de uma grande história.",
      button: "Adicionar fotografia",
      enabled: "galeria_ativa",
      action: "listar_fotos",
      empty: "Ainda não há fotografias.",
      cls: "gallery",
      kind: "foto",
    },
  };
  function renderList(r, gen) {
    const meta = listMeta[r];
    const page = {
      r,
      gen,
      meta,
      rows: new Map(),
      cursor: null,
      more: true,
      loading: false,
      total: 0,
      request: 0,
    };
    state.page = page;
    const year = new Date().getFullYear();
    const years = [];
    for (let y = Math.max(2026, year); y >= 2026; y--) years.push(y);
    const members = state.members
      .map(
        (m) =>
          '<option value="' +
          esc(m.id) +
          '">' +
          esc(m.nome_exibicao || m.nome) +
          "</option>",
      )
      .join("");
    $("#pagina").innerHTML =
      pageHead(
        meta.title,
        meta.desc,
        meta.button,
        state.config[meta.enabled] !== false,
      ) +
      '<div class="filter"><label>Integrante<select id="filter-author"><option value="">Todos os integrantes</option>' +
      members +
      "</select></label>" +
      (r === "capsulas"
        ? '<label>Situação<select id="filter-status"><option value="TODAS">Todas</option><option value="FECHADA">Fechadas</option><option value="ABERTA">Abertas</option></select></label>'
        : '<label>Ano de publicação<select id="filter-year"><option value="">Todos os anos</option>' +
          years.map((y) => "<option>" + y + "</option>").join("") +
          "</select></label>") +
      '</div><div id="list" class="' +
      meta.cls +
      '"></div><div id="list-status" class="load-more" aria-live="polite"></div>';
    $("#new-post").onclick = () => compose(meta.kind);
    $$(".filter select").forEach(
      (s) => (s.onchange = () => fetchList(page, true)),
    );
    $("#list").addEventListener("click", (e) => {
      const b = e.target.closest("[data-do]");
      if (!b) return;
      const item = page.rows.get(b.dataset.id);
      if (!item) return;
      if (b.dataset.do === "photo") showPhoto(item);
      else if (b.dataset.do === "edit") compose(b.dataset.kind, item);
      else if (b.dataset.do === "delete") confirmDelete(b.dataset.kind, item);
    });
    fetchList(page, true);
  }
  function filters(page) {
    return {
      integrante_id: $("#filter-author")?.value || "",
      ...(page.r === "capsulas"
        ? { situacao: $("#filter-status")?.value || "TODAS" }
        : { ano: $("#filter-year")?.value || "" }),
    };
  }
  async function fetchList(page, reset = false) {
    if (state.page !== page) return;
    if (page.loading && !reset) return;
    if (reset) {
      page.rows.clear();
      page.cursor = null;
      page.more = true;
      $("#list").replaceChildren();
    }
    const request = ++page.request;
    page.loading = true;
    const status = $("#list-status");
    status.innerHTML = load();
    try {
      const cursor = page.cursor;
      const response = await api(page.meta.action, {
        ...filters(page),
        cursor,
      });
      if (state.page !== page || request !== page.request) return;
      const entries = response.registros || [];
      page.total = Number(response.total) || 0;
      page.more = Boolean(
        response.possui_mais &&
        response.proximo_cursor &&
        response.proximo_cursor !== cursor,
      );
      page.cursor = response.proximo_cursor || null;
      const holder = $("#list");
      const part = document.createElement("div");
      const created = entries.filter((x) => x.id && !page.rows.has(x.id));
      created.forEach((x) => page.rows.set(x.id, x));
      part.innerHTML = created
        .map((x) =>
          page.r === "mural"
            ? renderPost(x)
            : page.r === "capsulas"
              ? renderCapsule(x)
              : renderTile(x),
        )
        .join("");
      holder.append(...part.children);
      hydrateImages(holder);
      if (!page.rows.size) {
        holder.innerHTML = "";
        status.innerHTML = empty(
          page.meta.empty,
          "Compartilhe uma lembrança quando quiser.",
        );
      } else {
        status.innerHTML =
          "<span>Exibindo " +
          page.rows.size +
          " de " +
          Math.max(page.rows.size, page.total) +
          "</span>" +
          (page.more
            ? '<button type="button" class="btn secondary" id="more">Carregar mais</button>'
            : "");
        const more = $("#more");
        if (more) more.onclick = () => fetchList(page);
      }
    } catch (err) {
      if (state.page !== page || request !== page.request) return;
      status.innerHTML =
        '<div class="empty error-state">' +
        esc(err.message) +
        '</div><button class="btn secondary" id="retry-list">Tentar novamente</button>';
      $("#retry-list").onclick = () => fetchList(page, reset);
    } finally {
      if (request === page.request) page.loading = false;
    }
  }
  function refreshCurrent() {
    const page = state.page;
    if (page) fetchList(page, true);
    else renderPage();
  }
  function compose(kind, item = null) {
    if (item && !own(item)) return;
    const edit = !!item;
    const title =
      kind === "mensagem"
        ? edit
          ? "Editar mensagem"
          : "Escrever mensagem"
        : kind === "capsula"
          ? "Criar cápsula do tempo"
          : edit
            ? "Editar fotografia"
            : "Adicionar fotografia";
    if (kind === "capsula" && edit) return;
    let fields = "";
    if (kind === "mensagem") {
      fields = textarea(
        "Sua mensagem",
        "mensagem",
        item?.mensagem || "",
        state.config.limite_caracteres_mensagem,
      );
    }
    if (kind === "capsula") {
      fields =
        field("Título (opcional)", "titulo", "", "text", 'maxlength="150"') +
        textarea(
          "Mensagem para o futuro",
          "mensagem",
          "",
          state.config.limite_caracteres_capsula,
        ) +
        field(
          "Data de abertura",
          "data_abertura",
          tomorrow(),
          "date",
          'required min="' + tomorrow() + '" max="9999-12-31"',
        ) +
        '<p class="hint">A mensagem não poderá ser lida nem editada antes da abertura. O título e a data ficarão visíveis para a equipe. Você poderá excluir a cápsula. O administrador da planilha tem acesso ao conteúdo.</p>';
    }
    if (kind === "foto") {
      fields =
        (!edit
          ? '<div class="form-field"><label for="f-arquivo">Fotografia</label><input id="f-arquivo" name="arquivo" type="file" accept="image/*" required><img class="file-preview" alt="Prévia da fotografia selecionada" hidden></div>'
          : "") +
        textarea(
          "Descrição (opcional)",
          "descricao",
          item?.descricao || "",
          state.config.limite_caracteres_descricao_foto,
          false,
        ) +
        field(
          "Data da fotografia (opcional)",
          "data_foto",
          item?.data_foto || "",
          "date",
          'max="' + isoDate() + '"',
        ) +
        (!edit
          ? '<p class="hint">A imagem será redimensionada para até ' +
            esc(state.config.resolucao_maxima_foto) +
            " px. Evite enviar fotos sem o consentimento das pessoas retratadas.</p>"
          : "");
    }
    showModal(
      title,
      '<form id="modal-form">' +
        fields +
        formEnd(
          edit
            ? "Salvar alteração"
            : kind === "capsula"
              ? "Guardar cápsula"
              : "Publicar",
        ) +
        "</form>",
    );
    const form = $("#modal-form");
    bindCancel();
    bindCounts(form);
    if (kind === "foto" && !edit) {
      const input = $("#f-arquivo", form),
        preview = $(".file-preview", form);
      input.onchange = () => {
        const file = input.files[0];
        preview.hidden = true;
        preview.removeAttribute("src");
        if (!file) return;
        const url = URL.createObjectURL(file);
        preview.onload = () => URL.revokeObjectURL(url);
        preview.onerror = () => {
          URL.revokeObjectURL(url);
          preview.hidden = true;
        };
        preview.src = url;
        preview.hidden = false;
      };
    }
    bindForm(form, async (fd) => {
      if (kind === "mensagem") {
        const mensagem = String(fd.get("mensagem") || "").trim();
        if (!mensagem) throw new Error("Escreva sua mensagem.");
        await api(edit ? "editar_mensagem" : "publicar_mensagem", {
          ...(edit ? { id: item.id } : {}),
          mensagem,
        });
      } else if (kind === "capsula") {
        const mensagem = String(fd.get("mensagem") || "").trim();
        if (!mensagem) throw new Error("Escreva a mensagem da cápsula.");
        await api("criar_capsula", {
          titulo: String(fd.get("titulo") || "").trim(),
          mensagem,
          data_abertura: fd.get("data_abertura"),
        });
      } else {
        const dados = {
          descricao: String(fd.get("descricao") || "").trim(),
          data_foto: fd.get("data_foto") || "",
        };
        if (edit) {
          await api("editar_foto", { id: item.id, ...dados });
        } else {
          const file = fd.get("arquivo");
          if (!file?.size) throw new Error("Selecione uma fotografia.");
          if (file.size > 40 * 1024 * 1024)
            throw new Error(
              "Selecione um arquivo menor que 40 MB para processar no navegador.",
            );
          const fb = $(".feedback", form);
          fb.style.color = "var(--green)";
          fb.textContent = "Preparando a fotografia…";
          try {
            const images = await processImage(file);
            fb.textContent = "Enviando a fotografia…";
            await api("publicar_foto", { ...dados, ...images });
          } finally {
            fb.style.color = "";
          }
        }
      }
      modal.close();
      toast(
        edit
          ? "Alteração salva."
          : kind === "capsula"
            ? "Sua cápsula foi guardada."
            : "Publicação realizada.",
      );
      refreshCurrent();
    });
  }
  function confirmDelete(kind, item) {
    if (!own(item)) return;
    const name = {
      mensagem: "mensagem",
      capsula: "cápsula",
      foto: "fotografia",
    }[kind];
    showModal(
      "Excluir " + name + "?",
      "<p>Esta publicação deixará de aparecer no site" +
        (kind === "capsula" ? " e no mural, se já tiver sido aberta" : "") +
        '. Os dados continuarão armazenados de forma privada; somente o administrador poderá restaurá-los.</p><form id="modal-form"><p class="feedback" role="alert"></p><div class="modal-foot"><button class="btn secondary" type="button" data-cancel>Cancelar</button><button class="btn danger" type="submit">Excluir</button></div></form>',
    );
    bindCancel();
    bindForm($("#modal-form"), async () => {
      await api("excluir_" + kind, { id: item.id });
      if (kind === "foto") invalidatePhoto(item.id);
      modal.close();
      toast("Publicação excluída.");
      refreshCurrent();
    });
  }
  async function showPhoto(item) {
    const gen = state.generation;
    const token = state.token;
    showModal("Fotografia", '<div id="photo-dialog-body">' + load() + "</div>");
    const holder = $("#photo-dialog-body");
    try {
      const record = await api("consultar_foto", { id: item.id });
      const url = await getPhoto(record.id, "COMPLETA");
      if (
        !holder.isConnected ||
        gen !== state.generation ||
        token !== state.token
      )
        return;
      holder.innerHTML =
        '<img class="modal-photo" alt="' +
        esc(record.descricao || "Fotografia da equipe") +
        '"><div class="photo-caption">' +
        postHeader(record) +
        "<p>" +
        esc(record.descricao || "") +
        "</p>" +
        (record.data_foto
          ? '<p class="small muted">Foto de ' +
            esc(dateOnly(record.data_foto)) +
            "</p>"
          : "") +
        "</div>" +
        (own(record)
          ? '<div class="modal-foot"><button class="btn secondary" id="edit-photo">Editar</button><button class="btn danger" id="delete-photo">Excluir</button></div>'
          : "");
      $("img.modal-photo", holder).src = url;
      hydrateImages(holder);
      if (own(record)) {
        $("#edit-photo", holder).onclick = () => compose("foto", record);
        $("#delete-photo", holder).onclick = () =>
          confirmDelete("foto", record);
      }
    } catch (err) {
      if (holder.isConnected)
        holder.innerHTML = empty(
          "Não foi possível abrir a fotografia.",
          err.message,
        );
    }
  }
  async function processImage(file) {
    let bitmap = null,
      image = null,
      url = null;
    try {
      try {
        if (typeof createImageBitmap === "function")
          bitmap = await createImageBitmap(file);
      } catch {}
      if (!bitmap) {
        url = URL.createObjectURL(file);
        image = new Image();
        await new Promise((resolve, reject) => {
          image.onload = resolve;
          image.onerror = () =>
            reject(
              new Error("Formato de imagem não suportado pelo navegador."),
            );
          image.src = url;
        });
      }
      const source = bitmap || image;
      const w = bitmap ? bitmap.width : image.naturalWidth,
        h = bitmap ? bitmap.height : image.naturalHeight;
      if (!w || !h) throw new Error("Fotografia inválida.");
      function convert(res, limit) {
        const scale = Math.min(1, res / Math.max(w, h));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Não foi possível processar a imagem.");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
        for (let q = 90; q >= 25; q -= 5) {
          const data = canvas.toDataURL("image/jpeg", q / 100);
          if (!data.startsWith("data:image/jpeg;base64,")) continue;
          const b64 = data.split(",")[1];
          if (atob(b64).length <= limit) return b64;
        }
        throw new Error(
          "Não foi possível reduzir a fotografia ao limite permitido.",
        );
      }
      return {
        foto_base64: convert(
          state.config.resolucao_maxima_foto,
          state.config.tamanho_maximo_foto_mb * 1024 * 1024,
        ),
        miniatura_base64: convert(state.config.resolucao_miniatura, 300 * 1024),
      };
    } finally {
      bitmap?.close();
      if (url) URL.revokeObjectURL(url);
    }
  }
  // Imagens privadas: não se utiliza o ID do Drive no navegador.
  const imageCache = new Map(),
    imagePending = new Map(),
    queue = [];
  let running = 0,
    imageEpoch = 0;
  function pump() {
    while (running < 3 && queue.length) {
      const job = queue.shift();
      running++;
      Promise.resolve()
        .then(job.run)
        .then(job.resolve, job.reject)
        .finally(() => {
          running--;
          pump();
        });
    }
  }
  function enqueue(run) {
    return new Promise((resolve, reject) => {
      queue.push({ run, resolve, reject });
      pump();
    });
  }
  function clearImages() {
    imageEpoch++;
    imageCache.clear();
    imagePending.clear();
    while (queue.length)
      queue.shift().reject(new ApiError("Sessão alterada.", "SESSAO_ALTERADA"));
  }
  function invalidatePhoto(id) {
    imageCache.delete("photo:" + id + ":MINIATURA");
    imageCache.delete("photo:" + id + ":COMPLETA");
  }
  function getImage(key, action, data) {
    if (imageCache.has(key)) {
      const v = imageCache.get(key);
      imageCache.delete(key);
      imageCache.set(key, v);
      return Promise.resolve(v);
    }
    if (imagePending.has(key)) return imagePending.get(key);
    const epoch = imageEpoch,
      token = state.token;
    let p;
    p = enqueue(async () => {
      if (token !== state.token || epoch !== imageEpoch)
        throw new ApiError("Sessão alterada.", "SESSAO_ALTERADA");
      const r = await api(action, data);
      if (token !== state.token || epoch !== imageEpoch)
        throw new ApiError("Sessão alterada.", "SESSAO_ALTERADA");
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(r.mime_type) ||
        typeof r.conteudo !== "string" ||
        !r.conteudo
      )
        throw new Error("Imagem indisponível.");
      const url = "data:" + r.mime_type + ";base64," + r.conteudo;
      imageCache.set(key, url);
      while (imageCache.size > 36)
        imageCache.delete(imageCache.keys().next().value);
      return url;
    }).finally(() => {
      if (imagePending.get(key) === p) imagePending.delete(key);
    });
    imagePending.set(key, p);
    return p;
  }
  const getPhoto = (id, versao) =>
    getImage("photo:" + id + ":" + versao, "obter_imagem_foto", { id, versao });
  function hydrateImages(root) {
    const epoch = imageEpoch;
    $$("[data-avatar-local]", root).forEach((el) => {
      const url = el.dataset.avatarLocal;
      delete el.dataset.avatarLocal;

      const img = new Image();
      img.alt = "";

      img.onload = () => {
        if (el.isConnected && epoch === imageEpoch) {
          el.replaceChildren(img);
        }
      };

      img.src = url;
    });
    $$("[data-avatar]", root).forEach((el) => {
      const id = el.dataset.avatar;
      delete el.dataset.avatar;
      getImage("avatar:" + id, "obter_caricatura", { id })
        .then((url) => {
          if (!el.isConnected || epoch !== imageEpoch) return;
          const img = new Image();
          img.alt = "";
          img.onload = () => {
            if (el.isConnected && epoch === imageEpoch) el.replaceChildren(img);
          };
          img.src = url;
        })
        .catch(() => {});
    });
    $$("[data-thumb]", root).forEach((el) => {
      const id = el.dataset.thumb;
      delete el.dataset.thumb;
      const tile = el.parentElement;
      const start = () => {
        if (!tile.isConnected || epoch !== imageEpoch) return;
        getPhoto(id, "MINIATURA")
          .then((url) => {
            if (!tile.isConnected || epoch !== imageEpoch) return;
            const img = new Image();
            img.alt = "";
            img.onload = () => {
              if (!tile.isConnected || epoch !== imageEpoch) return;
              const label = document.createElement("span");
              label.textContent =
                state.page?.rows.get(id)?.descricao || "Fotografia";
              tile.replaceChildren(img, label);
            };
            img.onerror = () => {
              if (tile.isConnected)
                tile.querySelector(".photo-fallback").textContent =
                  "Imagem indisponível";
            };
            img.src = url;
          })
          .catch(() => {
            if (tile.isConnected && epoch === imageEpoch)
              tile.querySelector(".photo-fallback").textContent =
                "Imagem indisponível";
          });
      };
      if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              observer.disconnect();
              start();
            } else if (!tile.isConnected) observer.disconnect();
          },
          { rootMargin: "200px" },
        );
        observer.observe(tile);
      } else start();
    });
  }
  async function boot() {
    if (!validApi()) {
      renderAuth();
      return;
    }
    let stored;
    try {
      stored = localGet();
    } catch {}
    if (!stored) {
      renderAuth();
      return;
    }
    state.token = stored.token;
    state.remember = stored.remember;
    try {
      await api("validar_sessao");
      state.user = await api("obter_usuario_autenticado");
      if (state.user.alterar_senha) renderAuth("senha");
      else await enter();
    } catch (e) {
      if (e.code === "SESSAO_INVALIDA" || e.code === "SESSAO_ALTERADA") {
        logout(false);
      } else {
        state.token = null;
        state.user = null;
        renderAuth();
        toast(e.message, true);
      }
    }
  }
  boot();
})();
