// BARBEARIA DO LE
// Projeto Integrador - ADS
// Natalia Fumero da Silva

const CHAVE = "barbearia-do-le-v1";

let dados = {
    clientes: [],
    servicos: [],
    agenda: [],
    financeiro: []
};

try {
    const salvo = localStorage.getItem(CHAVE);
    if (salvo) dados = JSON.parse(salvo);
} catch (erro) {
    alert("Não foi possível recuperar os dados.");
}

const $ = id => document.getElementById(id);

const moeda = valor =>
    Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

const seguro = valor =>
    String(valor ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[c]));

const idNovo = () =>
    Date.now().toString(36) +
    Math.random().toString(36).slice(2);

function hoje(data = new Date()) {
    return [
        data.getFullYear(),
        String(data.getMonth() + 1).padStart(2, "0"),
        String(data.getDate()).padStart(2, "0")
    ].join("-");
}

function dataBR(data) {
    return data.split("-").reverse().join("/");
}

function primeiroDia() {
    return hoje().slice(0, 7) + "-01";
}

function salvar() {
    try {
        localStorage.setItem(CHAVE, JSON.stringify(dados));
        atualizarDashboard();
    } catch (erro) {
        alert("Falha ao salvar. Verifique o navegador.");
    }
}

function calcularTotal(lista) {
    return lista.reduce((total, item) =>
        total + Math.round(Number(item.valor) * 100), 0) / 100;
}

function movimentacoes() {
    const atendimentos = dados.agenda
        .filter(a => a.status === "Concluído")
        .map(a => ({
            data: a.dataPagamento || a.data,
            descricao: a.servico + " - " + a.cliente,
            tipo: "Receita",
            valor: a.valor,
            forma: a.forma || ""
        }));

    return [...dados.financeiro, ...atendimentos];
}

function resumo(inicio, fim) {
    const lista = movimentacoes().filter(m =>
        m.data >= inicio && m.data <= fim
    );

    const receitas = calcularTotal(
        lista.filter(m => m.tipo === "Receita")
    );

    const despesas = calcularTotal(
        lista.filter(m => m.tipo === "Despesa")
    );

    return {
        receitas,
        despesas,
        saldo: receitas - despesas,
        lista
    };
}

function tabela(colunas, linhas) {
    if (!linhas.length) {
        return '<p class="empty-state">Nenhum registro encontrado.</p>';
    }

    return `
        <div class="table-container">
        <table>
            <thead><tr>
                ${colunas.map(c => `<th>${c}</th>`).join("")}
            </tr></thead>
            <tbody>
                ${linhas.map(l => `
                    <tr>${l.map(c => `<td>${c}</td>`).join("")}</tr>
                `).join("")}
            </tbody>
        </table>
        </div>
    `;
}

function campo(rotulo, nome, tipo = "text", extra = "") {
    return `<label>${rotulo}
        <input name="${nome}" type="${tipo}" ${extra} required>
    </label>`;
}

function botaoExcluir(tipo, id) {
    return `<button type="button" class="btn-danger"
        data-excluir="${tipo}" data-id="${seguro(id)}">
        Excluir
    </button>`;
}

function atualizarDashboard() {
    const periodo = resumo(primeiroDia(), hoje());

    $("total-receitas").textContent = moeda(periodo.receitas);
    $("total-despesas").textContent = moeda(periodo.despesas);
    $("saldo").textContent = moeda(periodo.saldo);

    $("total-atendimentos").textContent =
        dados.agenda.filter(a =>
            a.status === "Concluído" &&
            a.data >= primeiroDia() &&
            a.data <= hoje()
        ).length;

    const proximos = dados.agenda
        .filter(a =>
            a.status === "Agendado" &&
            a.data + "T" + a.hora >=
            hoje() + "T" + new Date().toTimeString().slice(0, 5)
        )
        .sort((a, b) =>
            (a.data + a.hora).localeCompare(b.data + b.hora)
        ).slice(0, 5);

    $("proximos-agendamentos").innerHTML = tabela(
        ["Cliente", "Serviço", "Data", "Horário"],
        proximos.map(a => [
            seguro(a.cliente),
            seguro(a.servico),
            dataBR(a.data),
            seguro(a.hora)
        ])
    );

    const semana = [];

    for (let i = 6; i >= 0; i--) {
        const dia = new Date();
        dia.setDate(dia.getDate() - i);
        const data = hoje(dia);

        semana.push({
            dia: dia.toLocaleDateString("pt-BR", {
                weekday: "short"
            }),
            valor: resumo(data, data).receitas
        });
    }

    const maximo = Math.max(1, ...semana.map(d => d.valor));

    $("grafico-faturamento").innerHTML = `
        <div class="chart">
            ${semana.map(d => `
                <div class="chart-column">
                    <small>${moeda(d.valor)}</small>
                    <div class="chart-bar"
                        style="height:${Math.max(3,
                            d.valor / maximo * 130)}px">
                    </div>
                    <span class="chart-label">${d.dia}</span>
                </div>
            `).join("")}
        </div>
    `;
}

