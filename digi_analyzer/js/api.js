const API_BASE = "https://digi-api.com/api/v1";
const CHAVE_CACHE = "danalyzer-cache-v1";
const TEMPO_CACHE = 7 * 24 * 60 * 60 * 1000;

async function buscarDigimons(page = 0, pageSize = 100) {
    const url = `${API_BASE}/digimon?page=${page}&pageSize=${pageSize}`;

    const resposta = await fetch(url);

    if (!resposta.ok) {
        throw new Error(`Erro HTTP: ${resposta.status}`);
    }

    return await resposta.json();
}

async function buscarTodosDigimons() {
    const quantidadePorPagina = 100;
    const primeiraPagina = await buscarDigimons(0, quantidadePorPagina);
    const totalPaginas = primeiraPagina.pageable?.totalPages || 1;

    const promessas = [];

    for (let pagina = 1; pagina < totalPaginas; pagina++) {
        promessas.push(buscarDigimons(pagina, quantidadePorPagina));
    }

    const outrasPaginas = await Promise.all(promessas);

    const digimonsPorId = new Map();

    [primeiraPagina, ...outrasPaginas].forEach(pagina => {
        (pagina.content || []).forEach(digimon => {
            if (digimon.id && !digimonsPorId.has(digimon.id)) {
                digimonsPorId.set(digimon.id, {
                    id: digimon.id,
                    name: digimon.name || "Sem nome",
                    image: digimon.image || ""
                });
            }
        });
    });

    return [...digimonsPorId.values()];
}

async function buscarDigimonPorId(id) {
    const resposta = await fetch(`${API_BASE}/digimon/${id}`);

    if (!resposta.ok) {
        const erro = new Error(`Erro HTTP: ${resposta.status}`);
        erro.status = resposta.status;
        throw erro;
    }

    return await resposta.json();
}

function lerCache() {
    try {
        const texto = localStorage.getItem(CHAVE_CACHE);

        if (!texto) return null;

        const cache = JSON.parse(texto);

        if (Date.now() - cache.data > TEMPO_CACHE) return null;
        if (!Array.isArray(cache.digimons) || cache.digimons.length === 0) return null;

        return cache.digimons;

    } catch (erro) {
        return null;
    }
}

function salvarCache(digimons) {
    try {
        localStorage.setItem(
            CHAVE_CACHE,
            JSON.stringify({ data: Date.now(), digimons })
        );
    } catch (erro) {
        console.error("Não foi possível salvar o cache:", erro);
    }
}

async function carregarListaDigimons() {
    const digimonsEmCache = lerCache();

    if (digimonsEmCache) {
        return digimonsEmCache;
    }

    const digimons = await buscarTodosDigimons();

    salvarCache(digimons);

    return digimons;
}

function resumirDetalhes(detalhes) {
    return {
        levels: (detalhes.levels || []).map(item => item.level).filter(Boolean),
        types: (detalhes.types || []).map(item => item.type).filter(Boolean),
        attributes: (detalhes.attributes || []).map(item => item.attribute).filter(Boolean),
        releaseDate: detalhes.releaseDate || null,
        releaseCarregado: true,
        detalhes: true
    };
}

async function carregarDetalhes(digimons, aoProgredir) {
    const pendentes = digimons.filter(digimon => !digimon.detalhes || !digimon.releaseCarregado);

    let indice = 0;
    let concluidos = 0;
    let falhas = 0;

    async function trabalhador() {
        while (indice < pendentes.length) {
            const digimon = pendentes[indice++];

            try {
                const dados = await buscarDigimonPorId(digimon.id);
                Object.assign(digimon, resumirDetalhes(dados));
            } catch (erro) {
                falhas++;
                console.error(`Erro ao buscar detalhes de ${digimon.name}:`, erro);
            }

            concluidos++;

            if (concluidos % 100 === 0) {
                salvarCache(digimons);
            }

            aoProgredir(concluidos, pendentes.length);
        }
    }

    const trabalhadores = Array.from(
        { length: 6 },
        () => trabalhador()
    );

    await Promise.all(trabalhadores);

    salvarCache(digimons);

    return falhas;
}
