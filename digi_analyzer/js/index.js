const orderReleaseBtn = document.getElementById("order-release-btn");
const randomBtn = document.getElementById("random-btn");
const orderNameBtn = document.getElementById("order-name-btn");
const orderIdBtn = document.getElementById("order-id-btn");
const orderLevelBtn = document.getElementById("order-level-btn");
const clearFiltersBtn = document.getElementById("clear-filters-btn");
const searchInput = document.getElementById("search-input");
const statusCatalogo = document.getElementById("status-catalogo");

const listaDigimons = document.getElementById("lista-digimons");

const ordemDosNiveis = ["Baby I", "Baby II", "Child", "Adult", "Perfect", "Ultimate", "Armor", "Hybrid", "Unknown"];

let todosDigimons = [];
let ordenacaoAtual = "id";
let quantidadeExibida = 0;
let textoProgresso = "";

searchInput.closest("form").addEventListener("submit", (event) => {
    event.preventDefault();
});

randomBtn.addEventListener("click", () => {
    if (todosDigimons.length === 0) return;

    const digimonAleatorio =
        todosDigimons[Math.floor(Math.random() * todosDigimons.length)];

    window.location.href = `info.html?digimon=${digimonAleatorio.id}`;
});

function obterFiltroSelecionado(grupo) {
    return document.querySelector(`input[name="${grupo}"]:checked`).value;
}

function posicaoDoNivel(digimon) {
    const posicoes = (digimon.levels || [])
        .map(nivel => ordemDosNiveis.indexOf(nivel))
        .filter(posicao => posicao !== -1);

    if (posicoes.length === 0) return 999;

    return Math.min(...posicoes);
}

function obterAnoRelease(digimon) {
    const ano = Number(digimon.releaseDate);

    if (
        !digimon.releaseCarregado ||
        !digimon.releaseDate ||
        !Number.isFinite(ano)
    ) {
        return null;
    }

    return ano;
}

function compararDigimons(a, b) {
    if (ordenacaoAtual === "name") {
        return String(a.name).localeCompare(String(b.name)) || a.id - b.id;
    }

    if (ordenacaoAtual === "level") {
        return (
            posicaoDoNivel(a) - posicaoDoNivel(b) ||
            String(a.name).localeCompare(String(b.name)) ||
            a.id - b.id
        );
    }

    if (ordenacaoAtual === "release") {
        const anoA = obterAnoRelease(a);
        const anoB = obterAnoRelease(b);

        if (anoA === null && anoB !== null) return 1;
        if (anoA !== null && anoB === null) return -1;

        if (anoA !== null && anoB !== null && anoA !== anoB) {
            return anoA - anoB;
        }

        return String(a.name).localeCompare(String(b.name)) || a.id - b.id;
    }

    return a.id - b.id;
}

function marcarBotaoDeOrdenacao() {
    orderNameBtn.classList.toggle("ativo", ordenacaoAtual === "name");
    orderIdBtn.classList.toggle("ativo", ordenacaoAtual === "id");
    orderLevelBtn.classList.toggle("ativo", ordenacaoAtual === "level");
    orderReleaseBtn.classList.toggle("ativo", ordenacaoAtual === "release");
}

function atualizarStatus() {
    let texto = `${quantidadeExibida} de ${todosDigimons.length} Digimons exibidos`;

    if (textoProgresso) {
        texto += ` - ${textoProgresso}`;
    }

    statusCatalogo.textContent = texto;
}

function atualizarCatalogo() {

    const pesquisa = searchInput.value.trim().toLowerCase();
    const level = obterFiltroSelecionado("level");
    const type = obterFiltroSelecionado("type");
    const attribute = obterFiltroSelecionado("attribute");

    const resultado = todosDigimons.filter(digimon => {

        const nome = String(digimon.name).toLowerCase();
        const id = String(digimon.id);

        const correspondePesquisa =
            nome.includes(pesquisa) ||
            id.includes(pesquisa);

        const correspondeLevel =
            level === "all" ||
            (digimon.levels || []).includes(level);

        const correspondeType =
            type === "all" ||
            (digimon.types || []).includes(type);

        const correspondeAttribute =
            attribute === "all" ||
            (digimon.attributes || []).includes(attribute);

        return (
            correspondePesquisa &&
            correspondeLevel &&
            correspondeType &&
            correspondeAttribute
        );
    });

    resultado.sort(compararDigimons);

    exibirDigimons(resultado);
}

orderNameBtn.addEventListener("click", () => {
    ordenacaoAtual = "name";
    marcarBotaoDeOrdenacao();
    atualizarCatalogo();
});

orderIdBtn.addEventListener("click", () => {
    ordenacaoAtual = "id";
    marcarBotaoDeOrdenacao();
    atualizarCatalogo();
});

orderLevelBtn.addEventListener("click", () => {
    ordenacaoAtual = "level";
    marcarBotaoDeOrdenacao();
    atualizarCatalogo();
});

orderReleaseBtn.addEventListener("click", () => {
    ordenacaoAtual = "release";
    marcarBotaoDeOrdenacao();
    atualizarCatalogo();
});

searchInput.addEventListener("input", atualizarCatalogo);

document.querySelector(".radio-group").addEventListener("change", atualizarCatalogo);

clearFiltersBtn.addEventListener("click", () => {
    document.querySelectorAll('.radio-group input[value="all"]').forEach(opcao => {
        opcao.checked = true;
    });

    atualizarCatalogo();
});

