
const parametros = new URLSearchParams(window.location.search);

const id = parametros.get("digimon");

const nomeDigimon = document.getElementById("digimon-name");
const imagemDigimon = document.getElementById("digimon-image");
const botaoAnterior = document.getElementById("botao-anterior");
const botaoProximo = document.getElementById("botao-proximo");

let idAnterior = null;
let idProximo = null;

function idValido(valor) {
    return /^[1-9][0-9]*$/.test(valor || "");
}

// Retorna os valores encontrados em uma lista
function obterValores(lista, propriedade) {

    if (!Array.isArray(lista)) {
        return "Não informado";
    }

    const valores = lista
        .map(item => item[propriedade])
        .filter(Boolean);

    return valores.length > 0
        ? valores.join(", ")
        : "Não informado";
}

function limparCaracteristicas() {
    ["Nivel", "Tipo", "Atributo", "Campo", "Capacidade"].forEach(campo => {
        document.getElementById(campo).textContent = "";
    });

    document.getElementById("digimon-evolucoes").innerHTML = "";
    imagemDigimon.removeAttribute("src");
}

// Exibe as evoluções
function exibirEvolucoes(lista) {

    const elemento = document.getElementById("digimon-evolucoes");

    elemento.innerHTML = "";

    if (!Array.isArray(lista) || lista.length === 0) {
        elemento.textContent = "Nenhuma evolução cadastrada.";
        return;
    }

    lista.forEach(evolucao => {

        const item = document.createElement("li");
        const link = document.createElement("a");

        link.textContent = evolucao.digimon || evolucao.name;

        if (evolucao.id) {
            link.href = `info.html?digimon=${evolucao.id}`;
        } else {
            link.href = "#";
        }

        item.appendChild(link);
        elemento.appendChild(item);
    });
}

// Carrega as informações do Digimon
async function carregarInformacoes() {

    if (!id) {
        nomeDigimon.textContent = "Nenhum Digimon selecionado.";
        limparCaracteristicas();
        return;
    }

    if (!idValido(id)) {
        nomeDigimon.textContent = "Identificador de Digimon inválido.";
        limparCaracteristicas();
        return;
    }

    try {

        const dados = await buscarDigimonPorId(id);

        if (!dados || !dados.name) {
            throw new Error("Resposta sem dados do Digimon");
        }

        document.title = `${dados.name} - Cartão D_A`;

        // Nome
        nomeDigimon.textContent = dados.name;

        // Imagem
        imagemDigimon.src = dados.images?.[0]?.href || dados.image || "../../assets/images/digimon.webp";
        imagemDigimon.alt = dados.name;

        imagemDigimon.addEventListener("error", () => {
            imagemDigimon.src = "../../assets/images/digimon.webp";
        }, { once: true });

        // Características
        document.getElementById("Nivel").textContent =
            `Nível: ${obterValores(dados.levels, "level")}`;

        document.getElementById("Tipo").textContent =
            `Tipo: ${obterValores(dados.types, "type")}`;

        document.getElementById("Atributo").textContent =
            `Atributo: ${obterValores(dados.attributes, "attribute")}`;

        document.getElementById("Campo").textContent =
            `Campo: ${obterValores(dados.fields, "field")}`;

        document.getElementById("Capacidade").textContent =
            `Habilidades: ${obterValores(dados.skills, "skill")}`;

        // Evoluções
        exibirEvolucoes(dados.nextEvolutions);

    } catch (erro) {

        console.error("Erro ao carregar informações:", erro);

        limparCaracteristicas();

        if (erro.status === 404 || erro.status === 400) {
            nomeDigimon.textContent = "Digimon não encontrado.";
        } else {
            nomeDigimon.textContent =
                "Não foi possível carregar o Digimon. Verifique sua conexão e tente novamente.";
        }
    }
}

botaoAnterior.addEventListener("click", () => {
    if (idAnterior !== null) {
        window.location.href = `info.html?digimon=${idAnterior}`;
    }
});

botaoProximo.addEventListener("click", () => {
    if (idProximo !== null) {
        window.location.href = `info.html?digimon=${idProximo}`;
    }
});

// Sistema de avanço e retrocesso de digimons, usando somente IDs que existem
async function configurarNavegacao() {

    if (!idValido(id)) return;

    try {
        const digimons = await carregarListaDigimons();

        const ids = digimons
            .map(digimon => digimon.id)
            .sort((a, b) => a - b);

        const posicao = ids.indexOf(Number(id));

        if (posicao === -1) return;

        if (posicao > 0) {
            idAnterior = ids[posicao - 1];
            botaoAnterior.disabled = false;
        }

        if (posicao < ids.length - 1) {
            idProximo = ids[posicao + 1];
            botaoProximo.disabled = false;
        }

    } catch (erro) {
        console.error("Erro ao carregar a lista para a navegação:", erro);
    }
}

carregarInformacoes();
configurarNavegacao();