// CADASTRO DE CLIENTES

function mostrarClientes() {
    $("clientes").innerHTML = `
        <div class="panel">
            <h2>Novo cliente</h2>

            <form id="form-cliente">
                <div class="form-grid">
                    ${campo("Nome completo", "nome", "text",
                        'maxlength="100"')}
                    ${campo("Telefone", "telefone", "tel",
                        'maxlength="20"')}
                </div>
                <button type="submit">Cadastrar cliente</button>
            </form>
        </div>

        <div class="panel">
            <h2>Clientes cadastrados</h2>
            ${tabela(
                ["Nome", "Telefone", "Ações"],
                dados.clientes.map(c => [
                    seguro(c.nome),
                    seguro(c.telefone),
                    botaoExcluir("clientes", c.id)
                ])
            )}
        </div>

        <div class="panel">
            <h2>Histórico de atendimentos</h2>
            ${tabela(
                ["Cliente", "Serviço", "Data", "Valor"],
                dados.agenda
                    .filter(a => a.status === "Concluído")
                    .map(a => [
                        seguro(a.cliente),
                        seguro(a.servico),
                        dataBR(a.data),
                        moeda(a.valor)
                    ])
            )}
        </div>
    `;

    $("form-cliente").onsubmit = e => {
        e.preventDefault();

        const f = new FormData(e.target);
        const nome = f.get("nome").trim();
        const telefone = f.get("telefone").trim();

        if (!nome || telefone.replace(/\D/g, "").length < 10) {
            return alert("Informe nome e telefone válidos.");
        }

        dados.clientes.push({
            id: idNovo(),
            nome,
            telefone
        });

        salvar();
        mostrarClientes();
    };
}

// CADASTRO DE SERVICOS

function mostrarServicos() {
    $("servicos").innerHTML = `
        <div class="panel">
            <h2>Novo serviço</h2>

            <form id="form-servico">
                ${campo("Descrição", "nome")}
                <div class="form-grid">
                    ${campo("Valor em R$", "valor", "number",
                        'min="0.01" step="0.01"')}
                    ${campo("Duração em minutos", "duracao",
                        "number", 'min="5" max="480" step="1"')}
                </div>
                <button type="submit">Cadastrar serviço</button>
            </form>
        </div>

        <div class="panel">
            <h2>Serviços cadastrados</h2>
            ${tabela(
                ["Serviço", "Valor", "Duração", "Ações"],
                dados.servicos.map(s => [
                    seguro(s.nome),
                    moeda(s.valor),
                    s.duracao + " min",
                    botaoExcluir("servicos", s.id)
                ])
            )}
        </div>
    `;

    $("form-servico").onsubmit = e => {
        e.preventDefault();

        const f = new FormData(e.target);
        const nome = f.get("nome").trim();
        const valor = Number(f.get("valor"));
        const duracao = Number(f.get("duracao"));

        if (!nome || valor <= 0 || !Number.isFinite(valor) ||
            !Number.isInteger(duracao) || duracao < 5 ||
            duracao > 480) {
            return alert("Verifique os dados do serviço.");
        }

        dados.servicos.push({
            id: idNovo(),
            nome,
            valor,
            duracao
        });

        salvar();
        mostrarServicos();
    };
}

