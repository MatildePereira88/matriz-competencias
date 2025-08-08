import sqlite3
from flask import Flask, jsonify, render_template, request
import pandas as pd
import traceback 

# Tente importar a função do seu script criar_banco.py.
# Certifique-se de que criar_banco.py está na mesma pasta que app.py,
# ou que está acessível no PYTHONPATH.
try:
    from criar_banco import executar_criacao_banco
except ImportError:
    print("################################################################################")
    print("AVISO IMPORTANTE: Não foi possível importar 'executar_criacao_banco' do script 'criar_banco.py'.")
    print("A funcionalidade de importação via botão 'Importar' (que executa criar_banco.py) não funcionará.")
    print("Verifique se o arquivo criar_banco.py está na mesma pasta que app.py e não contém erros de sintaxe.")
    print("################################################################################")
    # Define uma função dummy para que o app não quebre se o import falhar.
    def executar_criacao_banco():
        return {
            "status": "Erro crítico: Script criar_banco.py não encontrado ou com erro na importação.",
            "logs": "Verifique o console do servidor Flask (onde você rodou 'python app.py') para detalhes do erro de importação."
        }

app = Flask(__name__)

NOME_BANCO_DADOS = 'competencias.db'
NOME_TABELA = 'competencias_base'

def conectar_db():
    conn = sqlite3.connect(NOME_BANCO_DADOS)
    conn.row_factory = sqlite3.Row 
    return conn

# --- ROTAS DAS PÁGINAS HTML ---
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/relatorio_individual')
def relatorio_individual_page():
    return render_template('relatorio_colaborador.html')

@app.route('/dashboard')
def dashboard_page():
    return render_template('dashboard.html')

@app.route('/analise_gaps')
def analise_gaps_page():
    return render_template('analise_gaps.html')

# --- ROTAS DE API ---

@app.route('/api/competencias', methods=['GET'])
def get_todas_competencias():
    try:
        conn = conectar_db()
        cursor = conn.cursor()
        cursor.execute(f"SELECT * FROM {NOME_TABELA} ORDER BY id DESC") # Assumindo que 'matricula' é uma coluna aqui se você quiser usá-la na tabela principal
        registros = cursor.fetchall()
        conn.close()
        lista_de_competencias = [dict(registro) for registro in registros]
        return jsonify(lista_de_competencias)
    except Exception as e:
        print(f"Erro em /api/competencias: {str(e)}")
        traceback.print_exc()
        return jsonify({"erro": f"Erro ao buscar competências: {str(e)}"}), 500

@app.route('/api/cargos', methods=['GET'])
def get_cargos_distintos():
    try:
        conn = conectar_db()
        cursor = conn.cursor()
        cursor.execute(f"SELECT DISTINCT cargo FROM {NOME_TABELA} WHERE cargo IS NOT NULL AND cargo != '' ORDER BY cargo")
        registros = cursor.fetchall()
        conn.close()
        lista_de_cargos = [registro['cargo'] for registro in registros]
        return jsonify(lista_de_cargos)
    except Exception as e:
        print(f"Erro em /api/cargos: {str(e)}")
        traceback.print_exc()
        return jsonify({"erro": f"Erro ao buscar cargos: {str(e)}"}), 500

@app.route('/api/departamentos', methods=['GET'])
def get_departamentos_distintos():
    try:
        conn = conectar_db()
        cursor = conn.cursor()
        cursor.execute(f"SELECT DISTINCT departamento FROM {NOME_TABELA} WHERE departamento IS NOT NULL AND departamento != '' ORDER BY departamento")
        registros = cursor.fetchall()
        conn.close()
        lista_de_departamentos = [registro['departamento'] for registro in registros]
        return jsonify(lista_de_departamentos)
    except Exception as e:
        print(f"Erro em /api/departamentos (GET): {str(e)}")
        traceback.print_exc()
        return jsonify({"erro": f"Erro ao buscar departamentos: {str(e)}"}), 500

@app.route('/api/gestores', methods=['GET'])
def get_gestores_distintos():
    try:
        conn = conectar_db()
        cursor = conn.cursor()
        cursor.execute(f"SELECT DISTINCT gestor FROM {NOME_TABELA} WHERE gestor IS NOT NULL AND gestor != '' ORDER BY gestor")
        registros = cursor.fetchall()
        conn.close()
        lista_de_gestores = [registro['gestor'] for registro in registros]
        return jsonify(lista_de_gestores)
    except Exception as e:
        print(f"Erro em /api/gestores (GET): {str(e)}")
        traceback.print_exc()
        return jsonify({"erro": f"Erro ao buscar gestores: {str(e)}"}), 500

@app.route('/api/filiais', methods=['GET'])
def get_filiais_distintas():
    try:
        conn = conectar_db()
        cursor = conn.cursor()
        cursor.execute(f"SELECT DISTINCT filial FROM {NOME_TABELA} WHERE filial IS NOT NULL AND filial != '' ORDER BY filial")
        registros = cursor.fetchall()
        conn.close()
        lista_de_filiais = [registro['filial'] for registro in registros]
        return jsonify(lista_de_filiais)
    except Exception as e:
        print(f"Erro em /api/filiais (GET): {str(e)}")
        traceback.print_exc()
        return jsonify({"erro": f"Erro ao buscar filiais: {str(e)}"}), 500

