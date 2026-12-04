const orderReleaseBtn = document.getElementById("order-release-btn");
const randomBtn = document.getElementById("random-btn");
const orderNameBtn = document.getElementById("order-name-btn");
const orderIdBtn = document.getElementById("order-id-btn");
const orderLevelBtn = document.getElementById("order-level-btn");
const menu = document.getElementById("menu");
const searchInput = document.getElementById("search-input");

const listaDigimons = document.getElementById("lista-digimons");
let digimonsComRelease = null;
let todosDigimons = [];

// Impede o envio tradicional do formulário
searchInput.closest("form").addEventListener("submit", (event) => {
    event.preventDefault();
});

// Menu de níveis
menu.addEventListener("click", async (event) => {
    const opcao = event.target.closest("[data-level]");

    if (!opcao) return;

    event.preventDefault();

    try {
        const nivel = opcao.dataset.level;
        const resultado = await buscarDigimonsPorNivel(nivel);

        exibirDigimons(resultado);
        menu.classList.remove("aberto");

    } catch (erro) {
        console.error("Erro ao filtrar nível:", erro);
    }
});

// Abre e fecha o menu
orderLevelBtn.addEventListener("click", () => {
    menu.classList.toggle("aberto");
});

// Digimon aleatório
randomBtn.addEventListener("click", () => {
    if (todosDigimons.length === 0) return;

    const digimonAleatorio =
        todosDigimons[Math.floor(Math.random() * todosDigimons.length)];

    window.location.href = `info.html?digimon=${digimonAleatorio.id}`;
});

// Ordenar por nome
orderNameBtn.addEventListener("click", () => {
    const ordenados = [...todosDigimons];

    ordenados.sort((a, b) => a.name.localeCompare(b.name));

    exibirDigimons(ordenados);
});

// Ordenar por ID
orderIdBtn.addEventListener("click", () => {
    const ordenados = [...todosDigimons];

    ordenados.sort((a, b) => a.id - b.id);

    exibirDigimons(ordenados);
});

async function carregarDatasLancamento() {

    const resultados = [];
    let indice = 0;

    async function trabalhador() {

        while (indice < todosDigimons.length) {

            const posicao = indice++;
            const digimon = todosDigimons[posicao];

            try {
                const detalhes = await buscarDigimonPorId(digimon.id);

                resultados[posicao] = {
                    ...digimon,
                    releaseDate: detalhes.releaseDate || null
                };

            } catch (erro) {
                console.error(`Erro ao buscar ${digimon.name}:`, erro);

                resultados[posicao] = {
                    ...digimon,
                    releaseDate: null
                };
            }
        }
    }

    const trabalhadores = Array.from(
        { length: 8 },
        () => trabalhador()
    );

    await Promise.all(trabalhadores);

    return resultados;
}

orderReleaseBtn.addEventListener("click", async () => {

    try {

        if (!digimonsComRelease) {
            orderReleaseBtn.disabled = true;
            orderReleaseBtn.textContent = "Carregando datas...";

            digimonsComRelease = await carregarDatasLancamento();
        }

        const ordenados = [...digimonsComRelease];

        ordenados.sort((a, b) => {

            if (!a.releaseDate) return 1;
            if (!b.releaseDate) return -1;

            return Number(a.releaseDate) - Number(b.releaseDate);
        });

        exibirDigimons(ordenados);

    } catch (erro) {
        console.error("Erro ao ordenar por data:", erro);

    } finally {
        orderReleaseBtn.disabled = false;
        orderReleaseBtn.textContent = "OrderByRelease";
    }
});

// Cria os cartões
function criarCard(digimon) {

    const card = document.createElement("article");
    card.classList.add("Card");

    card.dataset.digimon = digimon.id;

    const imagem = document.createElement("img");
    imagem.classList.add("card-image");
    imagem.src = digimon.image;
    imagem.alt = digimon.name;
    imagem.loading = "lazy";

    const informacoes = document.createElement("div");
    informacoes.classList.add("card-info");

    const numero = document.createElement("span");
    numero.classList.add("card-number");
    numero.textContent = `#${digimon.id}`;

    const nome = document.createElement("h1");
    nome.textContent = digimon.name;

    informacoes.appendChild(numero);
    informacoes.appendChild(nome);

    card.appendChild(imagem);
    card.appendChild(informacoes);

    // Abre a página de informações
    card.addEventListener("click", () => {
        window.location.href = `info.html?digimon=${digimon.id}`;
    });

    listaDigimons.appendChild(card);
}

