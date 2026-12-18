
"use strict";

// ==========================================
// GESTOR BCA - MENU PRINCIPAL
// ==========================================

// ELEMENTOS DA PAGINA

const mensagem =
  document.getElementById("mensagemMenu");

const moduloBCA =
  document.getElementById("moduloBCA");

const moduloBonavere =
  document.getElementById("moduloBonavere");

const moduloAdmin =
  document.getElementById("moduloAdmin");

const botaoSair =
  document.getElementById("sair");

let supabaseMenu = null;


/* ==========================================
   GESTOR BCA - RESUMO DIARIO
   ========================================== */

async function carregarResumoBonavere() {
  const resumo = document.getElementById("resumoDiario");
  const cardPrazos = document.getElementById(
    "cardPrazosBonavere"
  );
    const cardUrgencias = document.getElementById(
    "cardUrgenciasBonavere"
  );

  const totalUrgencias = document.getElementById(
    "totalUrgenciasBonavere"
  );
  const cardPrazosVencidos = document.getElementById(
  "cardPrazosVencidosBonavere"
);

const totalPrazosVencidos = document.getElementById(
  "totalPrazosVencidosBonavere"
);
  const cardAudiencias = document.getElementById(
    "cardAudienciasHoje"
  );

  const totalPrazos = document.getElementById(
    "totalPrazosHoje"
  );
  const totalAudiencias = document.getElementById(
    "totalAudienciasHoje"
  );
  const dataResumo = document.getElementById(
    "dataResumoDiario"
  );

 if (
  !resumo || !cardPrazos || !cardUrgencias ||
  !cardPrazosVencidos || !cardAudiencias ||
  !totalPrazos || !totalUrgencias ||
  !totalPrazosVencidos || !totalAudiencias ||
  !dataResumo
) {
    console.error("Elementos do resumo diario ausentes.");
    return;
  }

  // Data atual no horario de Brasilia.
  const agora = new Date();

  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(agora);

  const parte = tipo =>
    partes.find(item => item.type === tipo)?.value;

  const hoje =
    `${parte("year")}-${parte("month")}-${parte("day")}`;

  dataResumo.textContent =
    new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Sao_Paulo",
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric"
    }).format(agora);

  // Exibir os cards somente para usuarios
  // com acesso autorizado ao Bonavere.
  cardPrazos.classList.remove("oculto");
cardUrgencias.classList.remove("oculto");
cardPrazosVencidos.classList.remove("oculto");
cardAudiencias.classList.remove("oculto");
resumo.classList.remove("oculto");

totalPrazos.textContent = "—";
totalUrgencias.textContent = "—";
totalPrazosVencidos.textContent = "—";
totalAudiencias.textContent = "—";

  // Consultar cada card separadamente.
  const resultados = await Promise.allSettled([
    supabaseMenu
      .from("bonavere_processos")
      .select("id", { count: "exact", head: true })
      .eq("status", "aberta")
      .eq("vencimento", hoje),
      supabaseMenu
  .from("bonavere_processos")
  .select("id", { count: "exact", head: true })
  .eq("urgencia", true)
  .in("status", ["aberta", "em_processo"]),
  supabaseMenu
  .from("bonavere_processos")
  .select("id", { count: "exact", head: true })
  .in("status", ["aberta", "em_processo"])
  .lt("vencimento", hoje),

    supabaseMenu
      .from("bonavere_audiencias")
      .select("id", { count: "exact", head: true })
      .eq("situacao", "agendada")
      .eq("data_audiencia", hoje)
  ]);

const [prazos, urgencias, vencidos, audiencias] = resultados;
if (
  vencidos.status === "fulfilled" &&
  !vencidos.value.error
) {
  totalPrazosVencidos.textContent =
    String(vencidos.value.count ?? 0);
} else {
  console.error(
    "Erro ao consultar prazos vencidos:",
    vencidos.status === "rejected"
      ? vencidos.reason
      : vencidos.value.error
  );
}
if (
  urgencias.status === "fulfilled" &&
  !urgencias.value.error
) {
  totalUrgencias.textContent =
    String(urgencias.value.count ?? 0);
} else {
  console.error(
    "Erro ao consultar urgências:",
    urgencias.status === "rejected"
      ? urgencias.reason
      : urgencias.value.error
  );
}
  if (prazos.status === "fulfilled" && !prazos.value.error) {
    totalPrazos.textContent =
      String(prazos.value.count ?? 0);
  } else {
    console.error(
      "Erro ao consultar prazos do dia:",
      prazos.status === "rejected"
        ? prazos.reason
        : prazos.value.error
    );
  }

  if (
    audiencias.status === "fulfilled" &&
    !audiencias.value.error
  ) {
    totalAudiencias.textContent =
      String(audiencias.value.count ?? 0);
  } else {
    console.error(
      "Erro ao consultar audiencias do dia:",
      audiencias.status === "rejected"
        ? audiencias.reason
        : audiencias.value.error
    );
  }
}


/* ==========================================
   RESUMO DIARIO - PRAZOS BCA
   ========================================== */