@app.route('/api/tipos_competencia', methods=['GET'])
def get_tipos_competencia_distintos():
    try:
        conn = conectar_db()
        cursor = conn.cursor()
        cursor.execute(f"SELECT DISTINCT tipodecompetência FROM {NOME_TABELA} WHERE tipodecompetência IS NOT NULL AND tipodecompetência != '' ORDER BY tipodecompetência")
        registros = cursor.fetchall()
        conn.close()
        lista_de_tipos = [registro['tipodecompetência'] for registro in registros]
        return jsonify(lista_de_tipos)
    except Exception as e:
        print(f"Erro em /api/tipos_competencia (GET): {type(e).__name__} - {str(e)}")
        traceback.print_exc()
        return jsonify({"erro": f"Erro ao buscar tipos de competência: {str(e)}"}), 500

@app.route('/api/competencia', methods=['POST'])
def adicionar_competencia():
    try:
        dados_novos = request.get_json()
        campos_obrigatorios = ['colaborador', 'cargo', 'competencia'] 
        for campo in campos_obrigatorios:
            if campo not in dados_novos or not str(dados_novos.get(campo, '')).strip():
                return jsonify({"erro": f"O campo '{campo}' é obrigatório e não pode estar vazio."}), 400
        
        colaborador = dados_novos.get('colaborador')
        cargo = dados_novos.get('cargo')
        gestor = dados_novos.get('gestor') 
        filial = dados_novos.get('filial') 
        departamento = dados_novos.get('departamento')
        competencia_valor = dados_novos.get('competencia')
        tipodecompetencia_valor = dados_novos.get('tipodecompetencia')
        nivelrequerido_valor = dados_novos.get('nivelrequerido')
        nivelatual_valor = dados_novos.get('nivelatual')
        ciclo_avaliacao_valor = dados_novos.get('dataavaliacao') 

        try: nivelrequerido_valor = int(nivelrequerido_valor) if nivelrequerido_valor is not None and str(nivelrequerido_valor).strip() != '' else None
        except (ValueError, TypeError): nivelrequerido_valor = None
        try: nivelatual_valor = int(nivelatual_valor) if nivelatual_valor is not None and str(nivelatual_valor).strip() != '' else None
        except (ValueError, TypeError): nivelatual_valor = None
        
        ciclo_avaliacao_para_db = None
        if ciclo_avaliacao_valor and isinstance(ciclo_avaliacao_valor, str) and '-' in ciclo_avaliacao_valor:
            try:
                partes = ciclo_avaliacao_valor.split('-')
                if len(partes) == 3:
                    ano, mes, dia = partes
                    ciclo_avaliacao_para_db = f"{dia.zfill(2)}/{mes.zfill(2)}/{ano}"
            except Exception:
                ciclo_avaliacao_para_db = ciclo_avaliacao_valor
        elif ciclo_avaliacao_valor:
            ciclo_avaliacao_para_db = ciclo_avaliacao_valor

        conn = conectar_db()
        cursor = conn.cursor()
        sql = f"""INSERT INTO {NOME_TABELA} 
                  (colaborador, cargo, gestor, filial, departamento, competência, tipodecompetência, nívelrequerido, nívelatual, ciclo_avaliacao) 
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"""
        params_insert = (
            colaborador, cargo, gestor, filial, departamento, 
            competencia_valor, tipodecompetencia_valor, 
            nivelrequerido_valor, nivelatual_valor, ciclo_avaliacao_para_db
        )
        cursor.execute(sql, params_insert)
        conn.commit()
        id_inserido = cursor.lastrowid
        conn.close()
        return jsonify({"mensagem": "Registro adicionado com sucesso!", "id": id_inserido}), 201
    except Exception as e:
        print(f"Erro ao adicionar competencia: {type(e).__name__} - {str(e)}")
        traceback.print_exc()
        return jsonify({"erro": f"Erro interno ao processar o cadastro: {str(e)}"}), 500

@app.route('/api/competencia/<int:id>', methods=['GET'])
def get_competencia_por_id(id):
    try:
        conn = conectar_db()
        cursor = conn.cursor()
        cursor.execute(f"SELECT * FROM {NOME_TABELA} WHERE id = ?", (id,))
        registro = cursor.fetchone()
        conn.close()
        if registro:
            return jsonify(dict(registro))
        else:
            return jsonify({"erro": "Registro não encontrado."}), 404
    except Exception as e:
        print(f"Erro em /api/competencia/{id} (GET): {str(e)}")
        traceback.print_exc()
        return jsonify({"erro": f"Erro ao buscar registro por ID: {str(e)}"}), 500

