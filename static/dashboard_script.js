document.addEventListener('DOMContentLoaded', function() {
    console.log("dashboard_script.js: DOMContentLoaded disparado.");

    // --- Seletores de Elementos do DOM ---
    const gestorSelect = document.getElementById('dashboard-gestor-select');
    const filialSelect = document.getElementById('dashboard-filial-select');
    const departamentoSelect = document.getElementById('dashboard-departamento-select');
    const cargoSelect = document.getElementById('dashboard-cargo-select');
    const tipoCompetenciaSelect = document.getElementById('dashboard-tipo-competencia-select');
    const visualizarSelect = document.getElementById('dashboard-visualizar-select');

    const dashboardDataDeInput = document.getElementById('dashboard-data-de');
    const dashboardDataAteInput = document.getElementById('dashboard-data-ate');

    const btnAplicarFiltrosDashboard = document.getElementById('btn-aplicar-filtros-dashboard');
    const btnLimparFiltrosDashboard = document.getElementById('btn-limpar-filtros-dashboard');
    const btnExportarDashboardPDF = document.getElementById('btn-export-dashboard-pdf');

    const chartMediaNiveisCanvas = document.getElementById('chartMediaNiveis');
    const mensagemGraficoVazio = document.getElementById('mensagem-grafico-vazio');
    const mensagemGraficoInfo = document.getElementById('mensagem-grafico-info');
    const legendCustomContainer = document.getElementById('chart-legend-custom');

    const kpiMediaAtualEl = document.getElementById('kpi-media-atual');
    const kpiMediaRequeridoEl = document.getElementById('kpi-media-requerido');
    const kpiGapsEl = document.getElementById('kpi-gaps');

    // ANTIGO KPI "A Desenvolver" - Será substituído/removido
    // const kpiPercentualADesenvolverEl = document.getElementById('kpi-percentual-a-desenvolver'); // ID antigo, não existe mais

    // NOVOS SELETORES para os KPIs de Desenvolvimento
    const kpiPercentualDesenvolvidoEl = document.getElementById('kpi-percentual-desenvolvido');
    const kpiPercentualADesenvolverAtualizadoEl = document.getElementById('kpi-percentual-a-desenvolver-atualizado');

    const kpiMediaTempoEmpresaEl = document.getElementById('kpi-media-tempo-empresa');

    const modalAlertaEl = document.getElementById('modalAlerta');
    const modalAlertaTitulo = document.getElementById('modal-alerta-titulo');
    const modalAlertaMensagem = document.getElementById('modal-alerta-mensagem');
    const modalAlertaBtnOk = modalAlertaEl ? modalAlertaEl.querySelector('#modal-alerta-btn-ok') : null;
    const modalAlertaBtnConfirmar = modalAlertaEl ? modalAlertaEl.querySelector('#modal-alerta-btn-confirmar') : null;
    const modalAlertaBtnCancelar = modalAlertaEl ? modalAlertaEl.querySelector('#modal-alerta-btn-cancelar') : null;

    let chartMediaNiveisInstance = null;
    let callbackConfirmacaoAtual = null;

    let bsModalAlerta = null;
    if (modalAlertaEl) {
        bsModalAlerta = new bootstrap.Modal(modalAlertaEl);
    } else {
        console.error("Elemento do modal de alerta #modalAlerta não encontrado.");
    }

    if (typeof ChartDataLabels !== 'undefined') {
        Chart.register(ChartDataLabels);
    } else {
        console.warn('ChartDataLabels plugin não encontrado. Rótulos de dados não funcionarão.');
    }

    function mostrarModalAlerta(titulo, mensagem, tipo = 'alerta', callbackConfirm = null) {
        if (!bsModalAlerta || !modalAlertaTitulo || !modalAlertaMensagem || !modalAlertaBtnOk || !modalAlertaBtnConfirmar || !modalAlertaBtnCancelar) {
            console.error("Elementos internos do modal de alerta não foram encontrados. Usando alert/confirm nativo.");
            alert(mensagem);
            if (tipo === 'confirmacao' && typeof callbackConfirm === 'function') {
                if (confirm(mensagem)) callbackConfirm();
            }
            return;
        }
        modalAlertaTitulo.textContent = titulo;
        modalAlertaMensagem.textContent = mensagem;
        callbackConfirmacaoAtual = callbackConfirm;

        modalAlertaBtnOk.style.display = (tipo !== 'confirmacao') ? 'inline-block' : 'none';
        modalAlertaBtnConfirmar.style.display = (tipo === 'confirmacao') ? 'inline-block' : 'none';
        modalAlertaBtnCancelar.style.display = (tipo === 'confirmacao') ? 'inline-block' : 'none';

        bsModalAlerta.show();
    }

    if (modalAlertaEl) {
        modalAlertaEl.addEventListener('hidden.bs.modal', function () {
            callbackConfirmacaoAtual = null;
        });
    }

    function gerarLegendaCustomizada(chart) {
        if (!legendCustomContainer) return;
        legendCustomContainer.innerHTML = '';
        chart.data.datasets.forEach((dataset, i) => {
            const legendItem = document.createElement('span');
            legendItem.classList.add('legend-item');
            if (chart.isDatasetVisible(i) === false) {
                legendItem.classList.add('hidden');
            }
            const colorBox = document.createElement('span');
            colorBox.classList.add('legend-color-box');
            colorBox.style.backgroundColor = dataset.backgroundColor;
            const text = document.createTextNode(dataset.label);
            legendItem.appendChild(colorBox);
            legendItem.appendChild(text);
            legendItem.onclick = () => {
                chart.toggleDataVisibility(i);
                chart.update();
                gerarLegendaCustomizada(chart);
            };
            legendCustomContainer.appendChild(legendItem);
        });
    }

    function popularDropdown(selectElement, opcoes, placeholderTexto) {
        if (!selectElement) {
            console.error("popularDropdown: selectElement não fornecido ou não encontrado.");
            return;
        }
        const valorAtual = selectElement.value;
        selectElement.innerHTML = `<option value="">${placeholderTexto}</option>`;
        if (opcoes && Array.isArray(opcoes)) {
            opcoes.forEach(opcao => {
                if (opcao !== null && opcao !== undefined) {
                    const optionEl = document.createElement('option');
                    optionEl.value = opcao;
                    optionEl.textContent = opcao;
                    selectElement.appendChild(optionEl);
                }
            });
            if (opcoes.includes(valorAtual)) {
                selectElement.value = valorAtual;
            }
        } else {
             console.warn("popularDropdown: 'opcoes' não é um array ou está vazio.", opcoes);
        }
    }

    async function carregarGestoresDashboard() {
        if (!gestorSelect) return;
        try {
            const response = await fetch('/api/gestores');
            if (!response.ok) throw new Error(`Erro HTTP ao buscar gestores: ${response.status}`);
            const gestores = await response.json();
            popularDropdown(gestorSelect, gestores, "Todos os Gestores");
        } catch (error) {
            console.error('dashboard_script.js: Falha ao carregar gestores:', error);
            popularDropdown(gestorSelect, [], "Erro ao carregar Gestores");
        }
    }

    async function carregarFiliaisDashboard() {
        if (!filialSelect) return;
        try {
            const response = await fetch('/api/filiais');
            if (!response.ok) throw new Error(`Erro HTTP ao buscar filiais: ${response.status}`);
            const filiais = await response.json();
            popularDropdown(filialSelect, filiais, "Todas as Filiais");
        } catch (error) {
            console.error('dashboard_script.js: Falha ao carregar filiais:', error);
            popularDropdown(filialSelect, [], "Erro ao carregar Filiais");
        }
    }

    async function carregarDepartamentos() {
        if (!departamentoSelect) return;
        try {
            const response = await fetch('/api/departamentos');
            if (!response.ok) throw new Error(`Erro HTTP: ${response.status}`);
            const departamentos = await response.json();
            popularDropdown(departamentoSelect, departamentos, "Todos os Departamentos");
        } catch (error)
{
            console.error('dashboard_script.js: Falha ao carregar departamentos:', error);
            popularDropdown(departamentoSelect, [], "Erro ao carregar Deptos");
        }
    }

    async function carregarCargosDashboard() {
        if (!cargoSelect) return;
        try {
            const response = await fetch('/api/cargos');
            if (!response.ok) throw new Error(`Erro HTTP: ${response.status}`);
            const cargos = await response.json();
            popularDropdown(cargoSelect, cargos, "Todos os Cargos");
        } catch (error) {
            console.error('dashboard_script.js: Falha ao carregar cargos:', error);
            popularDropdown(cargoSelect, [], "Erro ao carregar Cargos");
        }
    }

    async function carregarTiposCompetenciaDashboard() {
        if (!tipoCompetenciaSelect) return;
        try {
            const response = await fetch('/api/tipos_competencia');
            if (!response.ok) throw new Error(`Erro HTTP ao buscar tipos de competência: ${response.status}`);
            const tiposCompetencia = await response.json();
            popularDropdown(tipoCompetenciaSelect, tiposCompetencia, "Todos os Tipos");
        } catch (error) {
            console.error('dashboard_script.js: Falha ao carregar tipos de competência:', error);
            popularDropdown(tipoCompetenciaSelect, [], "Erro ao carregar Tipos");
        }
    }

    function calcularTempoEmMeses(dataAdmissaoStr) {
        if (!dataAdmissaoStr) return null;
        const dataAdmissao = new Date(dataAdmissaoStr.includes('T') ? dataAdmissaoStr : dataAdmissaoStr + 'T00:00:00');
        const dataAtual = new Date();

        if (isNaN(dataAdmissao.getTime()) || dataAdmissao > dataAtual) {
            return null;
        }

        const anosDiff = dataAtual.getFullYear() - dataAdmissao.getFullYear();
        const mesesDiff = dataAtual.getMonth() - dataAdmissao.getMonth();
        let totalMeses = anosDiff * 12 + mesesDiff;

        if (dataAtual.getDate() < dataAdmissao.getDate()) {
            totalMeses--;
        }
        return Math.max(0, totalMeses);
    }

    async function atualizarDashboardComFiltros() {
        const gestorSelecionado = gestorSelect ? gestorSelect.value : "";
        const filialSelecionada = filialSelect ? filialSelect.value : "";
        const deptoSelecionado = departamentoSelect ? departamentoSelect.value : "";
        const cargoSelecionado = cargoSelect ? cargoSelect.value : "";
        const tipoCompetenciaSelecionado = tipoCompetenciaSelect ? tipoCompetenciaSelect.value : "";
        const visualizacaoSelecionada = visualizarSelect ? visualizarSelect.value : "gap_critico";
        const dataDe = dashboardDataDeInput ? dashboardDataDeInput.value : "";
        const dataAte = dashboardDataAteInput ? dashboardDataAteInput.value : "";

        let apiUrl = '/api/dashboard/media_niveis';
        const params = new URLSearchParams();
        if (gestorSelecionado) params.append('gestor', gestorSelecionado);
        if (filialSelecionada) params.append('filial', filialSelecionada);
        if (deptoSelecionado) params.append('departamento', deptoSelecionado);
        if (cargoSelecionado) params.append('cargo', cargoSelecionado);
        if (tipoCompetenciaSelecionado) params.append('tipo_competencia', tipoCompetenciaSelecionado);
        if (dataDe) params.append('data_de', dataDe);
        if (dataAte) params.append('data_ate', dataAte);

        if (params.toString()) {
            apiUrl += `?${params.toString()}`;
        }
        console.log("DASHBOARD: Chamando API Média Níveis:", apiUrl);

        // Reset inicial dos KPIs antes do fetch
        if (kpiMediaAtualEl) kpiMediaAtualEl.textContent = "0.0";
        if (kpiMediaRequeridoEl) kpiMediaRequeridoEl.textContent = "0.0";
        if (kpiGapsEl) kpiGapsEl.textContent = "0";
        // Reset dos NOVOS KPIs de Desenvolvimento
        if (kpiPercentualDesenvolvidoEl) kpiPercentualDesenvolvidoEl.innerHTML = `0<small class="small align-baseline">%</small>`;
        if (kpiPercentualADesenvolverAtualizadoEl) kpiPercentualADesenvolverAtualizadoEl.innerHTML = `0<small class="small align-baseline">%</small>`;
        if (kpiMediaTempoEmpresaEl) kpiMediaTempoEmpresaEl.innerHTML = `0 <small class="fs-5 align-baseline">anos</small>`;

        try {
            const response = await fetch(apiUrl);
            if (!response.ok) {
                let erroMsg = `Erro HTTP: ${response.status}`;
                try { const erroData = await response.json(); erroMsg = erroData.erro || erroMsg;} catch(e) {erroMsg = `${erroMsg} - ${response.statusText}`}
                throw new Error(erroMsg);
            }
            const dadosRespostaAPI = await response.json();

            const dadosMedias = dadosRespostaAPI.medias_competencias || [];
            const listaDatasAdmissao = dadosRespostaAPI.datas_de_admissao_filtradas || [];

            // Cálculo do KPI Média Tempo de Empresa
            if (kpiMediaTempoEmpresaEl) {
                let totalMesesTempoEmpresa = 0;
                let colaboradoresComDataAdmissaoValida = 0;

                if (listaDatasAdmissao.length > 0) {
                    listaDatasAdmissao.forEach(dataStr => {
                        const meses = calcularTempoEmMeses(dataStr);
                        if (meses !== null) {
                            totalMesesTempoEmpresa += meses;
                            colaboradoresComDataAdmissaoValida++;
                        }
                    });

                    if (colaboradoresComDataAdmissaoValida > 0) {
                        const mediaMeses = totalMesesTempoEmpresa / colaboradoresComDataAdmissaoValida;
                        const mediaAnos = mediaMeses / 12;
                        kpiMediaTempoEmpresaEl.innerHTML = `${mediaAnos.toFixed(1)} <small class="fs-5 align-baseline">anos</small>`;
                    } else {
                        kpiMediaTempoEmpresaEl.innerHTML = `N/A`;
                    }
                } else {
                    kpiMediaTempoEmpresaEl.innerHTML = `0 <small class="fs-5 align-baseline">anos</small>`;
                }
            }

            // Atualiza KPIs existentes e NOVOS KPIs de Desenvolvimento usando dadosMedias
            if (dadosMedias.length > 0) {
                let somaNivelAtual = 0, countNivelAtual = 0, somaNivelRequerido = 0, countNivelRequerido = 0;
                let competenciasEmGapCount = 0;
                let totalCompetenciasConsideradasParaPercentual = 0;

                dadosMedias.forEach(item => {
                    if (item.media_atual !== null && item.media_atual !== undefined) {
                        somaNivelAtual += Number(item.media_atual);
                        countNivelAtual++;
                    }
                    if (item.media_requerido !== null && item.media_requerido !== undefined) {
                        somaNivelRequerido += Number(item.media_requerido);
                        countNivelRequerido++;
                    }
                    if (item.media_atual !== null && item.media_requerido !== null &&
                        item.media_atual !== undefined && item.media_requerido !== undefined) {

                        totalCompetenciasConsideradasParaPercentual++;
                        if (item.media_atual < item.media_requerido) {
                            competenciasEmGapCount++;
                        }
                    }
                });

                if (kpiMediaAtualEl) kpiMediaAtualEl.textContent = countNivelAtual > 0 ? (somaNivelAtual / countNivelAtual).toFixed(1) : "0.0";
                if (kpiMediaRequeridoEl) kpiMediaRequeridoEl.textContent = countNivelRequerido > 0 ? (somaNivelRequerido / countNivelRequerido).toFixed(1) : "0.0";
                if (kpiGapsEl) kpiGapsEl.textContent = competenciasEmGapCount.toString();

                // Cálculo e atualização dos NOVOS KPIs de Desenvolvimento
                let percentualADesenvolver = 0;
                let percentualDesenvolvido = 0;

                if (totalCompetenciasConsideradasParaPercentual > 0) {
                    percentualADesenvolver = Math.round((competenciasEmGapCount / totalCompetenciasConsideradasParaPercentual) * 100);
                    percentualDesenvolvido = 100 - percentualADesenvolver; // Ou (totalCompetenciasConsideradasParaPercentual - competenciasEmGapCount) / totalCompetenciasConsideradasParaPercentual * 100
                }

                if (kpiPercentualDesenvolvidoEl) {
                    kpiPercentualDesenvolvidoEl.innerHTML = `${percentualDesenvolvido}<small class="small align-baseline">%</small>`;
                }
                if (kpiPercentualADesenvolverAtualizadoEl) {
                    kpiPercentualADesenvolverAtualizadoEl.innerHTML = `${percentualADesenvolver}<small class="small align-baseline">%</small>`;
                }

            }


            // Gráfico
            if (chartMediaNiveisInstance) chartMediaNiveisInstance.destroy();
            if (mensagemGraficoInfo) mensagemGraficoInfo.style.display = 'none';
            if (mensagemGraficoVazio) mensagemGraficoVazio.style.display = 'none';

            if (dadosMedias.length > 0) {
                dadosMedias.forEach(item => {
                    item.gap = (item.media_atual !== null && item.media_requerido !== null && item.media_atual !== undefined && item.media_requerido !== undefined)
                                ? item.media_atual - item.media_requerido
                                : null;
                });
                let dadosParaGrafico = [...dadosMedias];

                if (visualizacaoSelecionada === 'superavit_apenas') { dadosParaGrafico = dadosMedias.filter(item => item.gap !== null && item.gap > 0); }
                else if (visualizacaoSelecionada === 'deficit_apenas') { dadosParaGrafico = dadosMedias.filter(item => item.gap !== null && item.gap < 0); }

                const sortValue = (item) => item.gap === null ? (visualizacaoSelecionada === 'gap_positivo_primeiro' ? -Infinity : Infinity) : item.gap;
                if (visualizacaoSelecionada === 'gap_critico' || visualizacaoSelecionada === 'deficit_apenas') {
                    dadosParaGrafico.sort((a, b) => { const gapA = sortValue(a); const gapB = sortValue(b); if (gapA === gapB) return (a.competência || "").localeCompare(b.competência || ""); return gapA - gapB; });
                } else if (visualizacaoSelecionada === 'gap_positivo_primeiro' || visualizacaoSelecionada === 'superavit_apenas') {
                    dadosParaGrafico.sort((a, b) => { const gapA = sortValue(a); const gapB = sortValue(b); if (gapA === gapB) return (a.competência || "").localeCompare(b.competência || ""); return gapB - gapA; });
                } else if (visualizacaoSelecionada === 'alfabetica_competencia') {
                    dadosParaGrafico.sort((a, b) => (a.competência || "").localeCompare(b.competência || ""));
                }

                if (dadosParaGrafico.length === 0) {
                    if (mensagemGraficoVazio) { mensagemGraficoVazio.textContent = "Nenhuma competência encontrada para a visualização e filtros selecionados."; mensagemGraficoVazio.style.display = 'block';}
                    if (chartMediaNiveisCanvas) chartMediaNiveisCanvas.style.display = 'none';
                    if (legendCustomContainer) legendCustomContainer.innerHTML = '';
                    if (chartMediaNiveisCanvas && chartMediaNiveisCanvas.parentElement) { chartMediaNiveisCanvas.parentElement.style.height = `auto`;}
                    return;
                }

                if (chartMediaNiveisCanvas) chartMediaNiveisCanvas.style.display = 'block';
                const labels = dadosParaGrafico.map(item => item.competência || "Competência não informada");
                const dataMediaRequerido = dadosParaGrafico.map(item => item.media_requerido);
                const dataMediaAtual = dadosParaGrafico.map(item => item.media_atual);
                const alturaMinimaCanvas = 300; const alturaPorBarra = 35;
                const alturaCalculada = Math.max(alturaMinimaCanvas, dadosParaGrafico.length * alturaPorBarra);
                if (chartMediaNiveisCanvas && chartMediaNiveisCanvas.parentElement) { chartMediaNiveisCanvas.parentElement.style.height = `${alturaCalculada}px`; }

                const ctx = chartMediaNiveisCanvas.getContext('2d');
                chartMediaNiveisInstance = new Chart(ctx, {
                    type: 'bar',
                    data: {
                        labels: labels,
                        datasets: [
                            {
                                label: 'Média Nível Requerido', data: dataMediaRequerido,
                                backgroundColor: 'rgba(210, 174, 52, 0.7)',
                                borderColor: 'rgba(210, 174, 52, 1)',
                                borderWidth: 1
                            },
                            {
                                label: 'Média Nível Atual', data: dataMediaAtual,
                                backgroundColor: 'rgba(75, 192, 192, 0.7)',
                                borderColor: 'rgba(75, 192, 192, 1)',
                                borderWidth: 1
                            }
                        ]
                    },
                    options: {
                        indexAxis: 'y',
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: {
                            x: {
                                beginAtZero: true,
                                suggestedMax: Math.max(...dataMediaRequerido.filter(v=>v!==null && v!==undefined).map(v => Number(v)), ...dataMediaAtual.filter(v=>v!==null && v!==undefined).map(v => Number(v)), 0, 5) + 0.5,
                                ticks: { stepSize: 1 },
                                title: { display: true, text: 'Nível Médio' }
                            },
                            y: { ticks: { autoSkip: false } }
                        },
                        plugins: {
                            legend: { display: false },
                            title: { display: false },
                            tooltip: {
                                mode: 'y',
                                intersect: false,
                                callbacks: {
                                    label: function(context) {
                                        let label = context.dataset.label || '';
                                        if (label) { label += ': '; }
                                        if (context.parsed.x !== null && context.parsed.x !== undefined) {
                                            label += context.parsed.x.toFixed(1);
                                        }
                                        return label;
                                    }
                                }
                            },
                            datalabels: {
                                display: true,
                                anchor: 'end',
                                align: 'right',
                                offset: 4,
                                color: '#333',
                                font: { weight: 'normal', size: 9 },
                                formatter: function(value, context) {
                                    return value !== null && value !== undefined ? Number(value).toFixed(1) : '';
                                }
                            }
                        }
                    }
                });
                gerarLegendaCustomizada(chartMediaNiveisInstance);
            } else {
                if (mensagemGraficoVazio) { mensagemGraficoVazio.textContent = "Nenhum dado disponível para os filtros aplicados."; mensagemGraficoVazio.style.display = 'block';}
                if (chartMediaNiveisCanvas) chartMediaNiveisCanvas.style.display = 'none';
                if (legendCustomContainer) legendCustomContainer.innerHTML = '';
                if (chartMediaNiveisCanvas && chartMediaNiveisCanvas.parentElement) {
                     chartMediaNiveisCanvas.parentElement.style.height = `auto`;
                }
            }
        } catch (error) {
            console.error('dashboard_script.js: Falha ao renderizar gráfico ou KPIs:', error);
            if (mensagemGraficoVazio) { mensagemGraficoVazio.textContent = `Erro ao carregar dados: ${error.message}`; mensagemGraficoVazio.style.display = 'block';}
            if (chartMediaNiveisCanvas) chartMediaNiveisCanvas.style.display = 'none';
            if (legendCustomContainer) legendCustomContainer.innerHTML = '';
            if (chartMediaNiveisCanvas && chartMediaNiveisCanvas.parentElement) { chartMediaNiveisCanvas.parentElement.style.height = `auto`;}

            if (kpiMediaAtualEl) kpiMediaAtualEl.textContent = "N/A";
            if (kpiMediaRequeridoEl) kpiMediaRequeridoEl.textContent = "N/A";
            if (kpiGapsEl) kpiGapsEl.textContent = "N/A";
            // Reset dos NOVOS KPIs de Desenvolvimento em caso de erro
            if (kpiPercentualDesenvolvidoEl) kpiPercentualDesenvolvidoEl.innerHTML = `N/A<small class="small align-baseline">%</small>`;
            if (kpiPercentualADesenvolverAtualizadoEl) kpiPercentualADesenvolverAtualizadoEl.innerHTML = `N/A<small class="small align-baseline">%</small>`;
            if (kpiMediaTempoEmpresaEl) kpiMediaTempoEmpresaEl.innerHTML = `N/A`;
        }
    }

function exportarGraficoParaPDF() {
        if (typeof jspdf === 'undefined' || typeof jspdf.jsPDF === 'undefined') {
            console.error("jsPDF não está carregado. A exportação para PDF não funcionará.");
            mostrarModalAlerta("Erro na Exportação", "A biblioteca jsPDF não pôde ser carregada. Tente recarregar a página.");
            return;
        }
        if (!chartMediaNiveisInstance || !chartMediaNiveisCanvas) { // Adicionada verificação do canvas
            mostrarModalAlerta("Exportar PDF", "Não há gráfico para exportar. Aplique filtros e gere um gráfico primeiro.");
            return;
        }

        const { jsPDF } = jspdf;
        const doc = new jsPDF({
            // A orientação já considera o número de labels, o que é bom.
            orientation: chartMediaNiveisInstance.data.labels.length > 10 ? 'landscape' : 'portrait',
            unit: 'pt',
            format: 'a4'
        });

        const dataFormatada = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
        const horaFormatada = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

        doc.setFontSize(18);
        doc.text('Dashboard - Média de Níveis por Competência', doc.internal.pageSize.getWidth() / 2, 40, { align: 'center' });
        doc.setFontSize(8);
        doc.text(`Exportado em: ${dataFormatada} às ${horaFormatada}`, doc.internal.pageSize.getWidth() / 2, 55, { align: 'center' });

        let yPos = 75;
        const filtroInfo = [];
        if (gestorSelect && gestorSelect.value) filtroInfo.push(`Gestor: ${gestorSelect.value}`);
        if (filialSelect && filialSelect.value) filtroInfo.push(`Filial: ${filialSelect.value}`);
        if (departamentoSelect && departamentoSelect.value) filtroInfo.push(`Departamento: ${departamentoSelect.value}`); // Informação do PDF de exemplo [cite: 1]
        if (cargoSelect && cargoSelect.value) filtroInfo.push(`Cargo: ${cargoSelect.value}`);
        if (tipoCompetenciaSelect && tipoCompetenciaSelect.value) filtroInfo.push(`Tipo Competência: ${tipoCompetenciaSelect.value}`);
        if (dashboardDataDeInput && dashboardDataDeInput.value) filtroInfo.push(`Período De: ${new Date(dashboardDataDeInput.value + 'T00:00:00').toLocaleDateString('pt-BR')}`);
        if (dashboardDataAteInput && dashboardDataAteInput.value) filtroInfo.push(`Período Até: ${new Date(dashboardDataAteInput.value + 'T00:00:00').toLocaleDateString('pt-BR')}`);
        if (visualizarSelect && visualizarSelect.value) filtroInfo.push(`Visualização: ${visualizarSelect.options[visualizarSelect.selectedIndex].text}`); // Informação do PDF de exemplo [cite: 1]


        if (filtroInfo.length > 0) {
            doc.setFontSize(10);
            doc.text("Filtros Aplicados:", 40, yPos);
            yPos += 5;
            filtroInfo.forEach(info => {
                yPos += 12;
                doc.text(info, 40, yPos);
            });
            yPos += 20;
        } else {
            doc.setFontSize(10);
            doc.text("Nenhum filtro aplicado.", 40, yPos);
            yPos += 25;
        }

        // Adicionar KPIs ao PDF
        if (kpiMediaAtualEl && kpiMediaRequeridoEl && kpiGapsEl && kpiPercentualDesenvolvidoEl && kpiPercentualADesenvolverAtualizadoEl) {
            doc.setFontSize(10);
            doc.text("Indicadores Chave (KPIs):", 40, yPos);
            yPos += 15;
            doc.text(`- Média Geral (Atual): ${kpiMediaAtualEl.textContent}`, 50, yPos); yPos += 12; // Informação do PDF de exemplo [cite: 1]
            doc.text(`- Média Geral (Requerido): ${kpiMediaRequeridoEl.textContent}`, 50, yPos); yPos += 12; // Informação do PDF de exemplo [cite: 1]
            doc.text(`- Competências em Gap: ${kpiGapsEl.textContent}`, 50, yPos); yPos += 12; // Informação do PDF de exemplo [cite: 1]
            doc.text(`- % Desenvolvido: ${kpiPercentualDesenvolvidoEl.innerText || kpiPercentualDesenvolvidoEl.textContent}`, 50, yPos); yPos += 12; // Informação do PDF de exemplo [cite: 1]
            doc.text(`- % A Desenvolver: ${kpiPercentualADesenvolverAtualizadoEl.innerText || kpiPercentualADesenvolverAtualizadoEl.textContent}`, 50, yPos); yPos += 12; // Informação do PDF de exemplo [cite: 1]

            if (kpiMediaTempoEmpresaEl && kpiMediaTempoEmpresaEl.textContent.trim() !== "N/A" &&
                !kpiMediaTempoEmpresaEl.textContent.startsWith("0 ") && !kpiMediaTempoEmpresaEl.textContent.startsWith("0.0 ")) {
                 doc.text(`- Média Tempo de Empresa: ${kpiMediaTempoEmpresaEl.innerText || kpiMediaTempoEmpresaEl.textContent}`, 50, yPos); yPos += 12; // Informação do PDF de exemplo [cite: 1]
            }
            yPos += 8;
        }

        // SUGESTÃO: Decidir se o gráfico precisa de uma nova página
        let newPageForChart = false;
        const contentThreshold = doc.internal.pageSize.getHeight() * 0.35; // Se mais de 35% da página foi usada
        const labelThreshold = 12; // Se há muitas barras

        if (yPos > contentThreshold || chartMediaNiveisInstance.data.labels.length > labelThreshold) {
            newPageForChart = true;
        }

        if (newPageForChart) {
            doc.addPage();
            yPos = 40; // Reset yPos para o topo da nova página com uma margem
        }

        // SUGESTÃO: Melhorar a qualidade da imagem do gráfico
        const originalDevicePixelRatio = chartMediaNiveisInstance.options.devicePixelRatio || window.devicePixelRatio || 1;
        const exportDevicePixelRatio = 2.5; // Tente 2 ou 2.5. Valores muito altos podem gerar imagens grandes.
        
        // É importante que o canvas esteja visível e com as dimensões corretas ANTES desta operação
        // A altura do canvas já é ajustada dinamicamente na função atualizarDashboardComFiltros
        // o que é bom.
        
        // Aplicar o novo devicePixelRatio e atualizar o gráfico para renderizar com mais densidade
        chartMediaNiveisInstance.options.devicePixelRatio = exportDevicePixelRatio;
        chartMediaNiveisInstance.update('resize'); // 'resize' para que a Chart.js recalcule e renderize no novo DPR

        // Capturar a imagem DEPOIS da atualização com o novo DPR
        const canvasImg = chartMediaNiveisCanvas.toDataURL('image/png', 1.0);

        // Restaurar o devicePixelRatio original para a exibição normal na tela
        chartMediaNiveisInstance.options.devicePixelRatio = originalDevicePixelRatio;
        chartMediaNiveisInstance.update('resize');


        // Cálculo das dimensões do gráfico no PDF
        const pageHeight = doc.internal.pageSize.getHeight();
        const availableHeightForChart = pageHeight - yPos - 40; // 40pt de margem inferior

        const chartPageWidth = doc.internal.pageSize.getWidth() - 80; // Margens laterais de 40pt

        // Usar as dimensões de exibição do canvas para calcular o aspect ratio
        // Isso evita problemas se o devicePixelRatio alterar o tamanho do buffer do canvas
        let canvasDisplayWidth = chartMediaNiveisCanvas.clientWidth || (chartMediaNiveisCanvas.width / exportDevicePixelRatio);
        let canvasDisplayHeight = chartMediaNiveisCanvas.clientHeight || (chartMediaNiveisCanvas.height / exportDevicePixelRatio);
        
        if (canvasDisplayWidth === 0 || canvasDisplayHeight === 0) { // Fallback se clientWidth/Height for 0
            canvasDisplayWidth = chartMediaNiveisCanvas.width / exportDevicePixelRatio;
            canvasDisplayHeight = chartMediaNiveisCanvas.height / exportDevicePixelRatio;
        }

        const displayAspectRatio = canvasDisplayWidth / canvasDisplayHeight;

        let pdfChartHeight = chartPageWidth / displayAspectRatio;
        let pdfChartWidth = chartPageWidth;

        if (pdfChartHeight > availableHeightForChart) {
            pdfChartHeight = availableHeightForChart;
            // Recalcular a largura para manter o aspect ratio se a altura for o fator limitante
            pdfChartWidth = pdfChartHeight * displayAspectRatio;
        }
        
        // Garantir que as dimensões não sejam inválidas
        pdfChartHeight = Math.max(50, pdfChartHeight); // Altura mínima de 50pt
        pdfChartWidth = Math.max(50, pdfChartWidth);   // Largura mínima de 50pt

        const xChart = (doc.internal.pageSize.getWidth() - pdfChartWidth) / 2; // Centralizar gráfico se a largura for recalculada

        try {
            doc.addImage(canvasImg, 'PNG', xChart, yPos, pdfChartWidth, pdfChartHeight);
            yPos += pdfChartHeight + 20;
        } catch (e) {
            console.error("Erro ao adicionar imagem do gráfico ao PDF:", e);
            doc.text("Erro ao renderizar o gráfico no PDF.", 40, yPos); yPos += 15;
        }

        // Adicionar a tabela de dados (como antes)
        if (chartMediaNiveisInstance && chartMediaNiveisInstance.data.labels.length > 0) {
            const head = [['Competência', 'Nível Requerido', 'Nível Atual', 'Gap']];
            const body = chartMediaNiveisInstance.data.labels.map((label, index) => {
                const requerido = chartMediaNiveisInstance.data.datasets[0].data[index];
                const atual = chartMediaNiveisInstance.data.datasets[1].data[index];
                let gap = null;
                if (atual !== null && requerido !== null && atual !== undefined && requerido !== undefined) {
                    gap = (Number(atual) - Number(requerido)).toFixed(1);
                } else if (atual !== null && atual !== undefined) {
                    gap = Number(atual).toFixed(1) + " (Req. N/A)";
                } else if (requerido !== null && requerido !== undefined) {
                    gap = "-" + Number(requerido).toFixed(1) + " (Atual N/A)";
                } else {
                    gap = "N/A";
                }
                return [
                    label,
                    requerido !== null && requerido !== undefined ? Number(requerido).toFixed(1) : 'N/A',
                    atual !== null && atual !== undefined ? Number(atual).toFixed(1) : 'N/A',
                    gap
                ];
            });

            if (yPos + (body.length * 15) + 60 > doc.internal.pageSize.getHeight() - 40 && body.length > 0 ) { // Verifica espaço para a tabela + margem
                doc.addPage();
                yPos = 40;
            }
            if (body.length > 0) { // Só adiciona a tabela se houver dados
                doc.autoTable({
                    head: head,
                    body: body,
                    startY: yPos,
                    theme: 'grid',
                    headStyles: { fillColor: [220, 220, 220], textColor: 40, fontStyle: 'bold' },
                    styles: { fontSize: 8, cellPadding: 2 },
                    columnStyles: { 0: { cellWidth: 'auto' } }, // Ajustar largura da primeira coluna
                    didDrawPage: function(data) { // Atualizar yPos se autoTable criar novas páginas
                        yPos = data.cursor.y + 15;
                    }
                });
            }
        }
        doc.save(`dashboard_competencias_${dataFormatada.replace(/\//g, '-')}.pdf`);
        mostrarModalAlerta("Exportação Concluída", "O PDF do dashboard foi gerado e o download deve iniciar em breve.");
    }

    function limparFiltrosDashboard() {
        if (gestorSelect) gestorSelect.value = "";
        if (filialSelect) filialSelect.value = "";
        if (departamentoSelect) departamentoSelect.value = "";
        if (cargoSelect) cargoSelect.value = "";
        if (tipoCompetenciaSelect) tipoCompetenciaSelect.value = "";
        if (visualizarSelect) visualizarSelect.value = "gap_critico";
        if (dashboardDataDeInput) dashboardDataDeInput.value = "";
        if (dashboardDataAteInput) dashboardDataAteInput.value = "";

        atualizarDashboardComFiltros();
    }

    // --- EVENT LISTENERS ---
    if (btnAplicarFiltrosDashboard) {
        btnAplicarFiltrosDashboard.addEventListener('click', atualizarDashboardComFiltros);
    }
    if (btnLimparFiltrosDashboard) {
        btnLimparFiltrosDashboard.addEventListener('click', limparFiltrosDashboard);
    }
    if (btnExportarDashboardPDF) {
        btnExportarDashboardPDF.addEventListener('click', exportarGraficoParaPDF);
    }
    if (modalAlertaBtnConfirmar) {
        modalAlertaBtnConfirmar.addEventListener('click', () => {
            if (typeof callbackConfirmacaoAtual === 'function') {
                callbackConfirmacaoAtual();
            }
            if(bsModalAlerta) bsModalAlerta.hide();
        });
    }

    // --- CARREGAMENTO INICIAL ---
    async function inicializarDashboard() {
        const elementosDashboard = [
            chartMediaNiveisCanvas, departamentoSelect, cargoSelect, visualizarSelect,
            gestorSelect, filialSelect, dashboardDataDeInput, dashboardDataAteInput,
            tipoCompetenciaSelect,
            btnAplicarFiltrosDashboard, btnLimparFiltrosDashboard, kpiMediaAtualEl,
            kpiMediaRequeridoEl, kpiGapsEl,
            kpiPercentualDesenvolvidoEl, kpiPercentualADesenvolverAtualizadoEl, // NOVOS KPIs AQUI
            kpiMediaTempoEmpresaEl
        ];
        // Validação simples para verificar se os elementos principais foram encontrados
        const nomesElementos = [
            'chartMediaNiveisCanvas', 'departamentoSelect', 'cargoSelect', 'visualizarSelect',
            'gestorSelect', 'filialSelect', 'dashboardDataDeInput', 'dashboardDataAteInput',
            'tipoCompetenciaSelect', 'btnAplicarFiltrosDashboard', 'btnLimparFiltrosDashboard',
            'kpiMediaAtualEl', 'kpiMediaRequeridoEl', 'kpiGapsEl',
            'kpiPercentualDesenvolvidoEl', 'kpiPercentualADesenvolverAtualizadoEl', // Nomes para NOVOS KPIs
            'kpiMediaTempoEmpresaEl'
        ];

        for(let i=0; i < elementosDashboard.length; i++) {
            if (!elementosDashboard[i]) {
                 console.warn(`dashboard_script.js: Elemento essencial não encontrado: ${nomesElementos[i]} (ID: ${document.getElementById(nomesElementos[i]) ? 'encontrado mas variável nula?' : nomesElementos[i]}). Algumas funcionalidades podem não operar corretamente.`);
            }
        }
        // Checagem específica para os novos elementos para log mais detalhado se faltarem
        if (!kpiPercentualDesenvolvidoEl) {
            console.warn(`dashboard_script.js: Elemento para KPI '% Desenvolvido' (id: kpi-percentual-desenvolvido) não encontrado.`);
        }
        if (!kpiPercentualADesenvolverAtualizadoEl) {
            console.warn(`dashboard_script.js: Elemento para KPI '% A Desenvolver' (id: kpi-percentual-a-desenvolver-atualizado) não encontrado.`);
        }


        await carregarDepartamentos();
        await carregarCargosDashboard();
        await carregarGestoresDashboard();
        await carregarFiliaisDashboard();
        await carregarTiposCompetenciaDashboard();
        await atualizarDashboardComFiltros();
    }

    if (document.getElementById('chartMediaNiveis')) {
        console.log("dashboard_script.js: Página do Dashboard detectada. Iniciando.");
        inicializarDashboard();
    } else {
        console.log("dashboard_script.js: Não é a página do dashboard, inicialização do dashboard pulada.");
    }
});