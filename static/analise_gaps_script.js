document.addEventListener('DOMContentLoaded', function() {
    console.log("analise_gaps_script.js: DOMContentLoaded disparado.");

    // --- Seletores de Elementos do DOM ---
    const grupoBotoesAnaliseGaps = document.getElementById('grupo-botoes-analise-gaps');
    const containerFiltrosDinamicos = document.getElementById('container-filtros-dinamicos');
    const gestorSelect = document.getElementById('gaps-gestor-select');
    const colaboradorSelect = document.getElementById('gaps-colaborador-select');
    const visualizarPorSelect = document.getElementById('dashboard-visualizar-select');
    const dataDeInput = document.getElementById('gaps-data-de');
    const dataAteInput = document.getElementById('gaps-data-ate');
    const btnAplicarFiltrosGaps = document.getElementById('btn-aplicar-filtros-gaps');
    const btnLimparFiltrosGaps = document.getElementById('btn-limpar-filtros-gaps');
    const btnExportarGapsPDF = document.getElementById('btn-exportar-gaps-pdf');
    const chartPercentualGapsCanvas = document.getElementById('chartPercentualGaps');
    const mensagemGraficoGapsVazio = document.getElementById('mensagem-grafico-gaps-vazio');
    const tituloGraficoGaps = document.getElementById('titulo-grafico-gaps');
    const modalAlertaEl = document.getElementById('modalAlerta');
    const modalAlertaTitulo = document.getElementById('modal-alerta-titulo');
    const modalAlertaMensagem = document.getElementById('modal-alerta-mensagem');

    let chartPercentualGapsInstance = null;
    let bsModalAlertaGaps = null;
    let agrupamentoSelecionado = null;
    let dadosCompletosOriginal = [];
    let hierarquiaDados = {};

    if (typeof ChartDataLabels !== 'undefined') {
        Chart.register(ChartDataLabels);
    }
    if (modalAlertaEl) {
        bsModalAlertaGaps = new bootstrap.Modal(modalAlertaEl);
    }

    function mostrarAlertaGaps(titulo, mensagem) {
        if (!bsModalAlertaGaps) { alert(mensagem); return; }
        modalAlertaTitulo.textContent = titulo;
        modalAlertaMensagem.textContent = mensagem;
        bsModalAlertaGaps.show();
    }

    function limparFiltrosEInterface() {
        if (dataDeInput) dataDeInput.value = "";
        if (dataAteInput) dataAteInput.value = "";
        if (visualizarPorSelect) visualizarPorSelect.value = "alfabetica_competencia";
        if (gestorSelect) gestorSelect.value = "";
        if (colaboradorSelect) colaboradorSelect.value = "";
        if (containerFiltrosDinamicos) containerFiltrosDinamicos.classList.add('d-none');

        agrupamentoSelecionado = null;
        if (grupoBotoesAnaliseGaps) {
            grupoBotoesAnaliseGaps.querySelectorAll('button').forEach(btn => btn.classList.remove('active'));
        }

        if (chartPercentualGapsInstance) {
            chartPercentualGapsInstance.destroy();
            chartPercentualGapsInstance = null;
        }
        if (chartPercentualGapsCanvas) chartPercentualGapsCanvas.style.display = 'none';
        if (mensagemGraficoGapsVazio) {
            mensagemGraficoGapsVazio.innerHTML = '<i class="fas fa-info-circle me-2"></i>Selecione o agrupamento, período (opcional) e clique em "Analisar".';
            mensagemGraficoGapsVazio.style.display = 'block';
        }
        if (tituloGraficoGaps) {
            tituloGraficoGaps.innerHTML = '<i class="fas fa-chart-pie text-warning"></i> Visão Geral de Competências';
        }
        if (btnExportarGapsPDF) btnExportarGapsPDF.disabled = true;
        
        atualizarDropdownColaboradores();
    }
    
    function atualizarDropdownColaboradores(gestorSelecionado = '') {
        colaboradorSelect.innerHTML = '<option value="">-- Todos os Colaboradores --</option>';
        let colaboradoresParaExibir = new Set();

        if (gestorSelecionado && hierarquiaDados[gestorSelecionado]) {
            hierarquiaDados[gestorSelecionado].forEach(colab => colaboradoresParaExibir.add(colab));
        } else {
            Object.values(hierarquiaDados).forEach(lista => {
                lista.forEach(colaborador => colaboradoresParaExibir.add(colaborador));
            });
        }
        
        Array.from(colaboradoresParaExibir).sort().forEach(nome => {
            colaboradorSelect.add(new Option(nome, nome));
        });
    }

    async function carregarFiltrosHierarquicos() {
        try {
            const response = await fetch('/api/hierarquia_gestores');
            if (!response.ok) throw new Error('Falha ao buscar dados de hierarquia');
            hierarquiaDados = await response.json();
            
            gestorSelect.innerHTML = '<option value="">-- Todos os Gestores --</option>';
            Object.keys(hierarquiaDados).sort().forEach(gestor => {
                gestorSelect.add(new Option(gestor, gestor));
            });
            
            atualizarDropdownColaboradores();
        } catch (error) {
            console.error("Erro ao carregar filtros de hierarquia:", error);
        }
    }

function renderizarGrafico(dados) {
    if (chartPercentualGapsInstance) {
        chartPercentualGapsInstance.destroy();
        chartPercentualGapsInstance = null;
    }

    if (!dados || dados.length === 0) {
        mensagemGraficoGapsVazio.innerHTML = '<i class="fas fa-info-circle me-2"></i>Nenhum dado encontrado para os filtros aplicados.';
        mensagemGraficoGapsVazio.style.display = 'block';
        chartPercentualGapsCanvas.style.display = 'none';
        return;
    }

    mensagemGraficoGapsVazio.style.display = 'none';
    chartPercentualGapsCanvas.style.display = 'block';

    const corDesenvolvidas = '#d4edda';
    const corGapTecnico = '#a9c5f5';
    const corGapComportamental = '#fce8b2';
    const corTextoRotuloCinza = '#5a5c69';

    let labels = dados.map(item => item.grupo || "N/A");
    let dataTecnica = dados.map(item => item.breakdown_tipo.percentual_gap_tecnica_media || 0);
    let dataComportamental = dados.map(item => item.breakdown_tipo.percentual_gap_comportamental_media || 0);
    let dataDesenvolvidas = dados.map(item => item.breakdown_tipo.percentual_desenvolvidas_media || 0);
    
    // --- ALTERAÇÃO: Ajuste de altura dinâmico para o gráfico sempre horizontal ---
    const alturaMinimaCanvas = 300;
    // Define uma altura por barra para garantir que não fiquem espremidas
    const alturaPorBarra = 50; 
    // Calcula a altura final, garantindo a altura mínima. Adiciona espaço extra para legendas e títulos.
    const alturaCalculada = Math.max(alturaMinimaCanvas, labels.length * alturaPorBarra + 120);
    if (chartPercentualGapsCanvas.parentElement) {
        chartPercentualGapsCanvas.parentElement.style.height = `${alturaCalculada}px`;
    }
    
    const ctx = chartPercentualGapsCanvas.getContext('2d');
    chartPercentualGapsInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                { label: 'Desenvolvidas (%)', data: dataDesenvolvidas, backgroundColor: corDesenvolvidas, borderColor: '#badbcc', borderWidth: 1, datalabels: { display: (context) => context.dataset.data[context.dataIndex] >= 1, formatter: (value) => value.toFixed(1) + '%', color: corTextoRotuloCinza, font: { weight: 'bold', size: 10 } } },
                { label: 'Gap Técnico (%)', data: dataTecnica, backgroundColor: corGapTecnico, borderColor: '#9ab5e5', borderWidth: 1, datalabels: { display: (context) => context.dataset.data[context.dataIndex] >= 1, formatter: (value) => value.toFixed(1) + '%', color: corTextoRotuloCinza, font: { weight: 'bold', size: 10 } } },
                { label: 'Gap Comportamental (%)', data: dataComportamental, backgroundColor: corGapComportamental, borderColor: '#eddca1', borderWidth: 1, datalabels: { display: (context) => context.dataset.data[context.dataIndex] >= 1, formatter: (value) => value.toFixed(1) + '%', color: corTextoRotuloCinza, font: { weight: 'bold', size: 10 } } }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            // --- ALTERAÇÃO: Força o gráfico a ser sempre horizontal ---
            indexAxis: 'y', // 'y' para barras horizontais, 'x' para verticais
            scales: {
                // --- ALTERAÇÃO: Configuração explícita para os eixos x e y ---
                // Eixo Y (agora são as categorias/labels)
                y: { 
                    stacked: true, 
                    ticks: { 
                        autoSkip: false // Garante que todos os labels sejam mostrados
                    } 
                },
                // Eixo X (agora são os valores percentuais)
                x: { 
                    stacked: true, 
                    beginAtZero: true, 
                    max: 100, 
                    ticks: { 
                        callback: (value) => value + "%" 
                    }, 
                    title: { 
                        display: true, 
                        text: 'Percentual de Competências (%)' 
                    } 
                }
            },
            plugins: {
                legend: { display: true, position: 'top', reverse: true },
                title: { display: false },
                // --- ALTERAÇÃO: Tooltip ajustado para o eixo de valores correto (x) ---
                tooltip: { 
                    callbacks: { 
                        label: function(context) {
                            let label = context.dataset.label || ''; 
                            if (label) { 
                                label += ': '; 
                                // O valor agora está em 'context.parsed.x' para gráficos horizontais
                                let value = context.parsed.x;
                                if (value !== null) { 
                                    label += value.toFixed(1) + '%'; 
                                } 
                            } 
                            return label; 
                        } 
                    } 
                },
                datalabels: { display: false, anchor: 'center', align: 'center' }
            },
            layout: { padding: { top: 20, right: 20, bottom: 20, left: 20 } }
        }
    });
}

    async function analisarEGrenderizarGaps() {
        if (!agrupamentoSelecionado) {
            mostrarAlertaGaps("Atenção", "Por favor, selecione um tipo de agrupamento antes de analisar.");
            return;
        }

        const filtros = {
            data_de: dataDeInput.value,
            data_ate: dataAteInput.value,
            agrupar_por: agrupamentoSelecionado,
            visualizar_por: visualizarPorSelect.value,
            filtro_gestor: gestorSelect.value,
            filtro_colaborador: colaboradorSelect.value
        };

        if ((filtros.data_de && !filtros.data_ate) || (!filtros.data_de && filtros.data_ate)) {
            mostrarAlertaGaps("Atenção", "Por favor, preencha ambas as datas do período ou deixe ambas vazias.");
            return;
        }
        if (filtros.data_de && filtros.data_ate && filtros.data_de > filtros.data_ate) {
            mostrarAlertaGaps("Atenção", "A data 'De' não pode ser posterior à data 'Até'.");
            return;
        }

        mensagemGraficoGapsVazio.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Carregando análise de gaps...';
        mensagemGraficoGapsVazio.style.display = 'block';
        if (chartPercentualGapsCanvas) chartPercentualGapsCanvas.style.display = 'none';
        if (btnExportarGapsPDF) btnExportarGapsPDF.disabled = true;

        try {
            const queryParams = new URLSearchParams(Object.entries(filtros).filter(([, value]) => value));
            const apiUrl = `/api/analise_gaps_percentual?${queryParams.toString()}`;
            const response = await fetch(apiUrl);

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ erro: `Erro HTTP ${response.status}` }));
                throw new Error(errorData.erro || `Erro ao buscar dados: ${response.status}`);
            }
            const dadosDaApi = await response.json();

            dadosCompletosOriginal = dadosDaApi.dados_agrupados || [];
            btnExportarGapsPDF.disabled = dadosCompletosOriginal.length === 0;

            const botaoAtivo = grupoBotoesAnaliseGaps.querySelector(`button.active`);
            if (botaoAtivo) tituloGraficoGaps.innerHTML = `<i class="fas fa-chart-pie text-warning"></i> Visão Geral de Competências por ${botaoAtivo.textContent}`;

            renderizarGrafico(dadosCompletosOriginal);
        } catch (error) {
            console.error("Erro ao analisar e renderizar gaps:", error);
            mensagemGraficoGapsVazio.innerHTML = `<i class="fas fa-exclamation-triangle me-2"></i>Erro ao carregar análise: ${error.message}`;
        }
    }

    function exportarAnaliseGapsPDF() {
        if (!chartPercentualGapsInstance || !chartPercentualGapsInstance.canvas ||
            (chartPercentualGapsCanvas && chartPercentualGapsCanvas.style.display === 'none')) {
            mostrarAlertaGaps("Exportar PDF", "Gráfico não disponível ou sem dados para exportação.");
            return;
        }
        if (typeof window.jspdf === 'undefined' || typeof window.jspdf.jsPDF === 'undefined') {
            mostrarAlertaGaps("Erro", "Biblioteca jsPDF não carregada."); return;
        }
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
        const dataAtual = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
        let yPosicao = 40;

        const tituloAtualGrafico = tituloGraficoGaps ? tituloGraficoGaps.innerText.trim() : "Análise de Gaps";
        doc.setFontSize(16);
        doc.text(tituloAtualGrafico, doc.internal.pageSize.getWidth() / 2, yPosicao, { align: 'center' });
        yPosicao += 20;

        const filtrosAtivos = [];
        const botaoAtivo = grupoBotoesAnaliseGaps ? grupoBotoesAnaliseGaps.querySelector('button.active') : null;
        if (botaoAtivo) {
            filtrosAtivos.push(`Agrupamento: ${botaoAtivo.textContent}`);
        }
        if (gestorSelect && gestorSelect.value) {
            filtrosAtivos.push(`Gestor: ${gestorSelect.value}`);
        }
        if (colaboradorSelect && colaboradorSelect.value) {
            filtrosAtivos.push(`Colaborador: ${colaboradorSelect.value}`);
        }
        if(dataDeInput && dataDeInput.value) filtrosAtivos.push(`Período De: ${new Date(dataDeInput.value+'T00:00:00').toLocaleDateString('pt-BR')}`);
        if(dataAteInput && dataAteInput.value) filtrosAtivos.push(`Período Até: ${new Date(dataAteInput.value+'T00:00:00').toLocaleDateString('pt-BR')}`);
        if(visualizarPorSelect && visualizarPorSelect.value) {
            const selectedOption = visualizarPorSelect.options[visualizarPorSelect.selectedIndex];
            filtrosAtivos.push(`Visualizar por: ${selectedOption.text}`);
        }

        if (filtrosAtivos.length > 0) {
            doc.setFontSize(8);
            const textoFiltros = "Filtros Aplicados: " + filtrosAtivos.join("  |  ");
            const lines = doc.splitTextToSize(textoFiltros, doc.internal.pageSize.getWidth() - 80);
            doc.text(lines, 40, yPosicao, {maxWidth: doc.internal.pageSize.getWidth() - 80});
            yPosicao += (lines.length * 10) + 10;
        } else {
            yPosicao += 10;
        }

        try {
            const imgData = chartPercentualGapsInstance.toBase64Image('image/png', 1.0);
            const imgProps = doc.getImageProperties(imgData);
            const pdfLarguraPagina = doc.internal.pageSize.getWidth();
            const margemHorizontalPDF = 80;
            let pdfLarguraDisponivel = pdfLarguraPagina - margemHorizontalPDF;

            let imgWidth = imgProps.width;
            let imgHeight = imgProps.height;
            const ratio = imgWidth / imgHeight;

            if (imgWidth > pdfLarguraDisponivel) {
                imgWidth = pdfLarguraDisponivel;
                imgHeight = imgWidth / ratio;
            }

            const alturaDisponivelParaGrafico = doc.internal.pageSize.getHeight() - yPosicao - 40;
            if (imgHeight > alturaDisponivelParaGrafico) {
                imgHeight = alturaDisponivelParaGrafico;
                imgWidth = imgHeight * ratio;
                if (imgWidth > pdfLarguraDisponivel) {
                    imgWidth = pdfLarguraDisponivel;
                    imgHeight = imgWidth / ratio;
                }
            }
            const x = (pdfLarguraPagina - imgWidth) / 2;
            doc.addImage(imgData, 'PNG', x, yPosicao, imgWidth, imgHeight);
        } catch (e) {
            console.error("Erro ao adicionar gráfico ao PDF:", e);
            doc.setFontSize(10).setFont(undefined, 'italic').text("Erro ao renderizar o gráfico neste PDF.", 40, yPosicao);
        }

        const pageCount = doc.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            const finalYRodape = doc.internal.pageSize.getHeight() - 20;
            doc.text(`Exportado em: ${dataAtual}`, 40, finalYRodape);
            doc.text('Página ' + String(i) + ' de ' + String(pageCount), doc.internal.pageSize.getWidth() - 40, finalYRodape, { align: 'right' });
        }
        const nomeAgrupamentoFile = agrupamentoSelecionado || "analise";
        doc.save(`visao_geral_competencias_${nomeAgrupamentoFile}_${new Date().toISOString().slice(0,10)}.pdf`);
    }

    // --- EVENT LISTENERS ---
    if (grupoBotoesAnaliseGaps) {
        grupoBotoesAnaliseGaps.addEventListener('click', function(event) {
            const targetButton = event.target.closest('button');
            if (targetButton && !targetButton.classList.contains('active')) {
                grupoBotoesAnaliseGaps.querySelectorAll('button').forEach(btn => btn.classList.remove('active'));
                targetButton.classList.add('active');
                agrupamentoSelecionado = targetButton.getAttribute('data-agrupar-por');
                
                if (agrupamentoSelecionado === 'colaborador') {
                    containerFiltrosDinamicos.classList.remove('d-none');
                } else {
                    containerFiltrosDinamicos.classList.add('d-none');
                }
                
                if (chartPercentualGapsInstance) chartPercentualGapsInstance.destroy();
                chartPercentualGapsCanvas.style.display = 'none';
                mensagemGraficoGapsVazio.innerHTML = '<i class="fas fa-info-circle me-2"></i>Clique em "Analisar" para carregar os dados.';
                mensagemGraficoGapsVazio.style.display = 'block';
            }
        });
    }

    if (gestorSelect) {
        gestorSelect.addEventListener('change', function() {
            atualizarDropdownColaboradores(this.value);
            analisarEGrenderizarGaps();
        });
    }

    if (colaboradorSelect) {
        colaboradorSelect.addEventListener('change', analisarEGrenderizarGaps);
    }

    if (btnAplicarFiltrosGaps) {
        btnAplicarFiltrosGaps.addEventListener('click', analisarEGrenderizarGaps);
    }
    if (btnLimparFiltrosGaps) {
        btnLimparFiltrosGaps.addEventListener('click', limparFiltrosEInterface);
    }
    if(btnExportarGapsPDF){
        btnExportarGapsPDF.addEventListener('click', exportarAnaliseGapsPDF);
    }

    function inicializarPaginaAnaliseGaps() {
        limparFiltrosEInterface();
        carregarFiltrosHierarquicos();
    }

    if (document.getElementById('chartPercentualGaps')) {
        inicializarPaginaAnaliseGaps();
    }
});