@app.route('/api/competencia/<int:id>', methods=['PUT'])
def atualizar_competencia(id):
    try:
        dados_atualizados = request.get_json()
        campos_obrigatorios = ['colaborador', 'cargo', 'competencia']
        for campo in campos_obrigatorios:
            if campo not in dados_atualizados or not str(dados_atualizados.get(campo, '')).strip():
                return jsonify({"erro": f"O campo '{campo}' é obrigatório para atualização e não pode estar vazio."}), 400

        colaborador = dados_atualizados.get('colaborador')
        cargo = dados_atualizados.get('cargo')
        gestor = dados_atualizados.get('gestor') 
        filial = dados_atualizados.get('filial') 
        departamento = dados_atualizados.get('departamento')
        competencia_valor = dados_atualizados.get('competencia')
        tipodecompetencia_valor = dados_atualizados.get('tipodecompetencia')
        nivelrequerido_valor = dados_atualizados.get('nivelrequerido')
        nivelatual_valor = dados_atualizados.get('nivelatual')
        ciclo_avaliacao_valor = dados_atualizados.get('dataavaliacao')

        try: nivelrequerido_valor = int(nivelrequerido_valor) if nivelrequerido_valor is not None and str(nivelrequerido_valor).strip() != '' else None
        except (ValueError, TypeError): nivelrequerido_valor = None 
        try: nivelatual_valor = int(nivelatual_valor) if nivelatual_valor is not None and str(nivelatual_valor).strip() != '' else None
        except (ValueError, TypeError): nivelatual_valor = None
        
        ciclo_avaliacao_para_db = None
        if ciclo_avaliacao_valor and isinstance(ciclo_avaliacao_valor, str) and '-' in ciclo_avaliacao_valor:
            try:
                partes = ciclo_avaliacao_valor.split('-')
                if len(partes) == 3:
                    ano, mes, dia = partes
                    ciclo_avaliacao_para_db = f"{dia.zfill(2)}/{mes.zfill(2)}/{ano}"
            except Exception:
                ciclo_avaliacao_para_db = ciclo_avaliacao_valor
        elif ciclo_avaliacao_valor:
            ciclo_avaliacao_para_db = ciclo_avaliacao_valor
        
        conn = conectar_db()
        cursor = conn.cursor()
        cursor.execute(f"SELECT id FROM {NOME_TABELA} WHERE id = ?", (id,))
        if cursor.fetchone() is None:
            conn.close()
            return jsonify({"erro": "Registro com ID especificado não encontrado para atualização."}), 404
        
        sql = f"""UPDATE {NOME_TABELA} SET 
                  colaborador = ?, cargo = ?, gestor = ?, filial = ?, departamento = ?, 
                  competência = ?, tipodecompetência = ?, nívelrequerido = ?, 
                  nívelatual = ?, ciclo_avaliacao = ? 
                  WHERE id = ?"""
        params_update = (
            colaborador, cargo, gestor, filial, departamento, 
            competencia_valor, tipodecompetencia_valor, 
            nivelrequerido_valor, nivelatual_valor, ciclo_avaliacao_para_db, 
            id
        )
        cursor.execute(sql, params_update)
        conn.commit()
        conn.close()
        return jsonify({"mensagem": "Registro atualizado com sucesso!"}), 200
    except Exception as e:
        print(f"Erro ao atualizar competencia ID {id}: {type(e).__name__} - {str(e)}")
        traceback.print_exc()
        return jsonify({"erro": f"Erro interno ao processar a atualização: {str(e)}"}), 500

@app.route('/api/competencia/<int:id>', methods=['DELETE'])
def excluir_competencia(id):
    try:
        conn = conectar_db()
        cursor = conn.cursor()
        cursor.execute(f"SELECT id FROM {NOME_TABELA} WHERE id = ?", (id,))
        if not cursor.fetchone():
            conn.close()
            return jsonify({"erro": "Registro não encontrado para exclusão."}), 404
        cursor.execute(f"DELETE FROM {NOME_TABELA} WHERE id = ?", (id,))
        conn.commit()
        conn.close()
        return jsonify({"mensagem": "Registro excluído com sucesso!"}), 200
    except Exception as e:
        print(f"Erro ao excluir competencia ID {id}: {str(e)}")
        traceback.print_exc()
        return jsonify({"erro": f"Erro interno ao processar a exclusão: {str(e)}"}), 500

@app.route('/api/colaboradores', methods=['GET'])
def get_colaboradores_distintos():
    try:
        conn = conectar_db()
        cursor = conn.cursor()
        cursor.execute(f"SELECT DISTINCT colaborador FROM {NOME_TABELA} WHERE colaborador IS NOT NULL AND colaborador != '' ORDER BY colaborador")
        registros = cursor.fetchall()
        conn.close()
        lista_de_colaboradores = [registro['colaborador'] for registro in registros]
        return jsonify(lista_de_colaboradores)
    except Exception as e:
        print(f"Erro em /api/colaboradores: {str(e)}")
        traceback.print_exc()
        return jsonify({"erro": f"Erro ao buscar lista de colaboradores: {str(e)}"}), 500

