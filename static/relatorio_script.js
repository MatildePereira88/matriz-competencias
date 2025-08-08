document.addEventListener('DOMContentLoaded', function() {
    console.log("relatorio_script.js: DOMContentLoaded disparado.");

    // --- Seletores de Elementos do DOM ---
    const colaboradorRelatorioSelect = document.getElementById('colaborador-relatorio-select');
    const relatorioTipoCompetenciaSelect = document.getElementById('relatorio-tipo-competencia-select'); 
    const relatorioDataDeInput = document.getElementById('relatorio-data-de'); 
    const relatorioDataAteInput = document.getElementById('relatorio-data-ate'); 
    const btnAplicarFiltrosRelatorio = document.getElementById('btn-aplicar-filtros-relatorio'); 
    const statusFilterSelect = document.getElementById('status-filter-select');

    const infoNomeColab = document.getElementById('info-nome-colab');
    const infoCargoColab = document.getElementById('info-cargo-colab');
    const infoDeptoColab = document.getElementById('info-depto-colab');
    const infoTempoEmpresaColab = document.getElementById('info-tempo-empresa-colab');
    const infoAderenciaPercentual = document.getElementById('info-aderencia-percentual');
    const infoAderenciaLabel = document.getElementById('info-aderencia-label'); // Seletor para o texto do indicador
    const infoColaboradorSelecionadoDiv = document.getElementById('info-colaborador-selecionado');
    const radarChartCanvas = document.getElementById('radarChart');
    const tabelaRelatorioCompetenciasBody = document.querySelector('#tabela-relatorio-competencias tbody');
    const containerGraficoRadar = document.getElementById('container-grafico-radar');
    const containerTabelaRelatorio = document.getElementById('container-tabela-relatorio');
    const mensagemRelatorioVazio = document.getElementById('mensagem-relatorio-vazio');
    const conteudoRelatorioDinamico = document.getElementById('conteudo-relatorio-dinamico');
    const btnExportarRelatorioPDF = document.getElementById('btn-export-relatorio-pdf');

    const modalAlertaEl = document.getElementById('modalAlerta');
    const modalAlertaTitulo = document.getElementById('modal-alerta-titulo');
    const modalAlertaMensagem = document.getElementById('modal-alerta-mensagem');
    const modalAlertaBtnOk = modalAlertaEl ? modalAlertaEl.querySelector('#modal-alerta-btn-ok') : null;
    const modalAlertaBtnConfirmar = modalAlertaEl ? modalAlertaEl.querySelector('#modal-alerta-btn-confirmar') : null;
    const modalAlertaBtnCancelar = modalAlertaEl ? modalAlertaEl.querySelector('#modal-alerta-btn-cancelar') : null;

    let meuRadarChart = null;
    let callbackConfirmacaoAtualAlerta = null;
    let bsModalAlerta = null;

    if (modalAlertaEl) {
        bsModalAlerta = new bootstrap.Modal(modalAlertaEl);
        modalAlertaEl.addEventListener('hide.bs.modal', function () {
            const elementoComFocoAtual = document.activeElement;
            if (modalAlertaEl.contains(elementoComFocoAtual) || elementoComFocoAtual === modalAlertaEl) {
                const fallbackFocus = btnExportarRelatorioPDF || colaboradorRelatorioSelect || document.body;
                if (fallbackFocus && typeof fallbackFocus.focus === 'function') {
                    setTimeout(() => {
                        if (!modalAlertaEl.classList.contains('show')) {
                             fallbackFocus.focus();
                        }
                    }, 0);
                }
            }
        });
        modalAlertaEl.addEventListener('hidden.bs.modal', function () {
            callbackConfirmacaoAtualAlerta = null;
        });
    } else {
        console.error("relatorio_script.js: Elemento #modalAlerta não encontrado no HTML.");
    }

    if (btnExportarRelatorioPDF) {
        btnExportarRelatorioPDF.disabled = true;
        btnExportarRelatorioPDF.title = "Aguardando bibliotecas PDF...";
    }

    let tentativasJsPDF = 0;
    const maxTentativasJsPDF = 15;
    const intervalJsPDF = setInterval(() => {
        tentativasJsPDF++;
        const jsPdfPrincipalOk = typeof window.jspdf !== 'undefined' && typeof window.jspdf.jsPDF !== 'undefined';
        const autoTableOk = jsPdfPrincipalOk &&
                            (typeof window.jspdf.jsPDF.prototype.autoTable === 'function' ||
                             (window.jspdf.jsPDF.API && typeof window.jspdf.jsPDF.API.autoTable === 'function') ||
                             (window.jspdf.jsPDF.autoTable && typeof window.jspdf.jsPDF.autoTable === 'function'));

        if (jsPdfPrincipalOk && autoTableOk) {
            console.log("relatorio_script.js: jsPDF e jsPDF-AutoTable carregados e prontos.");
            if(btnExportarRelatorioPDF) {
                btnExportarRelatorioPDF.disabled = false;
                btnExportarRelatorioPDF.title = "Exportar Relatório para PDF";
            }
            clearInterval(intervalJsPDF);
        } else if (tentativasJsPDF >= maxTentativasJsPDF) {
            console.error(`relatorio_script.js: ERRO CRÍTICO - jsPDF (${jsPdfPrincipalOk}) ou jsPDF-AutoTable (${autoTableOk}) NÃO foram carregados/registrados após ${tentativasJsPDF} tentativas. Exportação desabilitada.`);
            if(btnExportarRelatorioPDF) {
                btnExportarRelatorioPDF.title = "Exportação indisponível (erro ao carregar bibliotecas PDF)";
            }
            clearInterval(intervalJsPDF);
            if (!window.jspdfLoadErrorShown) {
                const msgErroLibs = "Não foi possível carregar as bibliotecas para exportação PDF. A funcionalidade de exportar estará desabilitada. Verifique sua conexão ou tente recarregar a página.";
                if (bsModalAlerta && typeof mostrarModalAlerta === "function") {
                     mostrarModalAlerta("Erro de Carregamento", msgErroLibs, "alerta");
                } else {
                    alert(msgErroLibs);
                }
                window.jspdfLoadErrorShown = true;
            }
        } else {
             console.log(`relatorio_script.js: Tentativa ${tentativasJsPDF}: jsPDF principal (${jsPdfPrincipalOk}), AutoTable (${autoTableOk})`);
        }
    }, 500);

    function mostrarModalAlerta(titulo, mensagem, tipo = 'alerta', callbackConfirm = null) {
        if (!bsModalAlerta || !modalAlertaTitulo || !modalAlertaMensagem || !modalAlertaBtnOk || !modalAlertaBtnConfirmar || !modalAlertaBtnCancelar) {
            console.error("Elementos internos do modal de alerta não foram encontrados ou instância bsModalAlerta falhou. Usando alert/confirm nativo.");
            alert(mensagem);
            if (tipo === 'confirmacao' && typeof callbackConfirm === 'function') { if (confirm(mensagem)) callbackConfirm(); }
            return;
        }
        if (document.activeElement === modalAlertaEl || modalAlertaEl.contains(document.activeElement)) {
             if(document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur();
        }
        if (document.activeElement === modalAlertaEl) modalAlertaEl.blur();

        modalAlertaTitulo.textContent = titulo;
        modalAlertaMensagem.textContent = mensagem;
        callbackConfirmacaoAtualAlerta = callbackConfirm;

        modalAlertaBtnOk.style.display = (tipo !== 'confirmacao') ? 'inline-block' : 'none';
        modalAlertaBtnConfirmar.style.display = (tipo === 'confirmacao') ? 'inline-block' : 'none';
        modalAlertaBtnCancelar.style.display = (tipo === 'confirmacao') ? 'inline-block' : 'none';

        bsModalAlerta.show();
    }

    async function carregarColaboradoresParaRelatorio() {
        console.log("relatorio_script.js: Iniciando carregarColaboradoresParaRelatorio...");
        if (!colaboradorRelatorioSelect) {
            console.error("relatorio_script.js: ERRO CRÍTICO - Elemento select '#colaborador-relatorio-select' NÃO foi encontrado no DOM!");
            if (mensagemRelatorioVazio) {
                mensagemRelatorioVazio.textContent = 'Erro de configuração: Select de colaborador não encontrado.';
                mensagemRelatorioVazio.style.display = 'block';
            }
            if (conteudoRelatorioDinamico) conteudoRelatorioDinamico.style.display = 'none';
            if (infoColaboradorSelecionadoDiv) infoColaboradorSelecionadoDiv.style.display = 'none';
            return;
        }

        colaboradorRelatorioSelect.innerHTML = '<option value="">-- Carregando... --</option>';

        try {
            const response = await fetch('/api/colaboradores');
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Erro HTTP ${response.status}: ${errorText}`);
            }
            const colaboradores = await response.json();

            colaboradorRelatorioSelect.innerHTML = '<option value="">-- Selecione um Colaborador --</option>';
            if (colaboradores && Array.isArray(colaboradores) && colaboradores.length > 0) {
                 colaboradores.sort((a,b) => (a || "").localeCompare(b || "")).forEach(colabNome => {
                    if (colabNome && typeof colabNome === 'string') {
                        const option = document.createElement('option');
                        option.value = colabNome;
                        option.textContent = colabNome;
                        colaboradorRelatorioSelect.appendChild(option);
                    }
                });
            } else {
                colaboradorRelatorioSelect.innerHTML = '<option value="">Nenhum colaborador encontrado</option>';
            }
        } catch (error) {
            console.error('relatorio_script.js: Falha CRÍTICA ao carregar ou processar lista de colaboradores:', error);
            if (colaboradorRelatorioSelect) colaboradorRelatorioSelect.innerHTML = '<option value="">Erro ao carregar</option>';
            if (mensagemRelatorioVazio) {
                mensagemRelatorioVazio.textContent = `Erro ao carregar colaboradores: ${error.message}`;
                mensagemRelatorioVazio.style.display = 'block';
            }
        }
    }
    
    async function carregarTiposCompetenciaParaRelatorio() {
        if (!relatorioTipoCompetenciaSelect) return;
        try {
            const response = await fetch('/api/tipos_competencia');
            if (!response.ok) throw new Error(`Erro HTTP: ${response.status}`);
            const tipos = await response.json();

            relatorioTipoCompetenciaSelect.innerHTML = '<option value="">-- Todos os Tipos --</option>';
            if (tipos && Array.isArray(tipos)) {
                tipos.forEach(tipo => {
                    const optionEl = document.createElement('option');
                    optionEl.value = tipo;
                    optionEl.textContent = tipo;
                    relatorioTipoCompetenciaSelect.appendChild(optionEl);
                });
            }
        } catch (error) {
            console.error('Falha ao carregar tipos de competência para relatório:', error);
            if (relatorioTipoCompetenciaSelect) relatorioTipoCompetenciaSelect.innerHTML = '<option value="">Erro ao carregar</option>';
        }
    }


    function getStatusGapClass(status) {
        if (status === "Acima do Esperado") return 'status-acima';
        if (status === "A Desenvolver") return 'status-desenvolver';
        if (status === "Adequado") return 'status-adequado';
        return 'status-nao-avaliado';
    }

    function calcularTempoDeEmpresa(dataAdmissaoStr) {
        if (!dataAdmissaoStr) return "N/A";
    
        const dataAdmissao = new Date(dataAdmissaoStr + 'T00:00:00'); 
        const dataAtual = new Date();
    
        if (isNaN(dataAdmissao.getTime())) return "Data inválida";
        if (dataAdmissao > dataAtual) return "Admissão futura";
    
        let anos = dataAtual.getFullYear() - dataAdmissao.getFullYear();
        let meses = dataAtual.getMonth() - dataAdmissao.getMonth();
        
        if (dataAtual.getDate() < dataAdmissao.getDate()) {
            meses--;
        }
    
        if (meses < 0) {
            anos--;
            meses += 12;
        }
        
        if (anos < 0) { 
          return "N/A";
        }
    
        let resultado = "";
        if (anos > 0) {
            resultado += `${anos} ano${anos > 1 ? 's' : ''}`;
        }
    
        if (meses > 0) {
            if (resultado.length > 0) resultado += " e ";
            resultado += `${meses} ${meses > 1 ? 'meses' : 'mês'}`;
        }
        
        if (resultado.length === 0) {
            const diffTime = Math.abs(dataAtual.setHours(0,0,0,0) - dataAdmissao.setHours(0,0,0,0));
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            if (diffDays === 0 && anos === 0 && meses === 0) return "Hoje";
            return "Menos de 1 mês";
        }
    
        return resultado;
    }

    function criarOuAtualizarGraficoRadar(competencias) {
        if (meuRadarChart) {
            meuRadarChart.destroy();
            meuRadarChart = null;
        }

        if (!radarChartCanvas || typeof Chart === 'undefined') {
            if (containerGraficoRadar) containerGraficoRadar.style.display = 'none';
            console.error("Canvas do radar ou Chart.js não está disponível.");
            return;
        }

        if (competencias.length === 0) {
             if (containerGraficoRadar) containerGraficoRadar.style.display = 'none';
             return;
        }

        if (containerGraficoRadar) containerGraficoRadar.style.display = 'block';

        const labelsRadar = competencias.map(c => c.nome || "N/A");
        const dataAtualRadar = competencias.map(c => c.nivel_atual !== null && c.nivel_atual !== undefined ? c.nivel_atual : 0);
        const dataRequeridoRadar = competencias.map(c => c.nivel_requerido !== null && c.nivel_requerido !== undefined ? c.nivel_requerido : 0);

        const ctxRadar = radarChartCanvas.getContext('2d');
        meuRadarChart = new Chart(ctxRadar, {
            type: 'radar',
            data: {
                labels: labelsRadar,
                datasets: [
                    { label: 'Nível Atual', data: dataAtualRadar, backgroundColor: 'rgba(75, 192, 192, 0.3)', borderColor: 'rgb(75, 192, 192)', borderWidth: 2, pointBackgroundColor: 'rgb(75, 192, 192)', pointRadius: 3 },
                    { label: 'Nível Requerido', data: dataRequeridoRadar, backgroundColor: 'rgba(210, 174, 52, 0.3)', borderColor: 'rgb(210, 174, 52)', borderWidth: 2, pointBackgroundColor: 'rgb(210, 174, 52)', pointRadius: 3 }
                ]
            },
            options: { 
                responsive: true,
                maintainAspectRatio: true,
                layout: { padding: { top: 20, bottom: 20, left: 25, right: 25 } },
                scales: {
                    r: {
                        beginAtZero: true,
                        suggestedMax: Math.max(...dataRequeridoRadar, ...dataAtualRadar, 0, 5) + 1,
                        ticks: { stepSize: 1, backdropColor: 'rgba(0,0,0,0)' },
                        pointLabels: {
                            font: { size: 10 }, padding: 8,
                            callback: function(label) {
                                const maxLengthPerLine = 25; 
                                if (typeof label === 'string' && label.length > maxLengthPerLine) {
                                    let lines = []; let currentLine = ''; const words = label.split(' ');
                                    for (const word of words) {
                                        if ((currentLine + word).length > maxLengthPerLine && currentLine.length > 0) { lines.push(currentLine.trim()); currentLine = word; } 
                                        else { currentLine += (currentLine.length > 0 ? ' ' : '') + word; }
                                    }
                                    if (currentLine.length > 0) lines.push(currentLine.trim());
                                    return lines.filter(l => l.length > 0);
                                }
                                return label;
                            }
                        }
                    }
                },
                plugins: {
                    legend: { position: 'top', labels:{ font: {size: 10} } },
                    tooltip: { callbacks: { label: function(context) { let label = context.dataset.label || ''; if (label) { label += ': '; } if (context.parsed.r !== null) { label += context.parsed.r; } return label; } } }
                }
            } 
        });
    }

    // Função corrigida para atualizar o info box dinamicamente
    function filtrarTabelaEAtualizarGrafico() {
        if (!statusFilterSelect || !tabelaRelatorioCompetenciasBody || !infoAderenciaLabel || !infoAderenciaPercentual) return;
    
        const filtroStatus = statusFilterSelect.value;
        const todasAsLinhas = tabelaRelatorioCompetenciasBody.querySelectorAll('tr');
        let dadosParaGrafico = [];
        
        let totalCompetenciasAvaliadas = 0;
        let countStatusFiltrado = 0;
        let countADesenvolverPadrao = 0;
    
        todasAsLinhas.forEach(linha => {
            const statusTexto = linha.dataset.status || 'N/A';
            const deveMostrar = (filtroStatus === 'todos' || statusTexto === filtroStatus);
            
            linha.style.display = deveMostrar ? '' : 'none';
    
            if (deveMostrar) {
                dadosParaGrafico.push({
                    nome: linha.dataset.nome,
                    nivel_requerido: parseInt(linha.dataset.requerido, 10),
                    nivel_atual: parseInt(linha.dataset.atual, 10)
                });
            }
            
            if (statusTexto && statusTexto !== 'N/A') {
                totalCompetenciasAvaliadas++;
                if (statusTexto === filtroStatus) {
                    countStatusFiltrado++;
                }
                if (statusTexto === 'A Desenvolver') {
                    countADesenvolverPadrao++;
                }
            }
        });
    
        if (filtroStatus === 'todos') {
            infoAderenciaLabel.textContent = 'A Desenvolver:';
            const percentual = totalCompetenciasAvaliadas > 0 ? Math.round((countADesenvolverPadrao / totalCompetenciasAvaliadas) * 100) : 0;
            infoAderenciaPercentual.textContent = percentual;
        } else {
            const textoLabel = statusFilterSelect.options[statusFilterSelect.selectedIndex].text;
            infoAderenciaLabel.textContent = `${textoLabel}:`;
            const percentual = totalCompetenciasAvaliadas > 0 ? Math.round((countStatusFiltrado / totalCompetenciasAvaliadas) * 100) : 0;
            infoAderenciaPercentual.textContent = percentual;
        }
    
        criarOuAtualizarGraficoRadar(dadosParaGrafico);
    }

    // Função corrigida com bloco 'finally' para garantir que a interface não trave
    async function renderizarRelatorioColaborador() {
        const nomeColaborador = colaboradorRelatorioSelect.value;
        const tipoCompetencia = relatorioTipoCompetenciaSelect ? relatorioTipoCompetenciaSelect.value : "";
        const dataDe = relatorioDataDeInput ? relatorioDataDeInput.value : "";
        const dataAte = relatorioDataAteInput ? relatorioDataAteInput.value : "";

        if (infoColaboradorSelecionadoDiv) infoColaboradorSelecionadoDiv.style.display = 'none';
        if (conteudoRelatorioDinamico) conteudoRelatorioDinamico.style.display = 'none';
        if (mensagemRelatorioVazio) mensagemRelatorioVazio.style.display = 'block';
        if (infoNomeColab) infoNomeColab.textContent = 'N/A';
        if (infoCargoColab) infoCargoColab.textContent = 'N/A';
        if (infoDeptoColab) infoDeptoColab.textContent = 'N/A';
        if (infoTempoEmpresaColab) infoTempoEmpresaColab.textContent = 'N/A';
        if (infoAderenciaPercentual) infoAderenciaPercentual.textContent = '0';
        if (infoAderenciaLabel) infoAderenciaLabel.textContent = 'A Desenvolver:';
        if (meuRadarChart) { meuRadarChart.destroy(); meuRadarChart = null; }
        if (tabelaRelatorioCompetenciasBody) tabelaRelatorioCompetenciasBody.innerHTML = '';
        if (statusFilterSelect) {
            statusFilterSelect.disabled = true;
            statusFilterSelect.value = 'todos';
        }

        if (!nomeColaborador) {
            if (mensagemRelatorioVazio) mensagemRelatorioVazio.textContent = 'Selecione um colaborador e aplique os filtros para visualizar o relatório.';
            return;
        }

        if (mensagemRelatorioVazio) mensagemRelatorioVazio.textContent = 'Carregando relatório...';

        try {
            const params = new URLSearchParams();
            if (tipoCompetencia) params.append('tipo_competencia', tipoCompetencia);
            if (dataDe) params.append('data_de', dataDe);
            if (dataAte) params.append('data_ate', dataAte);
            let apiUrl = `/api/relatorio_competencias/${encodeURIComponent(nomeColaborador)}`;
            if (params.toString()) apiUrl += `?${params.toString()}`;
            
            const response = await fetch(apiUrl);
            if (!response.ok) {
                let erroMsg = `Erro HTTP: ${response.status}`;
                try { const erroData = await response.json(); erroMsg = erroData.erro || erroMsg;} catch(e) {erroMsg = `${erroMsg} - ${response.statusText}`}
                throw new Error(erroMsg);
            }
            const dadosRelatorio = await response.json();
            if (dadosRelatorio.erro) throw new Error(dadosRelatorio.erro);
            if (!dadosRelatorio || typeof dadosRelatorio.competencias_detalhadas === 'undefined') throw new Error("Dados do relatório inválidos.");

            if (infoNomeColab) infoNomeColab.textContent = dadosRelatorio.colaborador || 'N/A';
            if (infoCargoColab) infoCargoColab.textContent = dadosRelatorio.cargo || 'N/A';
            if (infoDeptoColab) infoDeptoColab.textContent = dadosRelatorio.departamento || 'N/A';
            if (infoTempoEmpresaColab) infoTempoEmpresaColab.textContent = calcularTempoDeEmpresa(dadosRelatorio.data_admissao);
            
            const competenciasDetalhadas = dadosRelatorio.competencias_detalhadas || [];
            let competenciasADesenvolverCount = 0;
            let totalCompetenciasConsideradas = 0;
            competenciasDetalhadas.forEach(c => {
                if (c.nivel_atual !== null && c.nivel_requerido !== null) {
                    totalCompetenciasConsideradas++;
                    if (Number(c.nivel_atual) < Number(c.nivel_requerido)) competenciasADesenvolverCount++;
                }
            });
            let percentualADesenvolver = totalCompetenciasConsideradas > 0 ? Math.round((competenciasADesenvolverCount / totalCompetenciasConsideradas) * 100) : 0;
            if (infoAderenciaPercentual) infoAderenciaPercentual.textContent = percentualADesenvolver;
            if (infoColaboradorSelecionadoDiv) infoColaboradorSelecionadoDiv.style.display = 'flex';

            if (competenciasDetalhadas.length === 0) {
                if (mensagemRelatorioVazio) mensagemRelatorioVazio.textContent = 'Nenhuma competência detalhada encontrada com os filtros aplicados.';
                if (conteudoRelatorioDinamico) conteudoRelatorioDinamico.style.display = 'none';
                if (mensagemRelatorioVazio) mensagemRelatorioVazio.style.display = 'block';
                return;
            }

            if (mensagemRelatorioVazio) mensagemRelatorioVazio.style.display = 'none';
            if (conteudoRelatorioDinamico) conteudoRelatorioDinamico.style.display = 'block';

            criarOuAtualizarGraficoRadar(competenciasDetalhadas);

            if (tabelaRelatorioCompetenciasBody) {
                if (containerTabelaRelatorio) containerTabelaRelatorio.style.display = 'block';
                competenciasDetalhadas.forEach(c => {
                    const row = tabelaRelatorioCompetenciasBody.insertRow();
                    row.dataset.nome = c.nome || '';
                    row.dataset.requerido = c.nivel_requerido !== null ? c.nivel_requerido : '0';
                    row.dataset.atual = c.nivel_atual !== null ? c.nivel_atual : '0';
                    row.dataset.status = c.status_gap || 'N/A';
                    
                    row.insertCell().textContent = c.nome || '';
                    row.insertCell().textContent = c.tipo || '';
                    row.insertCell().textContent = c.nivel_requerido !== null ? c.nivel_requerido : 'N/A';
                    row.insertCell().textContent = c.nivel_atual !== null ? c.nivel_atual : 'N/A';
                    row.insertCell().textContent = c.gap !== null ? c.gap : 'N/A';
                    const cellStatus = row.insertCell(); 
                    cellStatus.textContent = c.status_gap || 'N/A';
                    cellStatus.className = getStatusGapClass(c.status_gap);
                });
            }
        } catch (error) {
            console.error(`relatorio_script.js: Falha ao renderizar relatório para ${nomeColaborador}:`, error);
            if (conteudoRelatorioDinamico) conteudoRelatorioDinamico.style.display = 'none';
            if (infoColaboradorSelecionadoDiv) infoColaboradorSelecionadoDiv.style.display = 'none';
            if (mensagemRelatorioVazio) {
                mensagemRelatorioVazio.textContent = `Erro ao carregar relatório: ${error.message || 'Serviço indisponível.'}`;
                mensagemRelatorioVazio.style.display = 'block';
            }
            if (typeof mostrarModalAlerta === "function") {
                 mostrarModalAlerta("Erro no Relatório", `Não foi possível carregar o relatório. Detalhe: ${error.message}`, 'alerta');
            } else {
                alert(`Não foi possível carregar o relatório. Detalhe: ${error.message}`);
            }
        } finally {
            if (statusFilterSelect && tabelaRelatorioCompetenciasBody) {
                 statusFilterSelect.disabled = (tabelaRelatorioCompetenciasBody.rows.length === 0);
            }
        }
    }

    async function exportarRelatorioParaPDF() {
        console.log("Função exportarRelatorioParaPDF chamada!");

        if (typeof window.jspdf === 'undefined' || typeof window.jspdf.jsPDF === 'undefined') {
            mostrarModalAlerta("Erro de Exportação", "A biblioteca principal PDF (jsPDF) não está carregada.", "alerta");
            return;
        }
        const autoTableDisponivel = (typeof window.jspdf.jsPDF.prototype.autoTable === 'function') || (window.jspdf.jsPDF.API && typeof window.jspdf.jsPDF.API.autoTable === 'function') || (window.jspdf.jsPDF.autoTable && typeof window.jspdf.jsPDF.autoTable === 'function');

        const nomeColaborador = colaboradorRelatorioSelect.value;
        if (!nomeColaborador) {
            mostrarModalAlerta("Exportar PDF", "Selecione um colaborador para exportar o relatório.", "alerta");
            return;
        }
        const temConteudoGrafico = meuRadarChart && meuRadarChart.canvas && (!conteudoRelatorioDinamico || conteudoRelatorioDinamico.style.display !== 'none');
        const temConteudoTabela = tabelaRelatorioCompetenciasBody && tabelaRelatorioCompetenciasBody.rows.length > 0 && (!conteudoRelatorioDinamico || conteudoRelatorioDinamico.style.display !== 'none');

        if (!temConteudoGrafico && !temConteudoTabela) {
             mostrarModalAlerta("Exportar PDF", "Não há dados de relatório carregados para exportar.", "alerta");
            return;
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
        const dataAtualFormatada = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
        let yPosicao = 40;

        doc.setFontSize(18);
        doc.text("Relatório Individual de Competências", doc.internal.pageSize.getWidth() / 2, yPosicao, { align: 'center' });
        yPosicao += 20;

        const tipoCompFiltro = relatorioTipoCompetenciaSelect ? relatorioTipoCompetenciaSelect.value : '';
        const dataDeFiltro = relatorioDataDeInput ? relatorioDataDeInput.value : '';
        const dataAteFiltro = relatorioDataAteInput ? relatorioDataAteInput.value : '';

        let yPosicaoFiltros = yPosicao + 10;
        doc.setFontSize(9); doc.setFont(undefined, 'bold');
        doc.text("Filtros Aplicados:", 40, yPosicaoFiltros); 
        yPosicaoFiltros += 12;
        doc.setFont(undefined, 'normal'); doc.setFontSize(8);

        let algumFiltroAdicional = false;
        if (tipoCompFiltro) {
            doc.text(`- Tipo de Competência: ${tipoCompFiltro}`, 50, yPosicaoFiltros); yPosicaoFiltros += 10;
            algumFiltroAdicional = true;
        }
        if (dataDeFiltro) {
            doc.text(`- Período De: ${new Date(dataDeFiltro + 'T00:00:00').toLocaleDateString('pt-BR')}`, 50, yPosicaoFiltros); yPosicaoFiltros += 10;
            algumFiltroAdicional = true;
        }
        if (dataAteFiltro) {
            doc.text(`- Período Até: ${new Date(dataAteFiltro + 'T00:00:00').toLocaleDateString('pt-BR')}`, 50, yPosicaoFiltros); yPosicaoFiltros += 10;
            algumFiltroAdicional = true;
        }
        if (!algumFiltroAdicional) {
            doc.text("- Nenhum filtro adicional aplicado.", 50, yPosicaoFiltros); yPosicaoFiltros += 10;
        }
        yPosicao = yPosicaoFiltros + 5;


        const colabNome = infoNomeColab ? infoNomeColab.textContent : 'N/A';
        const colabCargo = infoCargoColab ? infoCargoColab.textContent : 'N/A';
        const colabDepto = infoDeptoColab ? infoDeptoColab.textContent : 'N/A';
        const colabTempoEmpresa = infoTempoEmpresaColab ? infoTempoEmpresaColab.textContent : 'N/A';
        const colabAderenciaLabel = infoAderenciaLabel ? infoAderenciaLabel.textContent : 'A Desenvolver:';
        const colabAderenciaValor = infoAderenciaPercentual ? infoAderenciaPercentual.textContent + '%' : '0%';

        const infoColaboradorBody = [
            ['Colaborador:', colabNome],
            ['Cargo:', colabCargo],
            ['Departamento:', colabDepto],
            ['Tempo de Empresa:', colabTempoEmpresa],
            [colabAderenciaLabel, colabAderenciaValor]
        ];

        doc.autoTable({
            body: infoColaboradorBody,
            startY: yPosicao,
            theme: 'plain',
            styles: { fontSize: 9, cellPadding: 3 },
            columnStyles: {
                0: { fontStyle: 'bold', cellWidth: 100 },
                1: { cellWidth: 'auto' }
            },
            tableWidth: 'wrap',
            margin: { left: 40 }
        });
        yPosicao = doc.lastAutoTable.finalY + 20;


        if (temConteudoGrafico) {
            if (yPosicao + 200 > doc.internal.pageSize.getHeight() - 40) {
                 doc.addPage(); yPosicao = 40;
            }
            doc.setFontSize(12); doc.setFont(undefined, 'bold');
            doc.text("Gráfico de Competências:", 40, yPosicao); yPosicao += 15;
            try {
                const imgData = meuRadarChart.toBase64Image('image/png', 1.0);
                const imgProps = doc.getImageProperties(imgData);
                const pdfLarguraPagina = doc.internal.pageSize.getWidth();
                const margemHorizontalPDF = 80;
                const pdfLarguraDisponivel = pdfLarguraPagina - margemHorizontalPDF;
                let imgWidth = imgProps.width; let imgHeight = imgProps.height;
                const ratio = imgWidth / imgHeight;
                if (imgWidth > pdfLarguraDisponivel) { imgWidth = pdfLarguraDisponivel; imgHeight = imgWidth / ratio; }
                const alturaDisponivelParaGrafico = doc.internal.pageSize.getHeight() - yPosicao - 40;
                if (imgHeight > alturaDisponivelParaGrafico) { imgHeight = alturaDisponivelParaGrafico; imgWidth = imgHeight * ratio; }
                const x = (pdfLarguraPagina - imgWidth) / 2;
                doc.addImage(imgData, 'PNG', x, yPosicao, imgWidth, imgHeight);
                yPosicao += imgHeight + 20;
            } catch(e) {
                console.error("Erro ao adicionar gráfico ao PDF:", e);
                doc.setFont(undefined, 'italic'); doc.text("Erro ao renderizar o gráfico.", 40, yPosicao); yPosicao += 15;
                doc.setFont(undefined, 'normal');
            }
        }

        if (temConteudoTabela && autoTableDisponivel) {
            if (yPosicao + 50 > doc.internal.pageSize.getHeight() - 60) {
                 doc.addPage(); yPosicao = 40;
            }
            doc.setFontSize(12); doc.setFont(undefined, 'bold');
            doc.text("Detalhamento das Competências:", 40, yPosicao); yPosicao += 15;

            const colunasTabelaPDF = ["Competência", "Tipo", "Req.", "Atual", "Gap", "Status"];
            const linhasTabelaPDF = [];
            for (let i = 0; i < tabelaRelatorioCompetenciasBody.rows.length; i++) {
                const row = tabelaRelatorioCompetenciasBody.rows[i];
                if (row.style.display !== 'none') {
                    linhasTabelaPDF.push(Array.from(row.cells).map(cell => cell.textContent));
                }
            }
            doc.autoTable({
                head: [colunasTabelaPDF],
                body: linhasTabelaPDF,
                startY: yPosicao,
                theme: 'striped',
                headStyles: { fillColor: [240, 203, 78], textColor: [33, 37, 41], fontStyle: 'bold', fontSize: 9 },
                styles: { fontSize: 8, cellPadding: 2, overflow: 'linebreak' },
                columnStyles: {
                    0: { cellWidth: 'auto' }, 
                    1: { cellWidth: 70 },    
                    2: { cellWidth: 30, halign: 'center' }, 
                    3: { cellWidth: 30, halign: 'center' }, 
                    4: { cellWidth: 30, halign: 'center' }, 
                    5: { cellWidth: 90, overflow: 'ellipsize' }
                }
            });
        } else if (temConteudoTabela && !autoTableDisponivel) {
            if (yPosicao + 20 > doc.internal.pageSize.getHeight() - 40) { doc.addPage(); yPosicao = 40; }
            doc.setFontSize(10); doc.setFont(undefined, 'italic');
            doc.text("Tabela não incluída (plugin AutoTable não carregado).", 40, yPosicao);
        }

        const pageCount = doc.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            const finalYRodape = doc.internal.pageSize.getHeight() - 20;
            doc.text(`Exportado em: ${dataAtualFormatada}`, 40, finalYRodape);
            doc.text('Página ' + String(i) + ' de ' + String(pageCount), doc.internal.pageSize.getWidth() - 40, finalYRodape, { align: 'right' });
        }
        const nomeArquivo = `relatorio_competencias_${nomeColaborador.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0,10)}.pdf`;
        doc.save(nomeArquivo);
        mostrarModalAlerta("Exportação Concluída", `O PDF para "${nomeColaborador}" foi gerado e o download deve iniciar em breve.`, 'alerta');
    }

    // ---------------- EVENT LISTENERS ---------------- //
    if (colaboradorRelatorioSelect) {
        colaboradorRelatorioSelect.addEventListener('change', function() {
            if (!this.value) {
                renderizarRelatorioColaborador();
            }
        });
    }
    if (btnAplicarFiltrosRelatorio) {
        btnAplicarFiltrosRelatorio.addEventListener('click', renderizarRelatorioColaborador);
    }
    if (statusFilterSelect) {
        statusFilterSelect.addEventListener('change', filtrarTabelaEAtualizarGrafico);
    }

    if (modalAlertaBtnConfirmar) {
        modalAlertaBtnConfirmar.addEventListener('click', () => {
            if (typeof callbackConfirmacaoAtualAlerta === 'function') {
                callbackConfirmacaoAtualAlerta();
            }
            if(bsModalAlerta) bsModalAlerta.hide();
        });
    }
    if (btnExportarRelatorioPDF) {
        btnExportarRelatorioPDF.addEventListener('click', exportarRelatorioParaPDF);
    }

    // ---------------- CARREGAMENTO INICIAL ---------------- //
    function checarElementosRelatorio() {
        const elementosChave = [
            colaboradorRelatorioSelect, relatorioTipoCompetenciaSelect, relatorioDataDeInput, relatorioDataAteInput, btnAplicarFiltrosRelatorio,
            infoColaboradorSelecionadoDiv, radarChartCanvas,
            tabelaRelatorioCompetenciasBody, containerGraficoRadar, containerTabelaRelatorio,
            mensagemRelatorioVazio, conteudoRelatorioDinamico, btnExportarRelatorioPDF, modalAlertaEl,
            infoNomeColab, infoCargoColab, infoDeptoColab, infoTempoEmpresaColab, infoAderenciaPercentual, infoAderenciaLabel
        ];
        const nomesVariaveis = [ 
            'colaboradorRelatorioSelect', 'relatorioTipoCompetenciaSelect', 'relatorioDataDeInput', 'relatorioDataAteInput', 'btnAplicarFiltrosRelatorio',
            'infoColaboradorSelecionadoDiv', 'radarChartCanvas',
            'tabelaRelatorioCompetenciasBody', 'containerGraficoRadar', 'containerTabelaRelatorio',
            'mensagemRelatorioVazio', 'conteudoRelatorioDinamico', 'btnExportarRelatorioPDF', 'modalAlertaEl',
            'infoNomeColab', 'infoCargoColab', 'infoDeptoColab', 'infoTempoEmpresaColab', 'infoAderenciaPercentual', 'infoAderenciaLabel'
        ];

        let todosOk = true;
        elementosChave.forEach((el, index) => {
            if (!el) {
                console.error(`relatorio_script.js: Elemento essencial do relatório não encontrado: ${nomesVariaveis[index]}. Verifique o ID no HTML.`);
                todosOk = false;
            }
        });
        return todosOk;
    }

    async function inicializarPaginaRelatorio() {
        if (!document.getElementById('colaborador-relatorio-select') || !document.getElementById('radarChart')) {
            console.log("relatorio_script.js: Elementos chave não indicam ser a página de Relatório Individual. Inicialização pulada.");
            return;
        }
        console.log("relatorio_script.js: Página de Relatório Individual detectada. Iniciando funções principais.");

        if (!checarElementosRelatorio()) {
            console.error("relatorio_script.js: Nem todos os elementos essenciais foram encontrados na inicialização. A página pode não funcionar corretamente.");
            if(mensagemRelatorioVazio) {
                mensagemRelatorioVazio.textContent = "Erro crítico na configuração da página. Alguns elementos HTML não foram encontrados.";
                mensagemRelatorioVazio.style.display = 'block';
            }
            return;
        }
        
        if (infoNomeColab) infoNomeColab.textContent = 'N/A';
        if (infoCargoColab) infoCargoColab.textContent = 'N/A';
        if (infoDeptoColab) infoDeptoColab.textContent = 'N/A';
        if (infoTempoEmpresaColab) infoTempoEmpresaColab.textContent = 'N/A';
        if (infoAderenciaPercentual) infoAderenciaPercentual.textContent = '0';
        if (infoAderenciaLabel) infoAderenciaLabel.textContent = 'A Desenvolver:';


        await carregarColaboradoresParaRelatorio();
        await carregarTiposCompetenciaParaRelatorio();
        
        if (mensagemRelatorioVazio) {
            mensagemRelatorioVazio.textContent = 'Selecione um colaborador e aplique os filtros para visualizar o relatório.';
            mensagemRelatorioVazio.style.display = 'block';
        }
        if (conteudoRelatorioDinamico) conteudoRelatorioDinamico.style.display = 'none';
        if (infoColaboradorSelecionadoDiv) infoColaboradorSelecionadoDiv.style.display = 'none';
    }

    inicializarPaginaRelatorio();
});