document.addEventListener('DOMContentLoaded', function() {
    // --- Variáveis de escopo do módulo ---
    let listaCompletaCompetencias = [];
    let dadosFiltradosAtualmente = [];
    let inputArquivoImportar = null; // Mantido caso haja outra funcionalidade de importação de arquivo no futuro

    // --- Seletores de Elementos do DOM ---
    const cargoSelect = document.getElementById('cargo-select');
    const colaboradorSelect = document.getElementById('colaborador-select');
    const departamentoSelect = document.getElementById('departamento-select');
    const gestorSelect = document.getElementById('gestor-select'); 
    const btnExportarPDF = document.getElementById('btn-export-pdf');
    const btnImportar = document.getElementById('btn-importar'); // Botão para executar criar_banco.py

    const filtroDataDe = document.getElementById('filtro-data-de'); 
    const filtroDataAte = document.getElementById('filtro-data-ate'); 
    const btnBuscarFiltros = document.getElementById('btn-buscar-filtros');
    const btnLimparFiltrosTodos = document.getElementById('btn-limpar-filtros-todos'); // Botão Limpar Filtros

    const tabelaCompetenciasBody = document.querySelector('#tabela-competencias tbody');
    const mensagemGeralTabela = document.getElementById('mensagem-geral-tabela');
    const totalRegistrosTabela = document.getElementById('total-registros-tabela');
    
    const modalFormularioEl = document.getElementById('modalFormulario');
    const formNovaCompetencia = document.getElementById('form-nova-competencia');
    const mensagemStatusFormulario = document.getElementById('mensagem-status-formulario');
    const registroIdInput = document.getElementById('registro-id'); 
    const formTituloModal = document.getElementById('form-titulo-modal');
    const btnSalvarFormulario = document.getElementById('btn-salvar-formulario');
    // const btnAbrirModalNovoRegistro = document.getElementById('btn-abrir-modal-novo-registro'); // Botão removido do HTML

    const modalAlertaEl = document.getElementById('modalAlerta');
    const modalAlertaTitulo = document.getElementById('modal-alerta-titulo');
    const modalAlertaMensagem = document.getElementById('modal-alerta-mensagem');
    const modalAlertaBtnOk = document.getElementById('modal-alerta-btn-ok');
    const modalAlertaBtnConfirmar = document.getElementById('modal-alerta-btn-confirmar');
    const modalAlertaBtnCancelar = document.getElementById('modal-alerta-btn-cancelar');

    const modalHistoricoColaboradorEl = document.getElementById('modalHistoricoColaborador');
    const corpoModalHistoricoColaborador = document.getElementById('corpoModalHistoricoColaborador');
    const modalHistoricoColaboradorLabel = document.getElementById('modalHistoricoColaboradorLabel');
    const btnExportarHistoricoColaborador = document.getElementById('btn-exportar-historico-colaborador');

    let callbackConfirmacaoAtual = null;

    let bsModalFormulario = null;
    if (modalFormularioEl) {
        bsModalFormulario = new bootstrap.Modal(modalFormularioEl);
    }
    let bsModalAlerta = null;
    if (modalAlertaEl) {
        bsModalAlerta = new bootstrap.Modal(modalAlertaEl);
    }
    let bsModalHistoricoColaborador = null;
    if (modalHistoricoColaboradorEl) {
        bsModalHistoricoColaborador = new bootstrap.Modal(modalHistoricoColaboradorEl);
    }

    function abrirModalBootstrap(bsModalInstance) {
        if (bsModalInstance) {
            bsModalInstance.show();
            document.body.classList.add('modal-aberto');
        }
    }

    function fecharModalBootstrap(bsModalInstance) {
        if (bsModalInstance) {
            bsModalInstance.hide();
        }
    }
    
    if (modalFormularioEl) {
        modalFormularioEl.addEventListener('hidden.bs.modal', function () {
            resetarFormulario();
            document.body.classList.remove('modal-aberto');
        });
    }
    if (modalAlertaEl) {
        modalAlertaEl.addEventListener('hidden.bs.modal', function () {
            callbackConfirmacaoAtual = null;
            document.body.classList.remove('modal-aberto');
        });
    }
    if (modalHistoricoColaboradorEl) {
        modalHistoricoColaboradorEl.addEventListener('hidden.bs.modal', function() {
            if (corpoModalHistoricoColaborador) {
                corpoModalHistoricoColaborador.innerHTML = '<p class="text-center my-3"><i class="fas fa-spinner fa-spin me-2"></i>Carregando histórico...</p>';
            }
            if (btnExportarHistoricoColaborador && btnExportarHistoricoColaborador.currentData) {
                btnExportarHistoricoColaborador.currentData = null; 
                btnExportarHistoricoColaborador.removeEventListener('click', exportarHistoricoHandler);
            }
            document.body.classList.remove('modal-aberto');
        });
    }

    function mostrarModalAlerta(titulo, mensagem, tipo = 'alerta', callbackConfirm = null) {
        if (!bsModalAlerta || !modalAlertaTitulo || !modalAlertaMensagem || !modalAlertaBtnOk || !modalAlertaBtnConfirmar || !modalAlertaBtnCancelar) {
            alert(mensagem); 
            if (tipo === 'confirmacao' && typeof callbackConfirm === 'function') { 
                if (confirm(mensagem)) callbackConfirm(); 
            }
            return;
        }
        modalAlertaTitulo.textContent = titulo;
        modalAlertaMensagem.innerHTML = mensagem; 
        callbackConfirmacaoAtual = callbackConfirm;

        modalAlertaBtnOk.style.display = (tipo !== 'confirmacao' ? 'inline-block' : 'none');
        modalAlertaBtnConfirmar.style.display = (tipo === 'confirmacao' ? 'inline-block' : 'none');
        modalAlertaBtnCancelar.style.display = (tipo === 'confirmacao' ? 'inline-block' : 'none');
        
        abrirModalBootstrap(bsModalAlerta);
    }

    function popularDropdown(selectElement, opcoes, placeholderTexto) {
        if (selectElement) {
            const valorAtual = selectElement.value; 
            selectElement.innerHTML = `<option value="">${placeholderTexto}</option>`;
            opcoes.forEach(opcao => {
                const optionEl = document.createElement('option');
                optionEl.value = opcao;
                optionEl.textContent = opcao;
                selectElement.appendChild(optionEl);
            });
            if (opcoes.includes(valorAtual)) {
                selectElement.value = valorAtual;
            } else {
                selectElement.value = ""; // Garante que se o valor antigo não existe mais, reseta para o placeholder
            }
        }
    }

    function popularFiltros(dados) {
        if (!dados || !Array.isArray(dados)) return;

        const cargos = [...new Set(dados.map(item => item.cargo).filter(Boolean))].sort((a, b) => a.localeCompare(b));
        const colaboradores = [...new Set(dados.map(item => item.colaborador).filter(Boolean))].sort((a, b) => a.localeCompare(b));
        const departamentos = [...new Set(dados.map(item => item.departamento).filter(Boolean))].sort((a, b) => a.localeCompare(b));
        const gestores = [...new Set(dados.map(item => item.gestor).filter(Boolean))].sort((a, b) => a.localeCompare(b)); 

        if(cargoSelect) popularDropdown(cargoSelect, cargos, cargoSelect.options[0]?.text || "-- Todos os Cargos --");
        if(colaboradorSelect) popularDropdown(colaboradorSelect, colaboradores, colaboradorSelect.options[0]?.text || "-- Todos os Colaboradores --");
        if(departamentoSelect) popularDropdown(departamentoSelect, departamentos, departamentoSelect.options[0]?.text || "-- Todos os Departamentos --");
        if(gestorSelect) popularDropdown(gestorSelect, gestores, gestorSelect.options[0]?.text || "-- Todos os Gestores --"); 
    }

    function parseDataParaComparacao(dataStr) {
        if (!dataStr) return null;
        let dataObj = null;
        if (/^\d{4}-\d{2}-\d{2}$/.test(dataStr)) {
            dataObj = new Date(dataStr + "T00:00:00Z");
        } 
        else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(dataStr)) {
            const partes = dataStr.split('/');
            if (partes.length === 3) {
                dataObj = new Date(Date.UTC(parseInt(partes[2]), parseInt(partes[1]) - 1, parseInt(partes[0])));
            }
        } else {
            const timestamp = Date.parse(dataStr);
            if (!isNaN(timestamp)) {
                dataObj = new Date(timestamp);
                dataObj.setUTCHours(0, 0, 0, 0);
            }
        }
        
        if (dataObj && !isNaN(dataObj.getTime())) {
            return dataObj;
        }
        // console.warn("Formato de data não reconhecido ou data inválida em parseDataParaComparacao:", dataStr);
        return null;
    }

    function renderizarTabelaCompetencias() { 
        const cargoFiltro = cargoSelect ? cargoSelect.value : "";
        const colaboradorFiltro = colaboradorSelect ? colaboradorSelect.value : "";
        const departamentoFiltro = departamentoSelect ? departamentoSelect.value : "";
        const gestorFiltro = gestorSelect ? gestorSelect.value : ""; 
        const dataDeFiltroStr = filtroDataDe ? filtroDataDe.value : ""; 
        const dataAteFiltroStr = filtroDataAte ? filtroDataAte.value : ""; 

        const filtroDataDeObj = dataDeFiltroStr ? parseDataParaComparacao(dataDeFiltroStr) : null;
        let filtroDataAteObj = dataAteFiltroStr ? parseDataParaComparacao(dataAteFiltroStr) : null;
        if (filtroDataAteObj) {
            filtroDataAteObj.setUTCHours(23, 59, 59, 999); 
        }

        dadosFiltradosAtualmente = listaCompletaCompetencias.filter(item => {
            const matchCargo = !cargoFiltro || item.cargo === cargoFiltro;
            const matchColaborador = !colaboradorFiltro || item.colaborador === colaboradorFiltro;
            const matchDepartamento = !departamentoFiltro || item.departamento === departamentoFiltro;
            const matchGestor = !gestorFiltro || item.gestor === gestorFiltro; 

            let matchData = true;
            const dataItemStr = item.ciclo_avaliacao || item.CICLO_AVALIACAO || item.dataavaliacao; 

            if (dataItemStr && (filtroDataDeObj || filtroDataAteObj)) {
                const dataItemObj = parseDataParaComparacao(dataItemStr);
                if (!dataItemObj) { 
                    matchData = false; 
                } else {
                    if (filtroDataDeObj && dataItemObj < filtroDataDeObj) {
                        matchData = false;
                    }
                    if (matchData && filtroDataAteObj && dataItemObj > filtroDataAteObj) {
                        matchData = false;
                    }
                }
            } else if (filtroDataDeObj || filtroDataAteObj) { 
                matchData = false;
            }

            return matchCargo && matchColaborador && matchDepartamento && matchGestor && matchData; 
        });

        if (tabelaCompetenciasBody) tabelaCompetenciasBody.innerHTML = '';
        if (totalRegistrosTabela) totalRegistrosTabela.textContent = dadosFiltradosAtualmente.length;

        if (dadosFiltradosAtualmente.length > 0) {
            dadosFiltradosAtualmente.forEach(item => {
                const row = document.createElement('tr');
                const identificadorColaboradorParaHistorico = item.colaborador; 
                const nomeColaboradorParaModal = item.colaborador || "Colaborador";

                row.innerHTML = `
                    <td>${item.cargo || ''}</td>
                    <td>${item.colaborador || ''}</td>
                    <td>${item.competência || item.competencia || ''}</td> 
                    <td>${item.gestor || ''}</td>
                    <td>${item.filial || ''}</td>
                    <td>${item.departamento || ''}</td>
                    <td class="text-center">${(item.nívelatual !== null && item.nívelatual !== undefined) ? item.nívelatual : (item.nivelatual !== null && item.nivelatual !== undefined ? item.nivelatual : '')}</td>
                    <td class="text-center">${(item.nívelrequerido !== null && item.nívelrequerido !== undefined) ? item.nívelrequerido : (item.nivelrequerido !== null && item.nivelrequerido !== undefined ? item.nivelrequerido : '')}</td>
                    <td class="coluna-tipo-competencia">${item.tipodecompetência || item.tipodecompetencia || ''}</td>
                    <td>${item.ciclo_avaliacao || item.CICLO_AVALIACAO || item.dataavaliacao || ''}</td>
                    <td class="coluna-acoes text-center"></td>
                `;
                const cellAcoes = row.querySelector('.coluna-acoes');
                
                // --- Botão Editar Removido/Comentado ---
                /*
                const btnEditar = document.createElement('button');
                btnEditar.type = 'button';
                btnEditar.classList.add('btn-icon', 'me-2');
                btnEditar.title = 'Editar Registro';
                btnEditar.setAttribute('data-id', item.id); 
                btnEditar.innerHTML = '<i class="fas fa-pencil-alt icone-editar"></i>';
                btnEditar.addEventListener('click', () => configurarModalParaEdicao(item.id));
                cellAcoes.appendChild(btnEditar);
                */

                // --- Botão Excluir Removido/Comentado ---
                /*
                const btnExcluir = document.createElement('button');
                btnExcluir.type = 'button';
                btnExcluir.classList.add('btn-icon', 'me-2'); 
                btnExcluir.title = 'Excluir Registro';
                btnExcluir.setAttribute('data-id', item.id); 
                btnExcluir.innerHTML = '<i class="fas fa-trash-alt icone-excluir"></i>';
                btnExcluir.addEventListener('click', () => confirmarExclusao(item.id));
                cellAcoes.appendChild(btnExcluir);
                */

                const btnHistoricoColab = document.createElement('button');
                btnHistoricoColab.type = 'button';
                btnHistoricoColab.classList.add('btn-icon'); 
                btnHistoricoColab.title = 'Histórico do Colaborador';
                btnHistoricoColab.setAttribute('data-colaborador-id', identificadorColaboradorParaHistorico); 
                btnHistoricoColab.setAttribute('data-colaborador-nome', nomeColaboradorParaModal);
                btnHistoricoColab.innerHTML = '<i class="fas fa-history icone-historico"></i>';
                btnHistoricoColab.addEventListener('click', abrirModalHistoricoColaborador);
                cellAcoes.appendChild(btnHistoricoColab);
                
                if (tabelaCompetenciasBody) tabelaCompetenciasBody.appendChild(row);
            });
        } else {
            const colspan = document.querySelectorAll('#tabela-competencias thead th').length || 11; 
            if (tabelaCompetenciasBody) tabelaCompetenciasBody.innerHTML = `<tr><td colspan="${colspan}" class="text-center">Nenhuma competência encontrada para os filtros aplicados.</td></tr>`;
        }
    }
    
    function resetarFormulario() { 
        if(formNovaCompetencia) formNovaCompetencia.reset(); 
        if(registroIdInput) registroIdInput.value = '';     
        if(formTituloModal) formTituloModal.textContent = 'Cadastrar Novo Registro';
        if(btnSalvarFormulario) btnSalvarFormulario.textContent = 'Salvar';
        if(mensagemStatusFormulario) {
            mensagemStatusFormulario.textContent = '';
            mensagemStatusFormulario.className = 'mensagem alert';
        }
    }

    async function configurarModalParaEdicao(id) {
        if(formNovaCompetencia) formNovaCompetencia.reset(); 
        if(registroIdInput) registroIdInput.value = '';
        if(mensagemStatusFormulario) { mensagemStatusFormulario.textContent = ''; mensagemStatusFormulario.className = 'mensagem alert'; }

        try {
            const response = await fetch(`/api/competencia/${id}`); 
            if (!response.ok) { 
                const erroText = await response.text();
                let erroJson = {};
                try { erroJson = JSON.parse(erroText); } catch (e) { /* não é JSON */ }
                throw new Error(erroJson.erro || `Erro HTTP: ${response.status} - ${erroText}`); 
            }
            const registro = await response.json();
            
            document.getElementById('colaborador').value = registro.colaborador || '';
            document.getElementById('cargo').value = registro.cargo || '';
            document.getElementById('gestor').value = registro.gestor || ''; 
            document.getElementById('filial').value = registro.filial || ''; 
            document.getElementById('departamento').value = registro.departamento || '';
            document.getElementById('competencia').value = registro.competência || registro.competencia || '';
            document.getElementById('tipodecompetencia').value = registro.tipodecompetência || registro.tipodecompetencia || '';
            document.getElementById('nivelrequerido').value = (registro.nívelrequerido !== null && registro.nívelrequerido !== undefined) ? registro.nívelrequerido : (registro.nivelrequerido !== null && registro.nivelrequerido !== undefined ? registro.nivelrequerido : '');
            document.getElementById('nivelatual').value = (registro.nívelatual !== null && registro.nívelatual !== undefined) ? registro.nívelatual : (registro.nivelatual !== null && registro.nivelatual !== undefined ? registro.nivelatual : '');
            
            let valorDataAvaliacaoOriginal = registro.ciclo_avaliacao || registro.CICLO_AVALIACAO || registro.dataavaliacao || '';
            let valorFormatadoParaInputDate = '';
            if (valorDataAvaliacaoOriginal) {
                const dataObj = parseDataParaComparacao(valorDataAvaliacaoOriginal);
                if (dataObj) {
                    const ano = dataObj.getUTCFullYear();
                    const mes = (dataObj.getUTCMonth() + 1).toString().padStart(2, '0');
                    const dia = dataObj.getUTCDate().toString().padStart(2, '0');
                    valorFormatadoParaInputDate = `${ano}-${mes}-${dia}`;
                }
            }
            document.getElementById('dataavaliacao').value = valorFormatadoParaInputDate;
            
            if(registroIdInput) registroIdInput.value = id; 
            if(formTituloModal) formTituloModal.textContent = 'Editando Registro';
            if(btnSalvarFormulario) btnSalvarFormulario.textContent = 'Atualizar Registro';
            abrirModalBootstrap(bsModalFormulario);
        } catch (error) {
            // console.error('script.js: Falha ao buscar registro para edição:', error);
            mostrarModalAlerta("Erro", `Erro ao carregar dados para edição: ${error.message}`, 'alerta');
        }
    }

    function configurarModalParaNovo() { // Chamado se o botão "Novo Cadastro" fosse reativado
        resetarFormulario(); 
        abrirModalBootstrap(bsModalFormulario); 
    }
    
    function confirmarExclusao(id) { 
        mostrarModalAlerta("Confirmar Exclusão", "Tem certeza que deseja excluir este registro? Esta ação não pode ser desfeita.", "confirmacao", 
            async function() { 
                try {
                    const response = await fetch(`/api/competencia/${id}`, { method: 'DELETE' }); 
                    const resultado = await response.json();
                    if (response.ok) {
                        if (mensagemGeralTabela) {
                            mensagemGeralTabela.textContent = resultado.mensagem || "Registro excluído com sucesso!";
                            mensagemGeralTabela.className = 'mensagem alert alert-success';
                                setTimeout(() => { mensagemGeralTabela.textContent = ''; mensagemGeralTabela.className = 'mensagem alert';}, 3000);
                        }
                        await inicializarPaginaGerenciamento(); 
                    } else { 
                        mostrarModalAlerta("Erro na Exclusão", resultado.erro || `Erro ao excluir (${response.status}).`, 'alerta'); 
                    }
                } catch (error) { 
                    // console.error('script.js: Erro ao tentar excluir:', error);
                    mostrarModalAlerta("Erro de Comunicação", "Falha ao excluir o registro.", 'alerta'); 
                }
            }
        );
    }

    async function submeterFormularioCompetencia() {
        const idParaEditar = registroIdInput.value;
        const dadosFormulario = {
            colaborador: document.getElementById('colaborador').value.trim(), 
            cargo: document.getElementById('cargo').value.trim(),
            gestor: document.getElementById('gestor').value.trim(), 
            filial: document.getElementById('filial').value.trim(), 
            departamento: document.getElementById('departamento').value.trim(), 
            competencia: document.getElementById('competencia').value.trim(),
            tipodecompetencia: document.getElementById('tipodecompetencia').value.trim(),
            nivelrequerido: parseInt(document.getElementById('nivelrequerido').value) || null,
            nivelatual: parseInt(document.getElementById('nivelatual').value) || null,
            dataavaliacao: document.getElementById('dataavaliacao').value 
        };

        if(mensagemStatusFormulario) { mensagemStatusFormulario.textContent = ''; mensagemStatusFormulario.className = 'mensagem alert'; }
        
        let url = '/api/competencia'; 
        let method = 'POST';
        if (idParaEditar) { 
            url = `/api/competencia/${idParaEditar}`; 
            method = 'PUT'; 
        }

        try {
            const response = await fetch(url, { 
                method: method, 
                headers: { 'Content-Type': 'application/json' }, 
                body: JSON.stringify(dadosFormulario) 
            });
            const resultado = await response.json(); 
            
            if (response.ok) {
                fecharModalBootstrap(bsModalFormulario); 
                if (mensagemGeralTabela) {
                    mensagemGeralTabela.textContent = resultado.mensagem || (idParaEditar ? 'Registro atualizado com sucesso!' : 'Registro salvo com sucesso!');
                    mensagemGeralTabela.className = 'mensagem alert alert-success';
                    setTimeout(() => { mensagemGeralTabela.textContent = ''; mensagemGeralTabela.className = 'mensagem alert';}, 3000);
                } else {
                    mostrarModalAlerta("Sucesso!", resultado.mensagem || (idParaEditar ? 'Registro atualizado!' : 'Registro salvo!'), 'alerta');
                }
                await inicializarPaginaGerenciamento(); 
            } else {
                if(mensagemStatusFormulario) { 
                    mensagemStatusFormulario.textContent = resultado.erro || `Erro: ${response.statusText} (${response.status})`; 
                    mensagemStatusFormulario.className = 'mensagem alert alert-danger';
                } else { 
                    mostrarModalAlerta("Erro ao Salvar", resultado.erro || `Erro: ${response.statusText} (${response.status})`, 'alerta');
                }
            }
        } catch (error) { 
            // console.error('script.js: Erro no submit do formulário:', error);
            if(mensagemStatusFormulario) { 
                mensagemStatusFormulario.textContent = "Erro de comunicação ao tentar salvar."; 
                mensagemStatusFormulario.className = 'mensagem alert alert-danger';
            } else {
                mostrarModalAlerta("Erro de Comunicação", "Falha na comunicação ao tentar salvar.", 'alerta'); 
            }
        }
    }

    async function abrirModalHistoricoColaborador(event) {
        const targetButton = event.currentTarget;
        const colaboradorId = targetButton.getAttribute('data-colaborador-id'); 
        const colaboradorNome = targetButton.getAttribute('data-colaborador-nome') || "Colaborador";
        const dataDeFiltroPrincipal = filtroDataDe ? filtroDataDe.value : "";
        const dataAteFiltroPrincipal = filtroDataAte ? filtroDataAte.value : "";

        if (!colaboradorId) {
            mostrarModalAlerta("Erro", "Identificador do colaborador não encontrado para buscar histórico.", "alerta");
            return;
        }

        if (modalHistoricoColaboradorLabel) modalHistoricoColaboradorLabel.textContent = `Histórico de Competências - ${colaboradorNome}`;
        if (corpoModalHistoricoColaborador) corpoModalHistoricoColaborador.innerHTML = '<p class="text-center my-3"><i class="fas fa-spinner fa-spin me-2"></i>Carregando histórico...</p>';
        if (bsModalHistoricoColaborador) abrirModalBootstrap(bsModalHistoricoColaborador);

        try {
            let apiUrl = `/api/historico/colaborador/${encodeURIComponent(colaboradorId)}`;
            const queryParams = new URLSearchParams();
            if (dataDeFiltroPrincipal) queryParams.append('data_de', dataDeFiltroPrincipal);
            if (dataAteFiltroPrincipal) queryParams.append('data_ate', dataAteFiltroPrincipal);
            if (queryParams.toString()) apiUrl += `?${queryParams.toString()}`;
            
            const response = await fetch(apiUrl); 
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ erro: `Erro HTTP ${response.status}.` }));
                throw new Error(errorData.erro || `Erro ao buscar histórico: ${response.status}`);
            }
            const dadosHistorico = await response.json();
            renderizarHistoricoNoModal(dadosHistorico);
            
            if(btnExportarHistoricoColaborador) {
              btnExportarHistoricoColaborador.removeEventListener('click', exportarHistoricoHandler); 
              btnExportarHistoricoColaborador.currentData = dadosHistorico; 
              btnExportarHistoricoColaborador.addEventListener('click', exportarHistoricoHandler);
            }
        } catch (error) {
            // console.error("Erro ao carregar histórico do colaborador:", error);
            if (corpoModalHistoricoColaborador) corpoModalHistoricoColaborador.innerHTML = `<p class="text-center text-danger my-3">Falha ao carregar o histórico: ${error.message}</p>`;
            if(btnExportarHistoricoColaborador && btnExportarHistoricoColaborador.currentData) {
              btnExportarHistoricoColaborador.currentData = null;
            }
        }
    }

    function renderizarHistoricoNoModal(dados) {
        if (!corpoModalHistoricoColaborador) return;

        if (!dados || !dados.historicoCompetencias || dados.historicoCompetencias.length === 0) {
            corpoModalHistoricoColaborador.innerHTML = '<p class="text-center my-3">Nenhum histórico de competência encontrado para este colaborador (ou para o período filtrado).</p>';
            if(btnExportarHistoricoColaborador) btnExportarHistoricoColaborador.disabled = true;
            return;
        }
        if(btnExportarHistoricoColaborador) btnExportarHistoricoColaborador.disabled = false;

        let htmlConteudo = "";
        dados.historicoCompetencias.forEach(comp => {
            htmlConteudo += `<div class="mb-4"><h6 class="border-bottom pb-2 mb-2">${comp.nomeCompetencia || "Competência Desconhecida"}</h6>`;
            if (comp.avaliacoes && comp.avaliacoes.length > 0) {
                htmlConteudo += `<div class="table-responsive"><table class="table table-sm table-bordered table-striped" style="font-size: 0.75rem;"><thead class="table-light" style="font-size: 0.7rem;"><tr><th>Data Aval.</th><th class="text-center">Nív. Req.</th><th class="text-center">Nív. Atin.</th><th class="text-center">GAP</th><th>Evolução (vs. Ant.)</th></tr></thead><tbody>`;
                const avaliacoesOrdenadas = comp.avaliacoes.sort((a, b) => {
                    const dataA = parseDataParaComparacao(a.data), dataB = parseDataParaComparacao(b.data);
                    return (!dataA && !dataB) ? 0 : (!dataA ? 1 : (!dataB ? -1 : dataA - dataB));
                });
                avaliacoesOrdenadas.forEach((aval, index) => {
                    const dataAval = aval.data || 'N/D'; 
                    const nivelRequerido = (aval.requerido !== undefined && aval.requerido !== null) ? aval.requerido : 'N/A';
                    const nivelAtingido = (aval.atingido !== undefined && aval.atingido !== null) ? aval.atingido : 'N/A';
                    let gapCalculado = 'N/A';
                    if (typeof nivelAtingido === 'number' && typeof nivelRequerido === 'number') gapCalculado = nivelAtingido - nivelRequerido;
                    let statusEvolucao = "<span class='text-muted small'>N/A (Primeira)</span>";
                    if (index > 0) {
                        const nivelAtualNum = typeof nivelAtingido === 'number' ? nivelAtingido : -Infinity;
                        const nivelAnteriorDado = avaliacoesOrdenadas[index - 1].atingido;
                        const nivelAnteriorNum = (nivelAnteriorDado !== undefined && nivelAnteriorDado !== null && typeof nivelAnteriorDado === 'number') ? nivelAnteriorDado : -Infinity;
                        if (nivelAtualNum !== -Infinity && nivelAnteriorNum !== -Infinity) {
                            if (nivelAtualNum > nivelAnteriorNum) statusEvolucao = '<span class="text-success small"><i class="fas fa-arrow-up me-1"></i>Evoluiu</span>';
                            else if (nivelAtualNum < nivelAnteriorNum) statusEvolucao = '<span class="text-danger small"><i class="fas fa-arrow-down me-1"></i>Regrediu</span>';
                            else statusEvolucao = '<span class="text-muted small"><i class="fas fa-minus me-1"></i>Manteve</span>';
                        } else statusEvolucao = "<span class='text-muted small'>Dados insuf.</span>";
                    }
                    htmlConteudo += `<tr><td>${dataAval}</td><td class="text-center">${nivelRequerido}</td><td class="text-center">${nivelAtingido}</td><td class="text-center">${gapCalculado}</td><td>${statusEvolucao}</td></tr>`;
                });
                htmlConteudo += `</tbody></table></div>`;
            } else htmlConteudo += `<p class="text-muted small ms-1">Nenhuma avaliação registrada para esta competência (ou para o período filtrado).</p>`;
            htmlConteudo += `</div>`;
        });
        if (corpoModalHistoricoColaborador) corpoModalHistoricoColaborador.innerHTML = htmlConteudo;
    }
    
    function exportarHistoricoHandler(event) { 
        const dadosParaExportar = event.currentTarget.currentData;
        if (dadosParaExportar && dadosParaExportar.historicoCompetencias && dadosParaExportar.historicoCompetencias.length > 0) {
            exportarDadosHistoricoParaPDF(dadosParaExportar); 
        } else {
            mostrarModalAlerta("Exportar PDF", "Não há dados de histórico para exportar.", "alerta");
        }
    }

    function exportarDadosHistoricoParaPDF(dadosHistorico) {
        if (!window.jspdf || !window.jspdf.jsPDF) {
            mostrarModalAlerta("Erro", "Biblioteca jsPDF não carregada.", "alerta"); return;
        }
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
        const nomeColaborador = dadosHistorico.nomeColaborador || "Colaborador";
        const nomeArquivo = `Historico_Competencias_${nomeColaborador.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0,10)}.pdf`;
        doc.setFontSize(16); doc.text(`Histórico de Competências - ${nomeColaborador}`, doc.internal.pageSize.getWidth() / 2, 40, { align: 'center' });
        const dataDeFiltroPrincipal = filtroDataDe ? filtroDataDe.value : "", dataAteFiltroPrincipal = filtroDataAte ? filtroDataAte.value : "";
        let periodoFiltroTexto = "Período: Todas as datas";
        if (dataDeFiltroPrincipal && dataAteFiltroPrincipal) periodoFiltroTexto = `Período filtrado: ${dataDeFiltroPrincipal} a ${dataAteFiltroPrincipal}`;
        else if (dataDeFiltroPrincipal) periodoFiltroTexto = `Período filtrado: A partir de ${dataDeFiltroPrincipal}`;
        else if (dataAteFiltroPrincipal) periodoFiltroTexto = `Período filtrado: Até ${dataAteFiltroPrincipal}`;
        doc.setFontSize(10); doc.text(periodoFiltroTexto, doc.internal.pageSize.getWidth() / 2, 55, { align: 'center' });
        let startY = 80; 
        (dadosHistorico.historicoCompetencias || []).forEach(comp => {
            const avaliacoesOrdenadas = (comp.avaliacoes || []).sort((a,b) => (parseDataParaComparacao(a.data)||0) - (parseDataParaComparacao(b.data)||0) );
            const tableBody = avaliacoesOrdenadas.map((aval, index) => {
                const dataAval = aval.data || 'N/D';
                const req = (aval.requerido !== undefined && aval.requerido !== null) ? aval.requerido.toString() : 'N/A';
                const atin = (aval.atingido !== undefined && aval.atingido !== null) ? aval.atingido.toString() : 'N/A';
                let gap = 'N/A'; if (typeof aval.atingido === 'number' && typeof aval.requerido === 'number') gap = (aval.atingido - aval.requerido).toString();
                let evol = "N/A (Primeira)";
                if (index > 0) {
                    const atualN = typeof aval.atingido === 'number' ? aval.atingido : -Infinity;
                    const antDado = avaliacoesOrdenadas[index-1].atingido;
                    const antN = (antDado !== undefined && antDado !== null && typeof antDado === 'number') ? antDado : -Infinity;
                    if(atualN !== -Infinity && antN !== -Infinity) {
                        if (atualN > antN) evol = "Evoluiu"; else if (atualN < antN) evol = "Regrediu"; else evol = "Manteve";
                    } else evol = "Dados insuf.";
                }
                return [dataAval, req, atin, gap, evol];
            });
            if (tableBody.length > 0) {
                if (startY + 20 + 20 + (tableBody.length * 18) + 30 > doc.internal.pageSize.getHeight() - 40 && startY > 80) { doc.addPage(); startY = 40; doc.setFontSize(10); doc.text(`Histórico - ${nomeColaborador} (cont.)`, doc.internal.pageSize.getWidth() / 2, startY, { align: 'center' }); doc.text(periodoFiltroTexto, doc.internal.pageSize.getWidth() / 2, startY + 15, { align: 'center' }); startY += 30; }
                else if (startY > doc.internal.pageSize.getHeight() - 40 && startY <= 80 ) { doc.addPage(); startY = 40; }
                doc.setFontSize(12); doc.setFont(undefined, 'bold'); doc.text(comp.nomeCompetencia || "N/A", 40, startY); startY += 20;
                doc.autoTable({ head: [["Data Aval.", "Nív. Req.", "Nív. Atin.", "GAP", "Evolução"]], body: tableBody, startY: startY, theme: 'striped', headStyles: { fillColor: [60,70,80], textColor: 255, fontStyle: 'bold', fontSize: 9 }, styles: { fontSize: 8, cellPadding: 3, overflow: 'linebreak' }, columnStyles: { 0:{cellWidth:70}, 1:{cellWidth:60,halign:'center'}, 2:{cellWidth:60,halign:'center'}, 3:{cellWidth:40,halign:'center'}, 4:{cellWidth:'auto'} }, didDrawPage: data => { doc.setFontSize(8); doc.text("Página " + doc.internal.getNumberOfPages(), data.settings.margin.left, doc.internal.pageSize.getHeight() - 20); } });
                startY = doc.autoTable.previous.finalY + 20;
            } else { /* Lógica para competência sem avaliações */ startY += 10; }
            startY += 10;
        });
        if (doc.internal.getNumberOfPages() === 1 && startY <= 80) mostrarModalAlerta("Exportar PDF", "Sem dados de avaliações para o PDF.", "alerta");
        else doc.save(nomeArquivo);
    }
        
    function normalizarNomeColuna(nomeColunaOriginal) {
        if (typeof nomeColunaOriginal !== 'string' || nomeColunaOriginal.trim() === '') return 'coluna_vazia_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5);
        let nomeLimpo = nomeColunaOriginal.startsWith('\uFEFF') ? nomeColunaOriginal.substring(1) : nomeColunaOriginal;
        nomeLimpo = nomeLimpo.trim(); 
        let chaveDeBusca = nomeLimpo.toLowerCase().replace(/ç/g, 'c').normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/gi, '');
        const mapeamento = { 'matricula':'matricula', 'datadeadmissao':'datadeadmissao', 'dataadmissao':'datadeadmissao', 'dtadmissao':'datadeadmissao', 'colaborador':'colaborador', 'nome':'colaborador', 'cargo':'cargo', 'gestor':'gestor', 'lider':'gestor', 'filial':'filial', 'departamento':'departamento', 'depto':'departamento', 'area':'departamento', 'competencia':'competencia', 'competencias':'competencia', 'desccompetencia':'competencia', 'tipodecompetencia':'tipodecompetencia', 'tipocompetencia':'tipodecompetencia', 'tipodacompetencia':'tipodecompetencia', 'nivelrequerido':'nivelrequerido', 'nrequerido':'nivelrequerido', 'nr':'nivelrequerido', 'nivelatual':'nivelatual', 'natual':'nivelatual', 'na':'nivelatual', 'cicloavaliacao':'dataavaliacao', 'dataavaliacao':'dataavaliacao', 'dtavaliacao':'dataavaliacao' };
        if (mapeamento.hasOwnProperty(chaveDeBusca)) return mapeamento[chaveDeBusca];
        // console.warn(`AVISO: Mapeamento não encontrado para '${chaveDeBusca}' (de '${nomeLimpo}'). Usando '${chaveDeBusca}'.`);
        return chaveDeBusca; 
    }
        
    // A função processarArquivoImportacao (que lida com upload de arquivo pelo cliente)
    // foi removida do acionamento do botão 'btn-importar', mas pode ser mantida no script
    // se houver outra forma de chamá-la ou se for usada no futuro.
    // Por clareza, e como o botão 'btn-importar' agora tem outra função,
    // vou manter a função aqui, mas ela não está mais ligada ao botão principal 'Importar'.
    async function processarArquivoImportacao(event) { // Esta função NÃO é mais chamada pelo btn-importar principal
        const file = event.target.files[0];
        if (!file) return;
        event.target.value = null; 
        mostrarModalAlerta("Importação de Arquivo", "Processando arquivo...", "info"); 
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const data = e.target.result;
                let jsonDataRaw;
                if (file.name.toLowerCase().endsWith('.csv')) { 
                    if (typeof Papa === 'undefined') throw new Error("Biblioteca PapaParse não carregada.");
                    const csvData = Papa.parse(data, {header: false, skipEmptyLines: true}); 
                    if (csvData.errors.length > 0) throw new Error(`Erro no CSV: ${csvData.errors.map(err => err.message).join('; ')}`);
                    if (!csvData.data || csvData.data.length < 2) throw new Error("CSV vazio ou sem dados.");
                    jsonDataRaw = csvData.data;
                } else { 
                    if (typeof XLSX === 'undefined') throw new Error("Biblioteca XLSX não carregada.");
                    const workbook = XLSX.read(data, { type: 'binary', cellDates: true });
                    jsonDataRaw = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { header: 1, raw: false, dateNF: 'yyyy-mm-dd'}); 
                }
                if (jsonDataRaw.length < 2) throw new Error("Arquivo sem dados (cabeçalho + 1 linha).");
                const header = jsonDataRaw[0].map(h => h ? h.toString().trim() : '');
                const dadosParaImportar = [];
                for (let i = 1; i < jsonDataRaw.length; i++) {
                    if (jsonDataRaw[i].every(cell => !cell || cell.toString().trim() === '')) continue;
                    let rowData = {}, rowHasData = false; 
                    header.forEach((colName, index) => {
                        if (colName) { 
                            let key = normalizarNomeColuna(colName), value = jsonDataRaw[i][index];
                            if (value !== null && value !== undefined && value.toString().trim() !== '') {
                                rowHasData = true; 
                                if (key === 'dataavaliacao') { 
                                    const parsedDate = value instanceof Date ? new Date(Date.UTC(value.getFullYear(), value.getMonth(), value.getDate())) : parseDataParaComparacao(value.toString());
                                    value = parsedDate ? parsedDate.toISOString().split('T')[0] : value.toString().trim();
                                } else if (key === 'nivelrequerido' || key === 'nivelatual') {
                                    const numVal = parseInt(value); value = isNaN(numVal) ? null : numVal;
                                } else value = value.toString().trim();
                            } else value = null; 
                            rowData[key] = value;
                        }
                    });
                    if (rowHasData && rowData.colaborador && rowData.competencia) dadosParaImportar.push(rowData);
                    // else if (rowHasData) console.warn(`Linha ${i+1} ignorada por falta de dados essenciais.`, rowData); 
                }
                if (dadosParaImportar.length === 0) {
                    mostrarModalAlerta("Importação de Arquivo", "Nenhum dado válido para importar.", "alerta");
                    if (bsModalAlerta && modalAlertaTitulo.textContent.startsWith("Importação de Arquivo") && modalAlertaMensagem.textContent.startsWith("Processando")) fecharModalBootstrap(bsModalAlerta);
                    return;
                }
                // Endpoint para upload de arquivo (diferente do criar_banco.py)
                const response = await fetch('/api/competencias/importar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dadosParaImportar) });
                if (bsModalAlerta && modalAlertaTitulo.textContent.startsWith("Importação de Arquivo") && modalAlertaMensagem.textContent.startsWith("Processando")) { fecharModalBootstrap(bsModalAlerta); await new Promise(r => setTimeout(r, 200)); }
                const resultado = await response.json();
                if (response.ok || response.status === 207) { 
                    let msg = resultado.mensagem || `${dadosParaImportar.length} regs processados.`;
                    if (resultado.erros && resultado.erros.length > 0) {
                        let errosDet = resultado.erros.slice(0,5).map(err => `<p class="mb-1">${err}</p>`).join('') + (resultado.erros.length > 5 ? `<p>... e mais ${resultado.erros.length - 5} erros.</p>` : '');
                        mostrarModalAlerta("Importação de Arquivo Concluída com Alertas", `${msg}<br><br><strong>Erros:</strong><div class="text-start small mt-2">${errosDet}</div>`, "aviso");
                    } else mostrarModalAlerta("Importação de Arquivo Concluída", msg, resultado.alert_type || "sucesso");
                    await inicializarPaginaGerenciamento(); 
                } else mostrarModalAlerta("Erro de Importação de Arquivo", resultado.erro || "Falha ao importar.", "alerta");
            } catch (error) {
                // console.error("Erro ao processar importação de arquivo:", error);
                if (bsModalAlerta && modalAlertaTitulo.textContent.startsWith("Importação de Arquivo") && modalAlertaMensagem.textContent.startsWith("Processando")) { fecharModalBootstrap(bsModalAlerta); await new Promise(r => setTimeout(r, 200)); }
                mostrarModalAlerta("Erro de Importação de Arquivo", `Falha: ${error.message}`, "alerta");
            }
        };
        reader.onerror = (error) => mostrarModalAlerta("Erro de Importação de Arquivo", "Falha ao ler o arquivo.", "alerta");
        reader.readAsBinaryString(file);
    }
    
    function exportarParaPDF() { 
        if (!dadosFiltradosAtualmente || dadosFiltradosAtualmente.length === 0) {
            mostrarModalAlerta("Exportar PDF", "Não há dados para exportar.", "alerta"); return;
        }
        if (!window.jspdf || !window.jspdf.jsPDF) { 
            mostrarModalAlerta("Erro", "Biblioteca jsPDF não carregada.", "alerta"); return;
        }
        const { jsPDF } = window.jspdf; 
        const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
        const colunasPDF = ["Cargo", "Colaborador", "Competência", "Gestor", "Filial", "Departamento", "Nível Atual", "Nível Requerido", "Tipo", "Data Aval."];
        const linhasPDF = dadosFiltradosAtualmente.map(item => [
            item.cargo || '', item.colaborador || '', item.competência || item.competencia || '',
            item.gestor || '', item.filial || '', item.departamento || '',
            (item.nívelatual !== null && item.nívelatual !== undefined) ? item.nívelatual.toString() : ((item.nivelatual !== null && item.nivelatual !== undefined) ? item.nivelatual.toString() : ''),
            (item.nívelrequerido !== null && item.nívelrequerido !== undefined) ? item.nívelrequerido.toString() : ((item.nivelrequerido !== null && item.nivelrequerido !== undefined) ? item.nivelrequerido.toString() : ''),
            item.tipodecompetência || item.tipodecompetencia || '',
            item.ciclo_avaliacao || item.CICLO_AVALIACAO || item.dataavaliacao || ''
        ]);
        doc.setFontSize(16); doc.text("Matriz de Competências", doc.internal.pageSize.getWidth() / 2, 40, { align: 'center' });
        doc.autoTable({
            head: [colunasPDF], body: linhasPDF, startY: 60, theme: 'striped', 
            headStyles: { fillColor: [240, 203, 78], textColor: [33, 37, 41], fontStyle: 'bold' },
            styles: { fontSize: 7, cellPadding: 2, overflow: 'linebreak' },
            columnStyles: { 8: { cellWidth: 80 } }, // Ajuste a largura da coluna "Tipo" no PDF
            didDrawPage: data => { doc.setFontSize(8); doc.text("Página " + doc.internal.getNumberOfPages(), data.settings.margin.left, doc.internal.pageSize.getHeight() - 10); }
        });
        doc.save(`matriz_competencias_${new Date().toISOString().slice(0, 10)}.pdf`);
    }

    // --- EVENT LISTENERS ---
    /* Listener para btnAbrirModalNovoRegistro comentado pois o botão foi removido do HTML
    const btnAbrirModalNovoRegistro = document.getElementById('btn-abrir-modal-novo-registro');
    if (btnAbrirModalNovoRegistro) { 
        btnAbrirModalNovoRegistro.addEventListener('click', configurarModalParaNovo);
    }
    */
    if (modalAlertaBtnConfirmar) {
        modalAlertaBtnConfirmar.addEventListener('click', () => { 
            if (typeof callbackConfirmacaoAtual === 'function') callbackConfirmacaoAtual(); 
            fecharModalBootstrap(bsModalAlerta); 
        });
    }

    if (cargoSelect) cargoSelect.addEventListener('change', renderizarTabelaCompetencias);
    if (colaboradorSelect) colaboradorSelect.addEventListener('change', renderizarTabelaCompetencias);
    if (departamentoSelect) departamentoSelect.addEventListener('change', renderizarTabelaCompetencias);
    if (gestorSelect) gestorSelect.addEventListener('change', renderizarTabelaCompetencias);
    
    if (btnBuscarFiltros) {
        btnBuscarFiltros.addEventListener('click', renderizarTabelaCompetencias);
    }

    // NOVO: Event Listener para o botão Limpar Filtros
    if (btnLimparFiltrosTodos) {
        btnLimparFiltrosTodos.addEventListener('click', function() {
            if (gestorSelect) gestorSelect.value = "";
            if (departamentoSelect) departamentoSelect.value = "";
            if (cargoSelect) cargoSelect.value = "";
            if (colaboradorSelect) colaboradorSelect.value = "";
            if (filtroDataDe) filtroDataDe.value = "";
            if (filtroDataAte) filtroDataAte.value = "";

            if (typeof renderizarTabelaCompetencias === 'function') {
                renderizarTabelaCompetencias();
            }
            // console.log("Todos os filtros foram limpos.");
        });
    }

    if (btnExportarPDF) btnExportarPDF.addEventListener('click', exportarParaPDF);
    
    // Event Listener ATUALIZADO para o botão Importar (executa criar_banco.py via backend)
    if (btnImportar) {
        // Se havia um listener antigo para input de arquivo, ele é implicitamente substituído
        // ou você pode remover explicitamente se o ID do botão não mudou.
        // A lógica de criar input de arquivo foi removida desta função do btnImportar.
        
        btnImportar.addEventListener('click', async () => {
            mostrarModalAlerta(
                "Processando Importação via Servidor", 
                "Iniciando a criação/atualização do banco de dados a partir do arquivo CSV padrão definido no servidor.<br><br><strong>Atenção:</strong> A tabela de competências existente será substituída.<br><br>Isso pode levar alguns instantes...", 
                "info"
            );

            try {
                const response = await fetch('/executar-criar-banco', { // Endpoint Flask
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        // Adicionar headers CSRF aqui se o seu app Flask os utilizar
                    }
                });

                const resultado = await response.json(); 

                let mensagemFinal = `<strong>Resultado da Operação no Servidor:</strong><br>${resultado.mensagem || 'Status não informado pelo servidor.'}`;
                if (resultado.logs) {
                    mensagemFinal += `<br><br><strong>Logs Detalhados do Processo no Servidor:</strong>
                                      <pre style="max-height: 250px; overflow-y: auto; background-color: #f1f1f1; border: 1px solid #ccc; padding: 10px; text-align: left; font-size: 0.8em; white-space: pre-wrap; word-wrap: break-word;">${resultado.logs}</pre>`;
                }

                if (resultado.sucesso) {
                    mostrarModalAlerta("Importação via Servidor Concluída", mensagemFinal, "sucesso");
                    if (typeof inicializarPaginaGerenciamento === 'function') {
                        // console.log("Recarregando dados da página após importação bem-sucedida...");
                        await inicializarPaginaGerenciamento(); 
                    }
                } else {
                    mostrarModalAlerta("Falha na Importação via Servidor", mensagemFinal, "alerta");
                }

            } catch (error) {
                // console.error('Erro ao tentar executar a criação do banco via fetch:', error);
                mostrarModalAlerta(
                    "Erro de Comunicação com Servidor", 
                    `Não foi possível comunicar com o servidor para executar a importação.<br>Verifique o console do navegador (F12) para detalhes técnicos.<br>Erro: ${error.message}`, 
                    "alerta"
                );
            }
        });
    }
    
    if (formNovaCompetencia) {
        formNovaCompetencia.addEventListener('submit', function(event) { 
            event.preventDefault(); 
            submeterFormularioCompetencia();
        });
    }

    async function inicializarPaginaGerenciamento() {
        // console.log("script.js: Página de Gerenciamento - Inicializando dados, filtros e tabela.");
        try {
            const response = await fetch('/api/competencias'); 
            if (!response.ok) {
                let errorMsg = `Erro HTTP ao buscar competências: ${response.status}`;
                try { const errData = await response.json(); errorMsg = errData.erro || errorMsg; } catch(e){}
                throw new Error(errorMsg);
            }
            listaCompletaCompetencias = await response.json();
            if (!Array.isArray(listaCompletaCompetencias)) {
                // console.warn("API não retornou um array para listaCompletaCompetencias", listaCompletaCompetencias);
                listaCompletaCompetencias = []; 
            }
            dadosFiltradosAtualmente = [...listaCompletaCompetencias]; 

            popularFiltros(listaCompletaCompetencias); // Popula os dropdowns de filtro
            renderizarTabelaCompetencias(); // Renderiza a tabela com os dados (e filtros atuais, se houver)
        } catch (error) {
            // console.error('script.js: Erro fatal ao inicializar página de gerenciamento:', error);
            if (tabelaCompetenciasBody) {
                const colspan = document.querySelectorAll('#tabela-competencias thead th').length || 11; 
                tabelaCompetenciasBody.innerHTML = `<tr><td colspan="${colspan}" class="text-center text-danger">Falha ao carregar dados iniciais da matriz. Verifique a console ou tente novamente. (${error.message})</td></tr>`;
            }
            if(mensagemGeralTabela){
                mensagemGeralTabela.textContent = `Erro ao carregar dados: ${error.message}`;
                mensagemGeralTabela.className = 'mensagem alert alert-danger';
            }
        }
    }

    function ehPaginaGerenciamento() {
        return !!document.getElementById('tabela-competencias');
    }

    if (ehPaginaGerenciamento()) {
        inicializarPaginaGerenciamento();
    }
});