@app.route('/api/relatorio_competencias/<path:colaborador_param_url>', methods=['GET'])
def get_relatorio_competencias_colaborador(colaborador_param_url):
    nome_colaborador = colaborador_param_url
    data_de_filtro = request.args.get('data_de')
    data_ate_filtro = request.args.get('data_ate')
    tipo_competencia_filtro = request.args.get('tipo_competencia')

    conn = None
    try:
        conn = conectar_db()
        cursor = conn.cursor()

        db_date_column_name = "ciclo_avaliacao" 
        db_date_formatted_for_compare_no_alias = f"SUBSTR({db_date_column_name}, 7, 4) || '-' || SUBSTR({db_date_column_name}, 4, 2) || '-' || SUBSTR({db_date_column_name}, 1, 2)"
        db_date_formatted_for_compare_alias_t1 = f"SUBSTR(t1.{db_date_column_name}, 7, 4) || '-' || SUBSTR(t1.{db_date_column_name}, 4, 2) || '-' || SUBSTR(t1.{db_date_column_name}, 1, 2)"
        
        info_colab_params_list = [nome_colaborador]
        info_colab_conditions_list = ["t1.colaborador = ?"]
        
        info_select_query = f"SELECT t1.matricula, t1.cargo, t1.departamento, t1.datadeadmissão FROM {NOME_TABELA} t1"

        if data_de_filtro:
            info_colab_conditions_list.append(f"{db_date_formatted_for_compare_alias_t1} >= ?")
            info_colab_params_list.append(data_de_filtro)
        if data_ate_filtro:
            info_colab_conditions_list.append(f"{db_date_formatted_for_compare_alias_t1} <= ?")
            info_colab_params_list.append(data_ate_filtro)
        if tipo_competencia_filtro:
            info_colab_conditions_list.append("t1.tipodecompetência = ?") 
            info_colab_params_list.append(tipo_competencia_filtro)
        
        info_colab_where_clause = " AND ".join(info_colab_conditions_list)
        
        final_info_query = f"""
            {info_select_query}
            WHERE {info_colab_where_clause}
            ORDER BY {db_date_formatted_for_compare_alias_t1} DESC, t1.id DESC 
            LIMIT 1
        """
        cursor.execute(final_info_query, tuple(info_colab_params_list))
        info_colaborador_db = cursor.fetchone()
        
        matricula_colab = info_colaborador_db['matricula'] if info_colaborador_db and 'matricula' in info_colaborador_db else "N/A"
        cargo_colab = info_colaborador_db['cargo'] if info_colaborador_db else "Não definido"
        depto_colab = info_colaborador_db['departamento'] if info_colaborador_db else "Não definido"
        
        data_admissao_colab_formatada_json = None
        if info_colaborador_db and info_colaborador_db['datadeadmissão']: 
            data_admissao_db_val = info_colaborador_db['datadeadmissão']
            try: 
                if isinstance(data_admissao_db_val, str) and '/' in data_admissao_db_val:
                    partes = data_admissao_db_val.split('/')
                    if len(partes) == 3:
                        dia, mes, ano = partes
                        data_admissao_colab_formatada_json = f"{ano.zfill(4)}-{mes.zfill(2)}-{dia.zfill(2)}"
                    else: data_admissao_colab_formatada_json = data_admissao_db_val
                else: data_admissao_colab_formatada_json = data_admissao_db_val 
            except Exception: data_admissao_colab_formatada_json = data_admissao_db_val
        
        subquery_conditions = ["colaborador = ?"] 
        subquery_params = [nome_colaborador]

        if data_de_filtro:
            subquery_conditions.append(f"{db_date_formatted_for_compare_no_alias} >= ?")
            subquery_params.append(data_de_filtro)
        if data_ate_filtro:
            subquery_conditions.append(f"{db_date_formatted_for_compare_no_alias} <= ?")
            subquery_params.append(data_ate_filtro)
        if tipo_competencia_filtro:
            subquery_conditions.append("tipodecompetência = ?")
            subquery_params.append(tipo_competencia_filtro)
        
        subquery_where_clause = " AND ".join(subquery_conditions)

        main_query_sql = f"""
            SELECT t1.competência, t1.tipodecompetência, t1.nívelrequerido, t1.nívelatual, t1.{db_date_column_name} as ciclo_avaliacao
            FROM {NOME_TABELA} t1
            INNER JOIN (
                SELECT competência, MAX({db_date_formatted_for_compare_no_alias}) as MaxDataAvaliacao
                FROM {NOME_TABELA}
                WHERE {subquery_where_clause} 
                GROUP BY competência
            ) t2 ON t1.competência = t2.competência 
                 AND {db_date_formatted_for_compare_alias_t1} = t2.MaxDataAvaliacao
                 AND t1.colaborador = ?
                 {'AND t1.tipodecompetência = ?' if tipo_competencia_filtro else ''}
            ORDER BY t1.competência ASC
        """
        
        final_query_params_list = list(subquery_params) + [nome_colaborador]
        if tipo_competencia_filtro:
            final_query_params_list.append(tipo_competencia_filtro)
        
        cursor.execute(main_query_sql, tuple(final_query_params_list))
        registros_competencias = cursor.fetchall()
        
        if not registros_competencias and cargo_colab == "Não definido" and matricula_colab == "N/A" and depto_colab == "Não definido":
             if conn: conn.close()
             return jsonify({"erro": f"Colaborador '{nome_colaborador}' não encontrado ou sem dados para os filtros aplicados."}), 404
        
        competencias_detalhadas = []
        for reg_row in registros_competencias:
            reg = dict(reg_row)
            req_val = reg.get('nívelrequerido')
            atual_val = reg.get('nívelatual')
            gap = None
            status_gap = "Não Avaliado"
            
            try: req = int(req_val) if req_val is not None else None
            except (ValueError, TypeError): req = None
            try: atual = int(atual_val) if atual_val is not None else None
            except (ValueError, TypeError): atual = None

            if atual is not None and req is not None: 
                gap = atual - req
                if gap > 0: status_gap = "Acima do Esperado"
                elif gap == 0: status_gap = "Adequado"
                else: status_gap = "A Desenvolver"
            elif atual is not None and req is None: status_gap = "Atual Definido (Requerido N/A)"
            elif atual is None and req is not None: status_gap = "A Desenvolver (Não Avaliado)"; gap = -req 
            
            competencias_detalhadas.append({
                "nome": reg.get('competência'), 
                "tipo": reg.get('tipodecompetência'),
                "nivel_requerido": req, 
                "nivel_atual": atual,
                "gap": gap, 
                "status_gap": status_gap
            })
        
        if conn: conn.close()
        return jsonify({
            "colaborador": nome_colaborador, 
            "matricula": matricula_colab, 
            "cargo": cargo_colab, 
            "departamento": depto_colab, 
            "data_admissao": data_admissao_colab_formatada_json,
            "competencias_detalhadas": competencias_detalhadas
        })
    except Exception as e:
        if conn: conn.close() 
        error_detail_message = str(e)
        print(f"ERRO GERAL na rota /api/relatorio_competencias para '{nome_colaborador}': {type(e).__name__} - {error_detail_message}")
        traceback.print_exc()
        return jsonify({"erro": f"Erro ao gerar relatório. Detalhe: {error_detail_message}"}), 500