// Exibe os Digimons na tela
function exibirDigimons(digimons) {

    listaDigimons.innerHTML = "";

    digimons.forEach(digimon => {
        criarCard(digimon);
    });
}

// Carrega os dados da API
async function iniciarCatalogo() {

    try {
        todosDigimons = await buscarTodosDigimons();

        exibirDigimons(todosDigimons);

    } catch (erro) {
        console.error("Erro ao carregar Digimons:", erro);

        listaDigimons.textContent =
            "Não foi possível carregar os Digimons.";
    }
}


// Pesquisa por nome ou ID
searchInput.addEventListener("input", () => {

    const pesquisa = searchInput.value.trim().toLowerCase();

    const resultado = todosDigimons.filter(digimon => {

        const nome = digimon.name.toLowerCase();
        const id = String(digimon.id);

        return nome.includes(pesquisa) || id.includes(pesquisa);
    });

    exibirDigimons(resultado);
});

// Carrega as opções dos filtros
async function carregarOpcoesFiltro(endpoint, containerId, grupo) {

    const container = document.getElementById(containerId);

    try {
        const resposta = await fetch(`${API_BASE}/${endpoint}`);

        if (!resposta.ok) {
            throw new Error(`Erro ao buscar ${endpoint}`);
        }

        const dados = await resposta.json();

        // Aceita diferentes formatos de resposta
        const itens = dados.content?.fields || [];

        const nomes = [...new Set(
            itens.map(item =>
                typeof item === "string" ? item : item.name
            ).filter(Boolean)
        )].sort((a, b) => a.localeCompare(b));

        nomes.forEach(nome => {

            const label = document.createElement("label");
            const input = document.createElement("input");

            input.type = "radio";
            input.name = grupo;
            input.value = nome;

            label.appendChild(input);
            label.appendChild(document.createTextNode(nome));

            container.appendChild(label);
        });

    } catch (erro) {
        console.error(`Erro ao carregar ${grupo}:`, erro);
    }
}


function filtrarDigimons() {

    const pesquisa = searchInput.value.trim().toLowerCase();

    // Recupera os filtros selecionados
    const level = document.querySelector(
        'input[name="level"]:checked'
    ).value;

    const type = document.querySelector(
        'input[name="type"]:checked'
    ).value;

    const attribute = document.querySelector(
        'input[name="attribute"]:checked'
    ).value;

    const resultado = todosDigimons.filter(digimon => {

        const nome = digimon.name.toLowerCase();
        const id = String(digimon.id);

        // Pesquisa por nome ou ID
        const correspondePesquisa =
            nome.includes(pesquisa) ||
            id.includes(pesquisa);

        // Verifica Level, Type e Attribute
        const correspondeLevel =
            level === "all" ||
            digimon.levels?.some(item => item.level === level);

        const correspondeType =
            type === "all" ||
            digimon.types?.some(item => item.type === type);

        const correspondeAttribute =
            attribute === "all" ||
            digimon.attributes?.some(item => item.attribute === attribute);

        return (
            correspondePesquisa &&
            correspondeLevel &&
            correspondeType &&
            correspondeAttribute
        );
    });

    exibirDigimons(resultado);
}

// Pesquisa por nome ou ID
searchInput.addEventListener("input", filtrarDigimons);

async function buscarDigimonsComRelease(digimons) {
    const resultado = [];
    const tamanhoLote = 20;

    for (let inicio = 0; inicio < digimons.length; inicio += tamanhoLote) {
        const lote = digimons.slice(inicio, inicio + tamanhoLote);

        const detalhes = await Promise.all(
            lote.map(async (digimon) => {
                try {
                    const dados = await buscarDigimonPorId(digimon.id);

                    return {
                        ...digimon,
                        releaseDate: dados.releaseDate || null
                    };

                } catch (erro) {
                    console.error(
                        `Não foi possível obter a data de lançamento de ${digimon.name}:`,
                        erro
                    );

                    return {
                        ...digimon,
                        releaseDate: null
                    };
                }
            })
        );

        resultado.push(...detalhes);
    }

    return resultado;
}

// Inicializa os filtros
function iniciarFiltros() {

    carregarOpcoesFiltro("level", "level-options", "level");
    carregarOpcoesFiltro("type", "type-options", "type");
    carregarOpcoesFiltro("attribute", "attribute-options", "attribute");
}

console.log("Index.js executou até o final!");

// Inicialização
iniciarCatalogo();
iniciarFiltros();
