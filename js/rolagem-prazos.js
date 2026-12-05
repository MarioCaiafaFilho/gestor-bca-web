
"use strict";

// ==========================================
// GESTOR BCA - ROLAGEM HORIZONTAL FIXA
// PRAZOS E AUDIENCIAS
// ==========================================

(() => {
  const abaPrazos =
    document.getElementById("conteudoPrazos");

  const abaAudiencias =
    document.getElementById("conteudoAudiencias");
      const abaClientes =
    document.getElementById("conteudoClientes");

  const barra =
    document.getElementById("barraRolagemPrazos");

  const controle = barra?.querySelector(
    ".rolagem-prazos-controle"
  );

  const largura = barra?.querySelector(
    ".rolagem-prazos-largura"
  );

  if (
    !abaPrazos ||
    !abaAudiencias ||
    !abaClientes ||
    !barra ||
    !controle ||
    !largura
  ) {
    console.error(
      "Elementos da rolagem horizontal não encontrados."
    );
    return;
  }

  const tabelasPrazos = Array.from(
    abaPrazos.querySelectorAll(".tabela-rolagem")
  );

  const tabelasAudiencias = Array.from(
    abaAudiencias.querySelectorAll(".tabela-rolagem")
  );

   const tabelasClientes = Array.from(
    abaClientes.querySelectorAll(".tabela-rolagem")
  );

  const todasTabelas = [
    ...tabelasPrazos,
    ...tabelasAudiencias,
    ...tabelasClientes
  ];

  let tabelaAtiva = null;
  let sincronizando = false;
  let atualizacaoAgendada = false;

  // ==========================================
  // IDENTIFICAR ABA ATIVA
  // ==========================================

  function estaVisivel(elemento) {
    return (
      elemento &&
      !elemento.hidden &&
      getComputedStyle(elemento).display !== "none"
    );
  }

  function obterTabelasAtivas() {
    if (estaVisivel(abaPrazos)) {
      return tabelasPrazos;
    }
    if (estaVisivel(abaAudiencias)) {
      return tabelasAudiencias;
    }

    if (estaVisivel(abaClientes)) {
      return tabelasClientes;
    }

    return [];
  }

  // ==========================================
  // IDENTIFICAR TABELA VISIVEL
  // ==========================================

  function obterTabelaVisivel(tabelas) {
    const alturaTela = window.innerHeight;
    const centroTela = alturaTela / 2;

    let melhorTabela = null;
    let melhorPontuacao = -Infinity;

    for (const tabela of tabelas) {
      const area = tabela.getBoundingClientRect();

      if (area.width === 0 || area.height === 0) {
        continue;
      }

      const topoVisivel = Math.max(0, area.top);
      const baseVisivel = Math.min(
        alturaTela,
        area.bottom
      );

      const alturaVisivel = Math.max(
        0,
        baseVisivel - topoVisivel
      );

      const centroTabela = Math.max(
        area.top,
        Math.min(centroTela, area.bottom)
      );

      const distanciaCentro = Math.abs(
        centroTabela - centroTela
      );

      const pontuacao =
        alturaVisivel > 0
          ? 100000 + alturaVisivel - distanciaCentro
          : -Math.min(
              Math.abs(area.top - centroTela),
              Math.abs(area.bottom - centroTela)
            );

      if (pontuacao > melhorPontuacao) {
        melhorPontuacao = pontuacao;
        melhorTabela = tabela;
      }
    }

    return melhorTabela;
  }

  // ==========================================
  // ATUALIZAR POSICAO DA BARRA
  // ==========================================

  function atualizarBarra() {
    atualizacaoAgendada = false;

    const tabelas = obterTabelasAtivas();

    if (!tabelas.length) {
      barra.hidden = true;
      tabelaAtiva = null;
      return;
    }

    const tabela = obterTabelaVisivel(tabelas);

    if (!tabela) {
      barra.hidden = true;
      tabelaAtiva = null;
      return;
    }

    tabelaAtiva = tabela;

    const larguraTabela = tabela.scrollWidth;
    const larguraVisivel = tabela.clientWidth;

    if (larguraTabela <= larguraVisivel + 1) {
      barra.hidden = true;
      return;
    }

    const area = tabela.getBoundingClientRect();

    barra.style.left = `${area.left}px`;
    barra.style.width = `${area.width}px`;
    barra.style.padding = "9px 0 11px";

    largura.style.width = `${larguraTabela}px`;

    barra.hidden = false;

    if (!sincronizando) {
      controle.scrollLeft = tabela.scrollLeft;
    }
  }

  function agendarAtualizacao() {
    if (atualizacaoAgendada) return;

    atualizacaoAgendada = true;

    requestAnimationFrame(atualizarBarra);
  }

  // ==========================================
  // SINCRONIZAR ROLAGEM
  // ==========================================

  controle.addEventListener("scroll", () => {
    if (!tabelaAtiva || sincronizando) return;

    sincronizando = true;

    tabelaAtiva.scrollLeft = controle.scrollLeft;

    sincronizando = false;
  });

  for (const tabela of todasTabelas) {
    tabela.addEventListener("scroll", () => {
      if (
        tabela !== tabelaAtiva ||
        sincronizando
      ) {
        return;
      }

      sincronizando = true;

      controle.scrollLeft = tabela.scrollLeft;

      sincronizando = false;
    });
  }

  // ==========================================
  // EVENTOS DE ATUALIZACAO
  // ==========================================

  window.addEventListener(
    "scroll",
    agendarAtualizacao,
    { passive: true }
  );

  window.addEventListener(
    "resize",
    agendarAtualizacao
  );

  document.querySelectorAll(".aba-bonavere")
    .forEach(botao => {
      botao.addEventListener("click", () => {
        requestAnimationFrame(
          agendarAtualizacao
        );
      });
    });

  // Recalcular quando tabelas forem
  // carregadas, filtradas ou modificadas.

  const observador = new MutationObserver(
    agendarAtualizacao
  );

  for (const tabela of todasTabelas) {
    observador.observe(tabela, {
      childList: true,
      subtree: true
    });
  }

  agendarAtualizacao();
})();
