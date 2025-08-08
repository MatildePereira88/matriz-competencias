import sqlite3
import pandas as pd
import os
import io # Para capturar prints em uma string
import sys # Para redirecionar o stdout
import traceback # Para logs de erro mais detalhados

# Nome do arquivo do banco de dados
NOME_BANCO_DADOS = 'competencias.db' 

# --- CAMINHO PARA O ARQUIVO CSV ---
CAMINHO_CSV = r"C:\Projetos\Matriz_RH_Distribuicao\dados\COMPETENCIAS.csv"
# -----------------------------------

# Nome da tabela que vamos criar
NOME_TABELA = 'competencias_base'

def obter_colunas_e_tipos_do_csv(caminho_csv_param, log_buffer):
    """
    Lê o CSV para obter os nomes das colunas e tenta inferir tipos.
    Escreve logs no log_buffer fornecido.
    """
    log_buffer.write(f"Tentando ler o arquivo CSV de: {caminho_csv_param}\n")
    try:
        df_cabecalho = pd.read_csv(caminho_csv_param, sep=';', nrows=5, encoding='utf-8-sig')
        colunas_com_tipos = []
        log_buffer.write("--- Verificando colunas do CSV para estrutura da tabela ---\n")
        for coluna_original_no_csv in df_cabecalho.columns:
            coluna_original_strip = str(coluna_original_no_csv).strip()
            
            if coluna_original_strip.lower().startswith('unnamed'):
                log_buffer.write(f"Ignorando coluna original do CSV: '{coluna_original_strip}' (será descartada).\n")
                continue

            nome_coluna_sql = ''.join(c for c in coluna_original_strip if c.isalnum() or c == '_').lower()
            if not nome_coluna_sql:
                nome_coluna_sql = f"coluna_{df_cabecalho.columns.get_loc(coluna_original_no_csv)}"
                log_buffer.write(f"Nome da coluna original '{coluna_original_strip}' resultou em nome SQL vazio. Usando '{nome_coluna_sql}'.\n")
            
            tipo_sql = 'TEXT'
            try:
                if pd.api.types.is_numeric_dtype(df_cabecalho[coluna_original_no_csv]):
                    if df_cabecalho[coluna_original_no_csv].dropna().apply(lambda x: x == int(x) if pd.notnull(x) and isinstance(x, (int, float)) else False).all():
                        tipo_sql = 'INTEGER'
                    else:
                        tipo_sql = 'REAL'
            except Exception as e_type_infer:
                log_buffer.write(f"Aviso: Não foi possível inferir tipo numérico para '{coluna_original_strip}': {e_type_infer}. Usando TEXT.\n")

            log_buffer.write(f"Coluna CSV: '{coluna_original_strip}' -> Mapeada para SQL: '{nome_coluna_sql}' (Tipo: {tipo_sql})\n")
            colunas_com_tipos.append((nome_coluna_sql, tipo_sql, coluna_original_strip))
        
        if not colunas_com_tipos:
            log_buffer.write("ERRO: Nenhuma coluna válida encontrada no CSV para criar a tabela.\n")
            return None
        return colunas_com_tipos
    except FileNotFoundError:
        log_buffer.write(f"ERRO CRÍTICO: Arquivo CSV NÃO ENCONTRADO em '{caminho_csv_param}'.\n")
        return None
    except pd.errors.EmptyDataError:
        log_buffer.write(f"ERRO CRÍTICO: O arquivo CSV '{caminho_csv_param}' está vazio ou não pôde ser lido.\n")
        return None
    except Exception as e:
        log_buffer.write(f"Erro crítico ao ler cabeçalho do CSV '{caminho_csv_param}': {type(e).__name__} - {e}\n")
        log_buffer.write(traceback.format_exc() + "\n")
        return None