// AGENDAMENTOS

function minutos(hora) {
    const [h, m] = hora.split(":").map(Number);
    return h * 60 + m;
}

function mostrarAgenda() {
    $("agenda").innerHTML = `
        <div class="panel">
            <h2>Novo agendamento</h2>

            <form id="form-agenda">

                <label>Cliente
                    <select name="cliente" required>
                        <option value="">Selecione</option>
                        ${dados.clientes.map(c =>
                            `<option value="${seguro(c.id)}">
                                ${seguro(c.nome)}
                            </option>`
                        ).join("")}
                    </select>
                </label>

                <label>Serviço
                    <select name="servico" required>
                        <option value="">Selecione</option>
                        ${dados.servicos.map(s =>
                            `<option value="${seguro(s.id)}">
                                ${seguro(s.nome)} - ${moeda(s.valor)}
                            </option>`
                        ).join("")}
                    </select>
                </label>

                <div class="form-grid">
                    ${campo("Data", "data", "date",
                        `min="${hoje()}" value="${hoje()}"`)}
                    ${campo("Horário", "hora", "time")}
                </div>

                <button type="submit">Agendar</button>
            </form>

            <p class="muted">
                Cadastre um cliente e um serviço antes de agendar.
            </p>
        </div>

        <div class="panel">
            <h2>Agenda da barbearia</h2>

            ${tabela(
                ["Cliente", "Serviço", "Data", "Hora",
                    "Valor", "Status", "Ações"],

                [...dados.agenda].sort((a, b) =>
                    (a.data + a.hora)
                    .localeCompare(b.data + b.hora)
                ).map(a => [
                    seguro(a.cliente),
                    seguro(a.servico),
                    dataBR(a.data),
                    seguro(a.hora),
                    moeda(a.valor),
                    seguro(a.status),
                    a.status === "Agendado" ? `
                        <div class="actions">
                            <button class="btn-primary"
                                data-concluir="${seguro(a.id)}">
                                Concluir
                            </button>
                            <button class="btn-danger"
                                data-cancelar="${seguro(a.id)}">
                                Cancelar
                            </button>
                        </div>
                    ` : "-"
                ])
            )}
        </div>
    `;

    $("form-agenda").onsubmit = e => {
        e.preventDefault();

        const f = new FormData(e.target);

        const cliente = dados.clientes.find(c =>
            c.id === f.get("cliente"));

        const servico = dados.servicos.find(s =>
            s.id === f.get("servico"));

        if (!cliente || !servico) {
            return alert("Selecione cliente e serviço.");
        }

        const data = f.get("data");
        const hora = f.get("hora");

        const inicio = minutos(hora);
        const fim = inicio + servico.duracao;

        if (new Date(data + "T" + hora) < new Date()) {
            return alert("Escolha um horário futuro.");
        }

        if (fim > 1440) {
            return alert("O atendimento não pode ultrapassar o dia.");
        }

        const conflito = dados.agenda.some(a =>
            a.data === data &&
            a.status !== "Cancelado" &&
            inicio < minutos(a.hora) + a.duracao &&
            fim > minutos(a.hora)
        );

        if (conflito) {
            return alert("Este horário já está ocupado.");
        }

        dados.agenda.push({
            id: idNovo(),
            clienteId: cliente.id,
            servicoId: servico.id,
            cliente: cliente.nome,
            servico: servico.nome,
            valor: servico.valor,
            duracao: servico.duracao,
            data,
            hora,
            status: "Agendado"
        });

        salvar();
        mostrarAgenda();
    };
}

// CONTROLE FINANCEIRO