function abrirInformacoes(id) {
    window.location.href = `info.html?digimon=${id}`;
}

// Cria os cartões
function criarCard(digimon) {

    const card = document.createElement("article");
    card.classList.add("Card");

    card.dataset.digimon = digimon.id;
    card.tabIndex = 0;
    card.setAttribute("role", "link");
    card.setAttribute("aria-label", `${digimon.name}, número ${digimon.id}`);

    const imagem = document.createElement("img");
    imagem.classList.add("card-image");
    imagem.src = digimon.image;
    imagem.alt = digimon.name;
    imagem.loading = "lazy";

    imagem.addEventListener("error", () => {
        imagem.src = "../../assets/images/digimon.webp";
    }, { once: true });

    const informacoes = document.createElement("div");
    informacoes.classList.add("card-info");

    const numero = document.createElement("span");
    numero.classList.add("card-number");
    numero.textContent = `#${digimon.id}`;

    const nome = document.createElement("h2");
    nome.textContent = digimon.name;

    informacoes.appendChild(numero);
    informacoes.appendChild(nome);

    card.appendChild(imagem);
    card.appendChild(informacoes);

    card.addEventListener("click", () => {
        abrirInformacoes(digimon.id);
    });

    card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            abrirInformacoes(digimon.id);
        }
    });

    return card;
}

// Exibe os Digimons na tela
function exibirDigimons(digimons) {

    listaDigimons.innerHTML = "";

    quantidadeExibida = digimons.length;
    atualizarStatus();

    if (digimons.length === 0) {
        const mensagem = document.createElement("p");
        mensagem.classList.add("mensagem");
        mensagem.textContent = "Nenhum Digimon encontrado.";

        listaDigimons.appendChild(mensagem);
        return;
    }

    const cards = document.createDocumentFragment();

    digimons.forEach(digimon => {
        cards.appendChild(criarCard(digimon));
    });

    listaDigimons.appendChild(cards);
}

function exibirCarregando() {
    listaDigimons.innerHTML = "";
    statusCatalogo.textContent = "";

    const mensagem = document.createElement("p");
    mensagem.id = "carregando";
    mensagem.classList.add("mensagem");

    const indicador = document.createElement("span");
    indicador.classList.add("spinner");

    mensagem.appendChild(indicador);
    mensagem.appendChild(document.createTextNode("Carregando Digimons..."));

    listaDigimons.appendChild(mensagem);
}

function exibirErro() {
    listaDigimons.innerHTML = "";
    statusCatalogo.textContent = "";

    const mensagem = document.createElement("p");
    mensagem.classList.add("mensagem", "erro");
    mensagem.textContent =
        "Não foi possível carregar os Digimons. Verifique sua conexão e tente novamente.";

    const botao = document.createElement("button");
    botao.type = "button";
    botao.classList.add("btn-tentar-novamente");
    botao.textContent = "Tentar novamente";
    botao.addEventListener("click", iniciarCatalogo);

    mensagem.appendChild(botao);
    listaDigimons.appendChild(mensagem);
}

function adicionarOpcaoFiltro(container, grupo, nome, selecionado) {

    const label = document.createElement("label");
    const input = document.createElement("input");

    input.type = "radio";
    input.name = grupo;
    input.value = nome;
    input.checked = selecionado;

    label.appendChild(input);
    label.appendChild(document.createTextNode(nome));

    container.appendChild(label);
}

// Monta as opções dos filtros a partir dos dados carregados
function montarOpcoesFiltro(containerId, grupo, propriedade) {

    const container = document.getElementById(containerId);
    const selecionado = obterFiltroSelecionado(grupo);

    const nomes = [...new Set(
        todosDigimons.flatMap(digimon => digimon[propriedade] || [])
    )].sort((a, b) => a.localeCompare(b));

    while (container.children.length > 1) {
        container.lastChild.remove();
    }

    nomes.forEach(nome => {
        adicionarOpcaoFiltro(container, grupo, nome, nome === selecionado);
    });

    if (selecionado !== "all" && !nomes.includes(selecionado)) {
        container.querySelector('input[value="all"]').checked = true;
    }
}

function montarFiltros() {
    montarOpcoesFiltro("level-options", "level", "levels");
    montarOpcoesFiltro("type-options", "type", "types");
    montarOpcoesFiltro("attribute-options", "attribute", "attributes");
}

// Carrega os dados da API
async function iniciarCatalogo() {

    exibirCarregando();

    try {
        todosDigimons = await carregarListaDigimons();

    } catch (erro) {
        console.error("Erro ao carregar Digimons:", erro);
        exibirErro();
        return;
    }

    montarFiltros();
    atualizarCatalogo();

   const pendentes = todosDigimons.filter(digimon => !digimon.detalhes || !digimon.releaseCarregado).length;

    if (pendentes === 0) return;

    textoProgresso = "carregando dados dos filtros, os resultados filtrados ainda estão incompletos";
    atualizarStatus();

    const falhas = await carregarDetalhes(todosDigimons, (concluidos, total) => {
        textoProgresso = `carregando dados dos filtros (${concluidos}/${total}), os resultados filtrados ainda estão incompletos`;
        atualizarStatus();
    });

    textoProgresso = falhas > 0
        ? `${falhas} Digimons sem dados de filtro, nova tentativa na próxima visita`
        : "";

    montarFiltros();
    atualizarCatalogo();
}

iniciarCatalogo();