async function carregarResumoBCA() {
  const resumo = document.getElementById("resumoDiario");
  const card = document.getElementById("cardPrazosBCA");
  const total = document.getElementById("totalPrazosBCAHoje");
  const dataResumo = document.getElementById("dataResumoDiario");

  if (!resumo || !card || !total || !dataResumo) {
    console.error("Elementos do resumo BCA ausentes.");
    return;
  }

  const agora = new Date();

  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(agora);

  const obterParte = tipo =>
    partes.find(parte => parte.type === tipo)?.value;

  const hoje =
    `${obterParte("year")}-` +
    `${obterParte("month")}-` +
    `${obterParte("day")}`;

  dataResumo.textContent =
    new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Sao_Paulo",
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric"
    }).format(agora);

  card.classList.remove("oculto");
  resumo.classList.remove("oculto");

  total.textContent = "—";

  const { count, error } = await supabaseMenu
    .from("bca_tarefas")
    .select("id", { count: "exact", head: true })
    .eq("data_vencimento", hoje)
    .neq("status", "finalizado");

  if (error) {
    console.error(
      "Erro ao consultar prazos BCA:",
      error
    );
    return;
  }

  total.textContent = String(count ?? 0);
}

// ==========================================
// INICIAR MENU
// ==========================================

async function iniciarMenu() {

  // Os modulos permanecem ocultos
  // ate a verificacao das permissoes.

  
  moduloBCA.classList.add("oculto");
  moduloBonavere.classList.add("oculto");
  moduloAdmin.classList.add("oculto");


  botaoSair.disabled = true;

  try {

    // Verificar configuracao compartilhada.

    if (!window.GestorBCASessao) {
      throw new Error(
        "Configuração de sessão indisponível."
      );
    }

    supabaseMenu =
      window.GestorBCASessao.criarCliente();

    // Confirmar usuario autenticado.

    const { data, error } =
      await supabaseMenu.auth.getUser();

    if (error || !data?.user) {
      window.location.replace("./index.html");
      return;
    }

    // ======================================
    // VERIFICAR EXPIRACAO DA SESSAO
    // ======================================

    const ultimaAtividade =
      window.GestorBCASessao.obterUltimaAtividade();

    const agora = Date.now();

    if (
      ultimaAtividade === null ||
      ultimaAtividade > agora ||
      agora - ultimaAtividade >=
        window.GestorBCASessao.TEMPO_INATIVIDADE
    ) {
     
      // Sessao antiga ou expirada.
      // Impede o acesso aos modulos.
      moduloBCA.classList.add("oculto");
      moduloBonavere.classList.add("oculto");
      moduloAdmin.classList.add("oculto");


      mensagem.textContent =
        "Sessão expirada. Faça login novamente.";

      try {
        await supabaseMenu.auth.signOut();
      } catch (erroSaida) {
        console.error(
          "Erro ao encerrar sessão expirada:",
          erroSaida
        );
      }

      window.location.replace("./index.html");
      return;
    }


    // Consultar perfil.

    const {
      data: perfil,
      error: erroPerfil
    } = await supabaseMenu
      .from("perfis")
      .select("id, master, autorizado")
      .eq("id", data.user.id)
      .maybeSingle();

    if (erroPerfil) {
      throw erroPerfil;
    }

    if (!perfil || perfil.autorizado !== true) {
      mensagem.textContent =
        "Sua conta não está autorizada a acessar os módulos.";

      return;
    }

    // Todos os usuarios autorizados
    // possuem acesso ao modulo BCA.
    moduloBCA.classList.remove("oculto");


    // Carregar os prazos da BCA para
    // usuarios autorizados.

    carregarResumoBCA().catch(erro => {
      console.error(
        "Erro ao carregar resumo da BCA:",
        erro
      );
    });


    // Acesso Master ao painel administrativo.

    const acessoMaster =
      perfil.master === true;

    if (acessoMaster) {
      moduloAdmin.classList.remove("oculto");
    }

    // Verificar acesso ao Bonavere.

    let acessoBonavere = acessoMaster;

    if (!acessoBonavere) {

      const {
        data: permissao,
        error: erroPermissao
      } = await supabaseMenu
        .from("permissoes")
        .select("nivel")
        .eq("user_id", data.user.id)
        .eq("modulo", "bonavere")
        .maybeSingle();

      if (erroPermissao) {
        throw erroPermissao;
      }

      acessoBonavere =
        permissao?.nivel === "ver" ||
        permissao?.nivel === "editar";
    }

  
    if (acessoBonavere) {
      moduloBonavere.classList.remove("oculto");

      // Carregar o resumo apenas para usuarios
      // autorizados a visualizar o Bonavere.
      carregarResumoBonavere().catch(erro => {
        console.error(
          "Erro ao carregar resumo do Bonavere:",
          erro
        );
      });
    }


      
    // O modulo BCA esta disponivel
    // para todos os usuarios autorizados.
    mensagem.textContent = "";


    botaoSair.disabled = false;

    // Inicia o controle de inatividade
    // somente apos autorizar o acesso.

    window.GestorBCASessao.iniciarMonitoramento(
      supabaseMenu
    );


  } catch (erro) {

    console.error(
      "Erro ao iniciar o Menu Principal:",
      erro
    );

    mensagem.textContent =
      "Não foi possível verificar o acesso. " +
      "Atualize a página ou contate o administrador.";
  }
}

// ==========================================
// ENCERRAR SESSAO
// ==========================================

botaoSair.addEventListener(
  "click",
  async () => {

    if (!supabaseMenu) {
      return;
    }

    botaoSair.disabled = true;

    try {

      const { error } =
        await supabaseMenu.auth.signOut();

      if (error) {
        throw error;
      }

      window.location.replace("./index.html");

    } catch (erro) {

      console.error(
        "Erro ao encerrar sessão:",
        erro
      );

      mensagem.textContent =
        "Não foi possível encerrar a sessão.";

      botaoSair.disabled = false;
    }
  }
);

// ==========================================
// INICIALIZAR
// ==========================================

iniciarMenu();