@app.route('/api/dashboard/media_niveis', methods=['GET'])
def get_dashboard_media_niveis():
    conn = None 
    try:
        filtro_gestor = request.args.get('gestor')
        filtro_filial = request.args.get('filial')
        filtro_departamento = request.args.get('departamento')
        filtro_cargo = request.args.get('cargo')
        filtro_tipo_competencia = request.args.get('tipo_competencia') 
        data_de_filtro = request.args.get('data_de') 
        data_ate_filtro = request.args.get('data_ate')

        conn = conectar_db()
        
        db_date_column_name = "ciclo_avaliacao"
        db_date_formatted_for_compare = f"SUBSTR({db_date_column_name}, 7, 4) || '-' || SUBSTR({db_date_column_name}, 4, 2) || '-' || SUBSTR({db_date_column_name}, 1, 2)"
        
        select_cols = f"competência, nívelrequerido, nívelatual, colaborador, datadeadmissão"
        base_query = f"SELECT {select_cols} FROM {NOME_TABELA}"
        
        conditions = []
        params = []

        if filtro_gestor: conditions.append("gestor = ?"); params.append(filtro_gestor)
        if filtro_filial: conditions.append("filial = ?"); params.append(filtro_filial)
        if filtro_departamento: conditions.append("departamento = ?"); params.append(filtro_departamento)
        if filtro_cargo: conditions.append("cargo = ?"); params.append(filtro_cargo)
        if filtro_tipo_competencia: conditions.append("tipodecompetência = ?"); params.append(filtro_tipo_competencia)
        if data_de_filtro: conditions.append(f"({db_date_column_name} IS NOT NULL AND {db_date_formatted_for_compare} >= ?)"); params.append(data_de_filtro)
        if data_ate_filtro: conditions.append(f"({db_date_column_name} IS NOT NULL AND {db_date_formatted_for_compare} <= ?)"); params.append(data_ate_filtro)

        where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""
        query_sql = f"{base_query} {where_clause}"
        
        df_raw = pd.read_sql_query(query_sql, conn, params=tuple(params))
        
        datas_de_admissao_para_kpi = []
        if not df_raw.empty and 'datadeadmissão' in df_raw.columns and 'colaborador' in df_raw.columns:
            df_colaboradores_unicos = df_raw.drop_duplicates(subset=['colaborador'])
            for _, row in df_colaboradores_unicos.iterrows():
                data_admissao_db_val = row['datadeadmissão']
                data_formatada_para_js = None
                if pd.notna(data_admissao_db_val) and isinstance(data_admissao_db_val, str):
                    if '/' in data_admissao_db_val: 
                        try:
                            partes = data_admissao_db_val.split('/')
                            if len(partes) == 3: dia, mes, ano = partes; data_formatada_para_js = f"{ano.zfill(4)}-{mes.zfill(2)}-{dia.zfill(2)}"
                            else: data_formatada_para_js = data_admissao_db_val
                        except Exception: data_formatada_para_js = data_admissao_db_val
                    else: 
                        data_formatada_para_js = data_admissao_db_val
                    if data_formatada_para_js: datas_de_admissao_para_kpi.append(data_formatada_para_js)

        medias_competencias_json = []
        if not df_raw.empty:
            df_raw['nívelrequerido'] = pd.to_numeric(df_raw['nívelrequerido'], errors='coerce')
            df_raw['nívelatual'] = pd.to_numeric(df_raw['nívelatual'], errors='coerce')
            
            agg_funcs = {}
            if 'nívelrequerido' in df_raw.columns: agg_funcs['media_requerido'] = ('nívelrequerido', 'mean')
            if 'nívelatual' in df_raw.columns: agg_funcs['media_atual'] = ('nívelatual', 'mean')
            
            if 'competência' in df_raw.columns and agg_funcs:
                medias_df = df_raw.groupby('competência').agg(**agg_funcs).reset_index()
                if 'media_requerido' in medias_df.columns: medias_df['media_requerido'] = medias_df['media_requerido'].round(1).fillna(0)
                else: medias_df['media_requerido'] = 0.0
                if 'media_atual' in medias_df.columns: medias_df['media_atual'] = medias_df['media_atual'].round(1).fillna(0)
                else: medias_df['media_atual'] = 0.0
                medias_competencias_json = medias_df.to_dict(orient='records')
        
        if conn: conn.close()
        return jsonify({
            "medias_competencias": medias_competencias_json,
            "datas_de_admissao_filtradas": datas_de_admissao_para_kpi
        })

    except Exception as e:
        if conn: conn.close()
        print(f"Erro em /api/dashboard/media_niveis (GET): {type(e).__name__} - {str(e)}")
        traceback.print_exc() 
        return jsonify({"medias_competencias": [], "datas_de_admissao_filtradas": [], "erro": f"Erro ao calcular dados do dashboard: {str(e)}"}), 500