function mostrarFinanceiro() {
    const r = resumo(primeiroDia(), hoje());

    $("financeiro").innerHTML = `
        <div class="cards">
            <div class="card">
                <h3>Receitas do mês</h3>
                <strong>${moeda(r.receitas)}</strong>
            </div>
            <div class="card">
                <h3>Despesas do mês</h3>
                <strong>${moeda(r.despesas)}</strong>
            </div>
            <div class="card">
                <h3>Saldo do mês</h3>
                <strong>${moeda(r.saldo)}</strong>
            </div>
        </div>

        <div class="panel">
            <h2>Novo lançamento</h2>

            <form id="form-financeiro">
                ${campo("Descrição", "descricao")}

                <label>Tipo de movimentação
                    <select name="tipo">
                        <option>Receita</option>
                        <option>Despesa</option>
                    </select>
                </label>

                <div class="form-grid">
                    ${campo("Valor em R$", "valor", "number",
                        'min="0.01" step="0.01"')}
                    ${campo("Data", "data", "date",
                        `value="${hoje()}" max="${hoje()}"`)}
                </div>

                <label>Forma de pagamento
                    <select name="forma">
                        <option>Pix</option>
                        <option>Dinheiro</option>
                        <option>Débito</option>
                        <option>Crédito</option>
                        <option>Outro</option>
                    </select>
                </label>

                <button type="submit">Salvar lançamento</button>
            </form>

            <p class="muted">
                Atendimentos concluídos são registrados como
                receitas automaticamente. Não os lance novamente.
            </p>
        </div>

        <div class="panel">
            <h2>Histórico financeiro</h2>

            ${tabela(
                ["Data", "Descrição", "Tipo", "Valor", "Ações"],
                movimentacoes()
                    .sort((a, b) => b.data.localeCompare(a.data))
                    .map(m => [
                        dataBR(m.data),
                        seguro(m.descricao),
                        seguro(m.tipo),
                        moeda(m.valor),
                        m.id ? botaoExcluir("financeiro", m.id)
                             : "Automático"
                    ])
            )}
        </div>
    `;

    $("form-financeiro").onsubmit = e => {
        e.preventDefault();

        const f = new FormData(e.target);
        const descricao = f.get("descricao").trim();
        const valor = Number(f.get("valor"));

        if (!descricao || !Number.isFinite(valor) || valor <= 0) {
            return alert("Informe uma descrição e valor válidos.");
        }

        dados.financeiro.push({
            id: idNovo(),
            descricao,
            tipo: f.get("tipo"),
            valor,
            data: f.get("data"),
            forma: f.get("forma")
        });

        salvar();
        mostrarFinanceiro();
    };
}

// RELATORIOS