def criar_tabela(conexao, colunas_com_tipos_param, log_buffer):
    """Cria a tabela no banco de dados, escrevendo logs no log_buffer."""
    if not colunas_com_tipos_param:
        log_buffer.write("ERRO: Não é possível criar a tabela sem definição de colunas.\n")
        return False
        
    cursor = conexao.cursor()
    definicao_colunas_sql = ", ".join([f'"{ct[0]}" {ct[1]}' for ct in colunas_com_tipos_param])
    sql_criar_tabela = f"CREATE TABLE {NOME_TABELA} (id INTEGER PRIMARY KEY AUTOINCREMENT, {definicao_colunas_sql});"
    
    try:
        log_buffer.write(f"Tentando remover tabela antiga '{NOME_TABELA}' (se existir)...\n")
        cursor.execute(f"DROP TABLE IF EXISTS {NOME_TABELA}")
        log_buffer.write(f"Tabela antiga '{NOME_TABELA}' removida ou não existia.\n")
        
        log_buffer.write(f"Tentando criar tabela nova '{NOME_TABELA}'...\n")
        cursor.execute(sql_criar_tabela)
        conexao.commit()
        colunas_criadas_nomes = [ct[0] for ct in colunas_com_tipos_param]
        log_buffer.write(f"Tabela '{NOME_TABELA}' criada/recriada com sucesso com as colunas: id, {', '.join(colunas_criadas_nomes)}.\n")
        return True
    except sqlite3.Error as e:
        log_buffer.write(f"Erro SQLite ao criar/recriar tabela '{NOME_TABELA}': {e}\n")
        return False
    except Exception as e_geral:
        log_buffer.write(f"Erro geral ao criar/recriar tabela '{NOME_TABELA}': {type(e_geral).__name__} - {e_geral}\n")
        log_buffer.write(traceback.format_exc() + "\n")
        return False

def importar_dados_do_csv(conexao, caminho_csv_param, colunas_com_tipos_para_tabela_param, log_buffer):
    """Importa dados do CSV para a tabela, escrevendo logs no log_buffer."""
    if not colunas_com_tipos_para_tabela_param:
        log_buffer.write("ERRO: Não é possível importar dados sem a definição de colunas da tabela.\n")
        return

    try:
        log_buffer.write(f"\n--- Iniciando importação de dados do CSV: {caminho_csv_param} ---\n")
        df_completo_csv = pd.read_csv(caminho_csv_param, sep=';', dtype=str, encoding='utf-8-sig')
        
        log_buffer.write(f"Colunas lidas do CSV (antes do strip) para importação: {df_completo_csv.columns.tolist()}\n")

        df_para_banco = pd.DataFrame()
        colunas_mapeadas_count = 0

        for nome_coluna_sql, tipo_coluna_sql, nome_coluna_original_csv in colunas_com_tipos_para_tabela_param:
            coluna_encontrada_no_df_atual = None
            for col_lida_do_csv in df_completo_csv.columns:
                if str(col_lida_do_csv).strip() == nome_coluna_original_csv:
                    coluna_encontrada_no_df_atual = col_lida_do_csv
                    break
            
            if coluna_encontrada_no_df_atual is not None:
                serie_dados = df_completo_csv[coluna_encontrada_no_df_atual]
                if tipo_coluna_sql == 'INTEGER':
                    df_para_banco[nome_coluna_sql] = pd.to_numeric(serie_dados, errors='coerce').fillna(0).astype(int)
                elif tipo_coluna_sql == 'REAL':
                    df_para_banco[nome_coluna_sql] = pd.to_numeric(serie_dados, errors='coerce').fillna(0.0)
                else: # TEXT
                    df_para_banco[nome_coluna_sql] = serie_dados.fillna('')
                colunas_mapeadas_count +=1
            else:
                log_buffer.write(f"AVISO: Coluna original mapeada '{nome_coluna_original_csv}' (SQL '{nome_coluna_sql}') não encontrada na releitura do CSV.\n")
        
        if colunas_mapeadas_count == 0:
             log_buffer.write("ERRO: Nenhuma coluna do CSV pôde ser mapeada para importação.\n")
             return

        if not df_para_banco.empty:
            log_buffer.write(f"Tentando inserir {len(df_para_banco)} linhas com {len(df_para_banco.columns)} colunas na tabela '{NOME_TABELA}'...\n")
            df_para_banco.to_sql(NOME_TABELA, conexao, if_exists='append', index=False)
            log_buffer.write(f"Dados importados com sucesso para a tabela '{NOME_TABELA}'.\n")
            log_buffer.write(f"{len(df_para_banco)} linhas inseridas. {len(df_para_banco.columns)} colunas por linha.\n")
        else:
            log_buffer.write("Nenhum dado para importar, o DataFrame final para o banco ficou vazio.\n")

    except pd.errors.EmptyDataError:
        log_buffer.write(f"Erro: O arquivo CSV '{caminho_csv_param}' está vazio ao tentar importar.\n")
    except FileNotFoundError:
        log_buffer.write(f"Erro: Arquivo CSV '{caminho_csv_param}' NÃO ENCONTRADO ao tentar importar.\n")
    except ValueError as ve:
        log_buffer.write(f"Erro de Valor (ValueError) ao importar: {ve}\n")
    except Exception as e:
        log_buffer.write(f"Erro geral ao importar dados do CSV: {type(e).__name__} - {e}\n")
        log_buffer.write(traceback.format_exc() + "\n")