@app.route('/api/historico/colaborador/<path:nome_colaborador_param>', methods=['GET'])
def get_historico_colaborador(nome_colaborador_param):
    conn = None
    try:
        conn = conectar_db()
        cursor = conn.cursor()
        
        data_de_filtro = request.args.get('data_de')
        data_ate_filtro = request.args.get('data_ate')
        
        db_date_column_name = "ciclo_avaliacao"
        db_date_formatted_for_compare = f"SUBSTR({db_date_column_name}, 7, 4) || '-' || SUBSTR({db_date_column_name}, 4, 2) || '-' || SUBSTR({db_date_column_name}, 1, 2)"

        query = f"""
            SELECT competência, tipodecompetência, nívelrequerido, nívelatual, ciclo_avaliacao
            FROM {NOME_TABELA}
            WHERE colaborador = ?
        """
        params = [nome_colaborador_param]

        if data_de_filtro:
            query += f" AND {db_date_formatted_for_compare} >= ?"
            params.append(data_de_filtro)
        if data_ate_filtro:
            query += f" AND {db_date_formatted_for_compare} <= ?"
            params.append(data_ate_filtro)
            
        query += f" ORDER BY competência, {db_date_formatted_for_compare} ASC"

        cursor.execute(query, tuple(params))
        registros = cursor.fetchall()
        conn.close()

        historico_formatado = {}
        if registros:
            for reg_row in registros:
                reg = dict(reg_row)
                competencia = reg['competência']
                if competencia not in historico_formatado:
                    historico_formatado[competencia] = {
                        "nomeCompetencia": competencia,
                        "avaliacoes": []
                    }
                
                try: req = int(reg['nívelrequerido']) if reg['nívelrequerido'] is not None else None
                except: req = None
                try: atual = int(reg['nívelatual']) if reg['nívelatual'] is not None else None
                except: atual = None

                historico_formatado[competencia]['avaliacoes'].append({
                    "data": reg['ciclo_avaliacao'], 
                    "requerido": req,
                    "atingido": atual
                })
        
        lista_historico_competencias = list(historico_formatado.values())
        
        return jsonify({
            "nomeColaborador": nome_colaborador_param, 
            "historicoCompetencias": lista_historico_competencias
        })

    except Exception as e:
        if conn: conn.close()
        print(f"Erro em /api/historico/colaborador para '{nome_colaborador_param}': {type(e).__name__} - {str(e)}")
        traceback.print_exc()
        return jsonify({"erro": f"Erro ao buscar histórico do colaborador: {str(e)}"}), 500


@app.route('/api/competencias/importar', methods=['POST'])
def importar_competencias():
    conn = None 
    try:
        dados_importacao = request.get_json()
        if not isinstance(dados_importacao, list):
            return jsonify({"erro": "Formato de dados inválido. Esperado uma lista de registros."}), 400
        
        conn = conectar_db()
        cursor = conn.cursor()
        registros_importados = 0; registros_ignorados = 0; erros_importacao = []
        
        db_date_column_check = "ciclo_avaliacao" 
        db_date_formatted_for_check = f"SUBSTR({db_date_column_check}, 7, 4) || '-' || SUBSTR({db_date_column_check}, 4, 2) || '-' || SUBSTR({db_date_column_check}, 1, 2)"

        sql_insert = f"""INSERT INTO {NOME_TABELA} 
                          (colaborador, cargo, gestor, filial, departamento, 
                          competência, tipodecompetência, nívelrequerido, nívelatual, ciclo_avaliacao) 
                          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"""
        
        for index, dados_item in enumerate(dados_importacao):
            try:
                colaborador = dados_item.get('colaborador')
                competencia_nome_js = dados_item.get('competencia') 
                data_avaliacao_js = dados_item.get('dataavaliacao') 

                if not colaborador or not competencia_nome_js or not data_avaliacao_js:
                    erros_importacao.append(f"Registro {index + 1}: Colaborador, Competência e Data de Avaliação são obrigatórios.")
                    continue
                
                sql_check = f"SELECT id FROM {NOME_TABELA} WHERE colaborador = ? AND competência = ? AND {db_date_formatted_for_check} = ?"
                cursor.execute(sql_check, (colaborador, competencia_nome_js, data_avaliacao_js))
                if cursor.fetchone():
                    registros_ignorados += 1
                    continue 

                data_avaliacao_para_db = None
                if isinstance(data_avaliacao_js, str) and '-' in data_avaliacao_js:
                    try:
                        partes = data_avaliacao_js.split('-'); ano, mes, dia = partes
                        if len(partes) == 3: data_avaliacao_para_db = f"{dia.zfill(2)}/{mes.zfill(2)}/{ano}"
                        else: raise ValueError("Formato de data inválido, esperado AAAA-MM-DD")
                    except Exception as e_date_conv:
                        erros_importacao.append(f"Registro {index+1} (Col: {colaborador}): Erro na conversão da data '{data_avaliacao_js}': {str(e_date_conv)}"); continue 
                elif data_avaliacao_js: 
                     erros_importacao.append(f"Registro {index+1} (Col: {colaborador}): Formato de Data de Avaliação inesperado: '{data_avaliacao_js}'. Esperado AAAA-MM-DD."); continue
                
                nivelreq_json = dados_item.get('nivelrequerido')
                nivelatl_json = dados_item.get('nivelatual')
                try: nivelreq = int(nivelreq_json) if nivelreq_json is not None and str(nivelreq_json).strip() != '' else None
                except (ValueError, TypeError): nivelreq = None
                try: nivelatl = int(nivelatl_json) if nivelatl_json is not None and str(nivelatl_json).strip() != '' else None
                except (ValueError, TypeError): nivelatl = None
                
                params_insert = (
                    colaborador, dados_item.get('cargo'), dados_item.get('gestor'),
                    dados_item.get('filial'), dados_item.get('departamento'),
                    competencia_nome_js, 
                    dados_item.get('tipodecompetencia'), 
                    nivelreq, nivelatl, data_avaliacao_para_db 
                )
                cursor.execute(sql_insert, params_insert)
                registros_importados += 1
            except Exception as e_reg:
                erros_importacao.append(f"Registro {index+1} (Col: {dados_item.get('colaborador','N/A')}): Erro ao processar - {str(e_reg)}")
        
        conn.commit()
        msg = f"{registros_importados} registros importados com sucesso."
        if registros_ignorados > 0: msg += f" {registros_ignorados} registros foram ignorados pois já existiam (mesmo colaborador, competência e data de avaliação)."
        
        if not erros_importacao: 
            return jsonify({"mensagem": msg, "alert_type": "info" if registros_ignorados > 0 else "success"}), 201 if registros_importados > 0 and registros_ignorados == 0 else 207
        else: 
            msg += f" {len(erros_importacao)} registros apresentaram problemas durante a importação."
            return jsonify({"mensagem": msg, "erros": erros_importacao, "alert_type": "warning"}), 207 
            
    except Exception as e:
        if conn: conn.rollback() 
        print(f"Erro em /api/competencias/importar: {type(e).__name__} - {str(e)}")
        traceback.print_exc()
        return jsonify({"erro": f"Erro geral no servidor durante a importação: {str(e)}"}), 500
    finally:
        if conn: conn.close()