function mostrarRelatorios() {
    $("relatorios").innerHTML = `
        <div class="panel">
            <h2>Relatório por período</h2>

            <form id="form-relatorio">
                <div class="form-grid">
                    ${campo("Data inicial", "inicio", "date",
                        `value="${primeiroDia()}"`)}
                    ${campo("Data final", "fim", "date",
                        `value="${hoje()}"`)}
                </div>

                <button type="submit">Gerar relatório</button>
            </form>

            <button class="btn-secondary" id="exportar-csv">
                Exportar CSV
            </button>
        </div>

        <div id="resultado-relatorio"></div>
    `;

    let resultado = resumo(primeiroDia(), hoje());

    function exibirResultado(inicio, fim) {
        resultado = resumo(inicio, fim);

        const concluidos = dados.agenda.filter(a =>
            a.status === "Concluído" &&
            (a.dataPagamento || a.data) >= inicio &&
            (a.dataPagamento || a.data) <= fim
        );

        const ticket = concluidos.length
            ? calcularTotal(concluidos) / concluidos.length : 0;

        const ranking = {};

        concluidos.forEach(a => {
            const chave = a.servicoId;
            if (!ranking[chave]) {
                ranking[chave] = { nome: a.servico, total: 0 };
            }
            ranking[chave].total++;
        });

        const maisVendido = Object.values(ranking)
            .sort((a, b) => b.total - a.total)[0];

        $("resultado-relatorio").innerHTML = `
            <div class="cards">
                <div class="card">
                    <h3>Receitas</h3>
                    <strong>${moeda(resultado.receitas)}</strong>
                </div>
                <div class="card">
                    <h3>Despesas</h3>
                    <strong>${moeda(resultado.despesas)}</strong>
                </div>
                <div class="card">
                    <h3>Saldo</h3>
                    <strong>${moeda(resultado.saldo)}</strong>
                </div>
                <div class="card">
                    <h3>Ticket médio por atendimento</h3>
                    <strong>${moeda(ticket)}</strong>
                </div>
            </div>

            <div class="panel">
                <h2>Desempenho dos serviços</h2>
                <p>Atendimentos concluídos: ${concluidos.length}</p>
                <p>Serviço mais vendido:
                    ${maisVendido ? seguro(maisVendido.nome) : "-"}
                </p>
            </div>

            <div class="panel">
                <h2>Movimentações do período</h2>
                ${tabela(
                    ["Data", "Descrição", "Tipo", "Valor"],
                    resultado.lista.map(m => [
                        dataBR(m.data),
                        seguro(m.descricao),
                        seguro(m.tipo),
                        moeda(m.valor)
                    ])
                )}
            </div>
        `;
    }

    $("form-relatorio").onsubmit = e => {
        e.preventDefault();

        const f = new FormData(e.target);
        const inicio = f.get("inicio");
        const fim = f.get("fim");

        if (inicio > fim) {
            return alert("A data inicial deve ser anterior à final.");
        }

        exibirResultado(inicio, fim);
    };

    $("exportar-csv").onclick = () => {
        const csvSeguro = valor => {
            let texto = String(valor);
            if (/^[\s]*[=+\-@\t\r]/.test(texto)) {
                texto = "'" + texto;
            }
            return '"' + texto.replace(/"/g, '""') + '"';
        };

        const linhas = [
            ["Data", "Descrição", "Tipo", "Valor", "Pagamento"],
            ...resultado.lista.map(m => [
                dataBR(m.data),
                m.descricao,
                m.tipo,
                Number(m.valor).toFixed(2).replace(".", ","),
                m.forma || ""
            ])
        ];

        const csv = "\uFEFF" + linhas.map(l =>
            l.map(csvSeguro).join(";")
        ).join("\r\n");

        const arquivo = new Blob([csv], {
            type: "text/csv;charset=utf-8;"
        });

        const link = document.createElement("a");
        const url = URL.createObjectURL(arquivo);

        link.href = url;
        link.download = "relatorio-barbearia.csv";
        link.click();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    exibirResultado(primeiroDia(), hoje());
}

// CONFIGURACOES

function mostrarConfiguracoes() {
    $("configuracoes").innerHTML = `
        <div class="panel">

            <h2>Sobre o sistema</h2>

            <p><strong>Barbearia do Le</strong></p>
            <p>Versão: 1.0 - Protótipo acadêmico</p>
            <p>Desenvolvedora: Natalia Fumero da Silva</p>
            <p>Curso: Análise e Desenvolvimento de Sistemas</p>
            <p>Tecnologias: HTML, CSS e JavaScript</p>
            <p>Armazenamento: LocalStorage</p>

            <br>

            <p>
                Os dados são armazenados neste navegador.
                Utilize somente informações fictícias nesta
                versão de demonstração.
            </p>

        </div>

        <div class="panel">
            <h2>Backup e armazenamento</h2>

            <div class="actions">
                <button class="btn-primary" id="backup">
                    Baixar backup
                </button>

                <button class="btn-danger" id="limpar-dados">
                    Limpar todos os dados
                </button>
            </div>
        </div>
    `;

    $("backup").onclick = () => {
        const arquivo = new Blob(
            [JSON.stringify(dados, null, 2)],
            { type: "application/json" }
        );

        const link = document.createElement("a");
        const url = URL.createObjectURL(arquivo);

        link.href = url;
        link.download = "backup-barbearia.json";
        link.click();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    $("limpar-dados").onclick = () => {
        if (!confirm("Deseja apagar todos os registros?")) return;

        dados = {
            clientes: [],
            servicos: [],
            agenda: [],
            financeiro: []
        };

        salvar();
        alert("Registros removidos.");
    };
}

// NAVEGACAO

const paginas = {
    dashboard: atualizarDashboard,
    clientes: mostrarClientes,
    servicos: mostrarServicos,
    agenda: mostrarAgenda,
    financeiro: mostrarFinanceiro,
    relatorios: mostrarRelatorios,
    configuracoes: mostrarConfiguracoes
};

function abrirPagina(pagina) {
    document.querySelectorAll(".page").forEach(secao => {
        secao.hidden = secao.id !== pagina;
        secao.classList.toggle("active", secao.id === pagina);
    });

    document.querySelectorAll(".nav-item").forEach(botao => {
        const ativo = botao.dataset.page === pagina;
        botao.classList.toggle("active", ativo);

        if (ativo) {
            botao.setAttribute("aria-current", "page");
            $("page-title").textContent = botao.textContent;
        } else {
            botao.removeAttribute("aria-current");
        }
    });

    paginas[pagina]();
}

document.querySelectorAll(".nav-item").forEach(botao => {
    botao.onclick = () => abrirPagina(botao.dataset.page);
});

// ACOES DE EXCLUSAO E ATENDIMENTO

document.addEventListener("click", e => {
    const botao = e.target.closest("button");
    if (!botao) return;

    const { excluir, id, concluir, cancelar } = botao.dataset;

    if (excluir && ["clientes", "servicos", "financeiro"]
        .includes(excluir)) {

        const vinculado = dados.agenda.some(a =>
            excluir === "clientes" ? a.clienteId === id :
            excluir === "servicos" ? a.servicoId === id : false
        );

        if (vinculado) {
            return alert("Este cadastro possui agendamentos vinculados.");
        }

        if (confirm("Deseja excluir este registro?")) {
            dados[excluir] = dados[excluir].filter(item => item.id !== id);
            salvar();
            abrirPagina(excluir);
        }
    }

    if (concluir) {
        const a = dados.agenda.find(item => item.id === concluir);

        if (!a || a.status !== "Agendado") return;

        if (new Date(a.data + "T" + a.hora) > new Date()) {
            return alert("O horário do atendimento ainda não chegou.");
        }

        const pagamento = prompt(
            "Forma de pagamento: Pix, Dinheiro, Débito ou Crédito",
            "Pix"
        );

        if (pagamento === null) return;

        const formas = ["Pix", "Dinheiro", "Débito", "Crédito"];

        const forma = formas.find(f =>
            f.toLowerCase() === pagamento.trim().toLowerCase()
        );

        if (!forma) return alert("Forma de pagamento inválida.");

        a.status = "Concluído";
        a.dataPagamento = hoje();
        a.forma = forma;

        salvar();
        mostrarAgenda();
    }

    if (cancelar && confirm("Deseja cancelar este atendimento?")) {
        const a = dados.agenda.find(item => item.id === cancelar);

        if (a && a.status === "Agendado") {
            a.status = "Cancelado";
            salvar();
            mostrarAgenda();
        }
    }
});

// INICIALIZACAO

$("current-date").textContent =
    new Date().toLocaleDateString("pt-BR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });

abrirPagina("dashboard");
// BASE DE DADOS FICTICIOS PARA DEMONSTRACAO

function carregarDemonstracao() {

    const possuiDados = Object.values(dados)
        .some(lista => lista.length > 0);

    if (possuiDados) {
        alert("Já existem registros. Os dados atuais serão preservados.");
        return;
    }

    function dataPassada(dias) {
        const data = new Date();
        data.setDate(Math.max(1, data.getDate() - dias));
        return hoje(data);
    }

    function dataFutura(dias) {
        const data = new Date();
        data.setDate(data.getDate() + dias);
        return hoje(data);
    }

    // CLIENTES FICTICIOS

    dados.clientes = [
        { id: "c1", nome: "Lucas Almeida",
          telefone: "(11) 00000-0001" },

        { id: "c2", nome: "Matheus Oliveira",
          telefone: "(11) 00000-0002" },

        { id: "c3", nome: "Rafael Santos",
          telefone: "(11) 00000-0003" },

        { id: "c4", nome: "Gabriel Souza",
          telefone: "(11) 00000-0004" },

        { id: "c5", nome: "Pedro Costa",
          telefone: "(11) 00000-0005" },

        { id: "c6", nome: "Bruno Martins",
          telefone: "(11) 00000-0006" }
    ];

    // SERVICOS FICTICIOS

    dados.servicos = [
        { id: "s1", nome: "Corte masculino",
          valor: 40, duracao: 30 },

        { id: "s2", nome: "Barba",
          valor: 30, duracao: 20 },

        { id: "s3", nome: "Corte + barba",
          valor: 65, duracao: 50 },

        { id: "s4", nome: "Sobrancelha",
          valor: 15, duracao: 10 }
    ];

    // CRIACAO DOS ATENDIMENTOS

    function atendimento(id, clienteId, servicoId,
        data, hora, status, forma = "") {

        const cliente = dados.clientes.find(
            c => c.id === clienteId
        );

        const servico = dados.servicos.find(
            s => s.id === servicoId
        );

        return {
            id,
            clienteId,
            servicoId,
            cliente: cliente.nome,
            servico: servico.nome,
            valor: servico.valor,
            duracao: servico.duracao,
            data,
            hora,
            status,
            forma,
            ...(status === "Concluído"
                ? { dataPagamento: data } : {})
        };
    }

    dados.agenda = [

        atendimento("a1", "c1", "s1",
            dataPassada(6), "09:00", "Concluído", "Pix"),

        atendimento("a2", "c2", "s3",
            dataPassada(5), "10:00", "Concluído", "Crédito"),

        atendimento("a3", "c3", "s2",
            dataPassada(4), "11:00", "Concluído", "Pix"),

        atendimento("a4", "c4", "s1",
            dataPassada(3), "12:00", "Concluído", "Dinheiro"),

        atendimento("a5", "c5", "s3",
            dataPassada(2), "13:00", "Concluído", "Débito"),

        atendimento("a6", "c6", "s4",
            dataPassada(2), "14:00", "Concluído", "Pix"),

        atendimento("a7", "c2", "s1",
            dataPassada(1), "15:00", "Concluído", "Dinheiro"),

        atendimento("a8", "c3", "s3",
            dataPassada(1), "16:00", "Concluído", "Pix"),

        atendimento("a9", "c4", "s1",
            dataFutura(1), "10:00", "Agendado"),

        atendimento("a10", "c5", "s3",
            dataFutura(1), "11:00", "Agendado"),

        atendimento("a11", "c6", "s2",
            dataFutura(2), "14:00", "Agendado")
    ];

    // MOVIMENTACOES FINANCEIRAS FICTICIAS

    dados.financeiro = [

        {
            id: "f1",
            descricao: "Compra de produtos",
            tipo: "Despesa",
            valor: 80,
            data: dataPassada(5),
            forma: "Pix"
        },

        {
            id: "f2",
            descricao: "Materiais descartáveis",
            tipo: "Despesa",
            valor: 45,
            data: dataPassada(3),
            forma: "Débito"
        },

        {
            id: "f3",
            descricao: "Produtos de limpeza",
            tipo: "Despesa",
            valor: 35,
            data: dataPassada(1),
            forma: "Dinheiro"
        },

        {
            id: "f4",
            descricao: "Venda de pomada modeladora",
            tipo: "Receita",
            valor: 25,
            data: dataPassada(1),
            forma: "Pix"
        }
    ];

    salvar();
}

// CARREGAMENTO AUTOMATICO NO PRIMEIRO ACESSO

try {
    if (!localStorage.getItem(CHAVE)) {
        carregarDemonstracao();
    }
} catch (erro) {
    console.warn("Armazenamento indisponível.", erro);
}

// BOTAO PARA CARREGAR DADOS DE DEMONSTRACAO

const configuracoesOriginais = paginas.configuracoes;

paginas.configuracoes = function () {

    configuracoesOriginais();

    $("configuracoes").insertAdjacentHTML("beforeend", `
        <div class="panel">
            <h2>Dados de demonstração</h2>
            <p>Carregue registros fictícios para testar o sistema.</p>
            <br>
            <button class="btn-primary" id="carregar-demo">
                Carregar dados fictícios
            </button>
        </div>
    `);

    $("carregar-demo").onclick = carregarDemonstracao;
};

// IDENTIFICACAO DO AMBIENTE ACADEMICO

document.querySelector(".welcome").insertAdjacentHTML(
    "beforeend",
    '<p style="color:#f87171; margin-top:10px;">' +
    'Ambiente de demonstração - utilize dados fictícios.' +
    '</p>'
);