def executar_criacao_banco():
    """
    Função principal que executa todo o processo de criação do banco e importação.
    Retorna um dicionário com 'status' (string) e 'logs' (string).
    """
    log_stream = io.StringIO()
    original_stdout = sys.stdout  # Guarda o stdout original
    sys.stdout = log_stream      # Redireciona stdout para o nosso stream de log

    status_final = "Pendente"
    try:
        log_stream.write(f"Iniciando script para criar/popular o banco de dados: {NOME_BANCO_DADOS}\n")
        log_stream.write(f"Usando arquivo CSV de: {CAMINHO_CSV}\n")

        colunas_para_sql = obter_colunas_e_tipos_do_csv(CAMINHO_CSV, log_stream)

        if colunas_para_sql:
            conexao_db = None 
            try:
                conexao_db = sqlite3.connect(NOME_BANCO_DADOS)
                log_stream.write(f"Conectado ao banco de dados '{NOME_BANCO_DADOS}' com sucesso.\n")
                
                tabela_criada_com_sucesso = criar_tabela(conexao_db, colunas_para_sql, log_stream)
                
                if tabela_criada_com_sucesso:
                    importar_dados_do_csv(conexao_db, CAMINHO_CSV, colunas_para_sql, log_stream)
                    # Verifica se a importação gerou algum log de erro específico, apesar da tabela ter sido criada
                    if "ERRO:" in log_stream.getvalue().split(f"Tabela '{NOME_TABELA}' criada/recriada com sucesso")[-1]:
                        status_final = "Sucesso na criação da tabela, mas com erros na importação de dados."
                    else:
                        status_final = "Operação concluída com sucesso."
                else:
                    log_stream.write("Importação de dados abortada porque a criação da tabela falhou.\n")
                    status_final = "Falha na criação da tabela."
            
            except sqlite3.Error as e_sqlite_main:
                log_stream.write(f"ERRO SQLite no processo principal: {e_sqlite_main}\n")
                status_final = f"Falha SQLite: {e_sqlite_main}"
            except Exception as e_main:
                log_stream.write(f"ERRO Geral no processo principal: {type(e_main).__name__} - {e_main}\n")
                log_stream.write(traceback.format_exc() + "\n")
                status_final = f"Falha Geral: {e_main}"
            finally:
                if conexao_db:
                    conexao_db.close()
                    log_stream.write(f"Conexão com o banco de dados '{NOME_BANCO_DADOS}' fechada.\n")
        else:
            log_stream.write("Processo abortado: não foi possível determinar a estrutura da tabela a partir do CSV.\n")
            status_final = "Falha: Estrutura do CSV indeterminada ou CSV não encontrado."
        
        log_stream.write("Script de criação/população do banco finalizado.\n")

    except Exception as e_super_main: # Captura qualquer exceção no nível mais alto da função
        log_stream.write(f"ERRO CRÍTICO INESPERADO em executar_criacao_banco: {type(e_super_main).__name__} - {e_super_main}\n")
        log_stream.write(traceback.format_exc() + "\n")
        status_final = f"Erro crítico inesperado: {e_super_main}"
    finally:
        sys.stdout = original_stdout  # Restaura o stdout original

    return {"status": status_final, "logs": log_stream.getvalue()}

if __name__ == '__main__':
    # Este bloco só será executado se você rodar "python criar_banco.py" diretamente
    print("Executando criar_banco.py como script principal...")
    resultado_execucao = executar_criacao_banco()
    print("\n--- LOGS COMPLETOS DA EXECUÇÃO ---")
    print(resultado_execucao["logs"])
    print(f"--- STATUS FINAL DA EXECUÇÃO: {resultado_execucao['status']} ---")