@app.route('/executar-criar-banco', methods=['POST'])
def rota_para_executar_criar_banco():
    print("Recebida requisição para /executar-criar-banco")
    try:
        resultado_script = executar_criacao_banco() 
        
        foi_sucesso = "sucesso" in resultado_script.get("status", "").lower() and \
                      "erro" not in resultado_script.get("logs", "").lower() and \
                      "falha" not in resultado_script.get("status", "").lower()

        print(f"Resultado da execução do script criar_banco.py: Sucesso percebido={foi_sucesso}, Status='{resultado_script.get('status')}'")

        if foi_sucesso:
            return jsonify({
                "sucesso": True, 
                "mensagem": resultado_script.get("status", "Operação concluída."), 
                "logs": resultado_script.get("logs", "")
            })
        else:
            return jsonify({
                "sucesso": False, 
                "mensagem": resultado_script.get("status", "Operação concluída com avisos ou falhas."), 
                "logs": resultado_script.get("logs", "")
            }), 200 

    except Exception as e:
        print(f"Erro CRÍTICO na rota /executar-criar-banco: {type(e).__name__} - {str(e)}")
        detailed_error = traceback.format_exc()
        print(detailed_error)
        return jsonify({
            "sucesso": False, 
            "mensagem": f"Erro crítico no servidor ao tentar executar o script de importação: {str(e)}", 
            "logs": f"Ocorreu uma exceção no servidor Flask ao tentar processar esta requisição.\n{detailed_error}"
        }), 500

# NOVO: Endpoint para buscar a hierarquia de gestores e colaboradores para o filtro em cascata
@app.route('/api/hierarquia_gestores', methods=['GET'])
def get_hierarquia_gestores():
    try:
        conn = conectar_db()
        # Seleciona apenas os pares distintos de gestor e colaborador onde ambos não são nulos ou vazios
        df = pd.read_sql_query(f"SELECT DISTINCT gestor, colaborador FROM {NOME_TABELA} WHERE gestor IS NOT NULL AND gestor != '' AND colaborador IS NOT NULL AND colaborador != ''", conn)
        conn.close()
        
        hierarquia = {}
        for index, row in df.iterrows():
            gestor = row['gestor']
            colaborador = row['colaborador']
            if gestor not in hierarquia:
                hierarquia[gestor] = []
            if colaborador not in hierarquia[gestor]:
                 hierarquia[gestor].append(colaborador)
        
        # Opcional: Ordena a lista de colaboradores para cada gestor
        for gestor in hierarquia:
            hierarquia[gestor].sort()
            
        return jsonify(hierarquia)
    except Exception as e:
        print(f"Erro em /api/hierarquia_gestores: {str(e)}")
        traceback.print_exc()
        return jsonify({"erro": f"Erro ao buscar hierarquia de gestores: {str(e)}"}), 500


@app.route('/api/analise_gaps_percentual', methods=['GET'])
def get_analise_gaps_percentual():
    conn = None
    try:
        conn = conectar_db()
        
        agrupar_por = request.args.get('agrupar_por')
        data_de = request.args.get('data_de')
        data_ate = request.args.get('data_ate')
        visualizar_por = request.args.get('visualizar_por', 'alfabetica_competencia')
        filtro_gestor = request.args.get('filtro_gestor')
        filtro_colaborador = request.args.get('filtro_colaborador')

        db_date_column_name = "ciclo_avaliacao"
        db_date_formatted_for_compare = f"SUBSTR({db_date_column_name}, 7, 4) || '-' || SUBSTR({db_date_column_name}, 4, 2) || '-' || SUBSTR({db_date_column_name}, 1, 2)"
        
        base_query = f"SELECT colaborador, gestor, filial, departamento, cargo, competência, tipodecompetência, nívelatual, nívelrequerido FROM {NOME_TABELA} WHERE nívelatual IS NOT NULL AND nívelrequerido IS NOT NULL"
        
        conditions = []
        params = []

        if data_de:
            conditions.append(f"({db_date_column_name} IS NOT NULL AND {db_date_formatted_for_compare} >= ?)")
            params.append(data_de)
        if data_ate:
            conditions.append(f"({db_date_column_name} IS NOT NULL AND {db_date_formatted_for_compare} <= ?)")
            params.append(data_ate)
        
        if filtro_gestor:
            conditions.append("gestor = ?")
            params.append(filtro_gestor)
        if filtro_colaborador:
            conditions.append("colaborador = ?")
            params.append(filtro_colaborador)

        if conditions:
            base_query += " AND " + " AND ".join(conditions)
            
        df = pd.read_sql_query(base_query, conn, params=tuple(params))
        
        if df.empty:
            return jsonify({"dados_agrupados": []})

        df['nívelatual'] = pd.to_numeric(df['nívelatual'], errors='coerce')
        df['nívelrequerido'] = pd.to_numeric(df['nívelrequerido'], errors='coerce')
        df.dropna(subset=['nívelatual', 'nívelrequerido'], inplace=True)
        df['tipodecompetência'] = df['tipodecompetência'].astype(str).str.strip().str.lower()
        
        if df.empty:
            return jsonify({"dados_agrupados": []})

        def calcular_percentuais(df_grupo):
            if df_grupo.empty: return 0, 0, 0, 100
            df_medias = df_grupo.groupby('competência').agg(
                media_atual=('nívelatual', 'mean'),
                media_requerida=('nívelrequerido', 'mean'),
                tipo_competencia=('tipodecompetência', 'first')
            ).reset_index()

            if df_medias.empty: return 0, 0, 0, 100

            df_medias['tem_gap'] = df_medias['media_atual'] < df_medias['media_requerida']
            
            total_competencias_consideradas = len(df_medias)
            competencias_com_gap = df_medias[df_medias['tem_gap']]
            
            num_gaps_tecnicas = len(competencias_com_gap[competencias_com_gap['tipo_competencia'] == 'técnica'])
            num_gaps_comportamentais = len(competencias_com_gap[competencias_com_gap['tipo_competencia'] == 'comportamental'])
            
            p_tecnica = (num_gaps_tecnicas / total_competencias_consideradas) * 100 if total_competencias_consideradas > 0 else 0
            p_comportamental = (num_gaps_comportamentais / total_competencias_consideradas) * 100 if total_competencias_consideradas > 0 else 0
            
            p_total_gap = p_tecnica + p_comportamental
            p_desenvolvidas = 100 - p_total_gap

            return round(p_total_gap, 1), round(p_tecnica, 1), round(p_comportamental, 1), round(p_desenvolvidas, 1)

        valid_group_columns = {"colaborador":"colaborador", "gestor": "gestor", "filial": "filial", "departamento": "departamento", "cargo": "cargo"}
        coluna_agrupamento = valid_group_columns.get(agrupar_por)

        if not coluna_agrupamento or coluna_agrupamento not in df.columns:
            return jsonify({"erro": f"Agrupamento inválido: '{agrupar_por}'."}), 400
        
        df[coluna_agrupamento] = df[coluna_agrupamento].fillna('Não Preenchido').astype(str).str.strip()
        df_para_agrupar = df[df[coluna_agrupamento] != ''].copy()
        
        resultados_agrupados = []
        for nome_grupo, dados_do_grupo_df in df_para_agrupar.groupby(coluna_agrupamento):
            total_gap, tecnica, comportamental, desenvolvidas = calcular_percentuais(dados_do_grupo_df)
            resultados_agrupados.append({
                "grupo": nome_grupo,
                "percentual_gap_total_media": total_gap,
                "breakdown_tipo": { 
                    "percentual_gap_tecnica_media": tecnica, 
                    "percentual_gap_comportamental_media": comportamental,
                    "percentual_desenvolvidas_media": desenvolvidas 
                }
            })
        
        reverse_sort = False
        sort_key_func = lambda x: x['grupo']
        if visualizar_por == 'gap_critico':
            sort_key_func = lambda x: x.get('percentual_gap_total_media', 0)
            reverse_sort = True
        elif visualizar_por == 'gap_positivo_primeiro':
            sort_key_func = lambda x: x.get('percentual_gap_total_media', 0)
            reverse_sort = False
        
        resultados_ordenados = sorted(resultados_agrupados, key=sort_key_func, reverse=reverse_sort)
        
        return jsonify({"dados_agrupados": resultados_ordenados})

    except Exception as e:
        print(f"ERRO GRAVE em /api/analise_gaps_percentual: {type(e).__name__} - {str(e)}")
        traceback.print_exc()
        return jsonify({"erro": f"Erro interno ao processar análise de gaps: {str(e)}"}), 500
    finally:
        if conn:
            conn.close()

if __name__ == '__main__':
    app.run(debug=True, port=5000)