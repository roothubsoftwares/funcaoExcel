"""
parser.py

Responsável por invocar o Pandas (pd.read_csv, pd.read_excel ou parser de vCard)
Extrai os headers, conta as linhas totais, valida a integridade, infere os tipos
das colunas e retorna amostra estruturada.
"""

import pandas as pd
import io
import re
import logging
import csv
from typing import Optional, Dict, Any, List
import vobject

from data_normalizer import clean_dataframe
from entity_detector import detect_entities
from auto_mapper import suggest_mapping
from import_validator import ImportValidator
from encoding import validate_encoding_integrity

# Configuração de Logger básica
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

class FileValidationError(Exception):
    def __init__(self, message: str, details: str):
        super().__init__(message)
        self.message = message
        self.details = details

def profile_column_types(df: pd.DataFrame) -> dict:
    """
    Analisa as primeiras 50 linhas preenchidas para inferir o tipo da coluna
    (text, email, phone, date, currency).
    """
    column_types = {}
    sample_df = df.head(50)
    
    email_pattern = re.compile(r"^[\w\.-]+@[\w\.-]+\.\w+$")
    phone_pattern = re.compile(r"^\+?[\d\s\-\(\)]{8,20}$")
    currency_pattern = re.compile(r"^(R\$|\$|€|£)?\s*-?[\d\.,]+$")
    date_pattern = re.compile(r"^\d{2,4}[-/]\d{2}[-/]\d{2,4}( \d{2}:\d{2}(:\d{2})?)?$")
    
    for col in sample_df.columns:
        values = sample_df[col].dropna().astype(str).tolist()
        values = [v.strip() for v in values if v.strip()]
        
        if not values:
            column_types[col] = "text"
            continue
            
        type_counts = {"email": 0, "phone": 0, "currency": 0, "date": 0, "text": 0}
        total_vals = len(values)
        
        for val in values:
            if email_pattern.match(val):
                type_counts["email"] += 1
            elif date_pattern.match(val):
                type_counts["date"] += 1
            elif phone_pattern.match(val) and sum(c.isdigit() for c in val) >= 8:
                type_counts["phone"] += 1
            elif currency_pattern.match(val) and any(c.isdigit() for c in val):
                type_counts["currency"] += 1
            else:
                type_counts["text"] += 1
                
        best_type = "text"
        max_ratio = 0
        for t, count in type_counts.items():
            ratio = count / total_vals
            if ratio > max_ratio and ratio > 0.5:
                max_ratio = ratio
                best_type = t
                
        column_types[col] = best_type
        
    return column_types

def parse_dataframe(file_content: bytes, filename: str, encoding: str, memory_dict: Optional[dict] = None) -> dict:
    """
    Identifica pelo nome/extensão o tipo do arquivo e consolida um dataframe
    do Pandas, extraindo a taxonomia inicial com tratamento para encoding.
    """
    original_name_lower = filename.lower()
    
    df = None
    
    try:
        if original_name_lower.endswith('.csv'):
            logger.info(f"[IMPORT ENGINE] file_type_detected: CSV")
            logger.info(f"[IMPORT ENGINE] encoding_to_use: {encoding}")
            
            # Usa o encoding detectado, com pd.read_csv em sep=None para detecção automática
            # de delimitador (vírgula ou ponto-e-vírgula - comum em CSVs brasileiros)
            try:
                df = pd.read_csv(
                    io.BytesIO(file_content),
                    encoding=encoding,  # 🆕 Usa encoding que foi detectado
                    sep=None,           # 🆕 Deixa Pandas detectar separador automaticamente
                    engine='python',    # Necessário para sep=None funcionar
                    dtype=str,          # Evita notação científica em números grandes (CPF, CNPJ)
                    keep_default_na=False,
                    on_bad_lines='skip'
                )
                used_encoding = encoding
                used_delimiter = df.delim_whitespace if hasattr(df, 'delim_whitespace') else 'auto-detected'
                logger.info(f"[IMPORT ENGINE] CSV lido com sucesso: encoding={used_encoding}, delimiter={used_delimiter}")
                
            except (UnicodeDecodeError, Exception) as csv_err:
                # Se falhar com encoding detectado, tenta cp1252 como fallback Brasil
                logger.warning(f"[IMPORT ENGINE] Falha com encoding {encoding}: {csv_err}. Tentando CP1252...")
                try:
                    df = pd.read_csv(
                        io.BytesIO(file_content),
                        encoding='cp1252',
                        sep=None,
                        engine='python',
                        dtype=str,
                        keep_default_na=False,
                        on_bad_lines='skip'
                    )
                    used_encoding = 'cp1252'
                    logger.info(f"[IMPORT ENGINE] CSV lido com sucesso via CP1252 (fallback)")
                except Exception as cp1252_err:
                    # Terceiro fallback: iso-8859-1
                    logger.warning(f"[IMPORT ENGINE] CP1252 também falhou: {cp1252_err}. Tentando ISO-8859-1...")
                    df = pd.read_csv(
                        io.BytesIO(file_content),
                        encoding='iso-8859-1',
                        sep=None,
                        engine='python',
                        dtype=str,
                        keep_default_na=False,
                        on_bad_lines='skip'
                    )
                    used_encoding = 'iso-8859-1'
                    logger.info(f"[IMPORT ENGINE] CSV lido com sucesso via ISO-8859-1 (fallback)")
            
            if df is None:
                raise FileValidationError("Falha ao processar CSV", "Não foi possível ler o arquivo com nenhum encoding suportado.")
                
            logger.info(f"[IMPORT ENGINE] encoding_used: {used_encoding}")
            
            
        elif original_name_lower.endswith(('.xlsx', '.xls')):
            logger.info(f"[IMPORT ENGINE] file_type_detected: EXCEL")
            df = pd.read_excel(io.BytesIO(file_content), dtype=str, keep_default_na=False)
            logger.info(f"[IMPORT ENGINE] encoding_used: binary-excel")
            
        elif original_name_lower.endswith('.vcf'):
            logger.info(f"[IMPORT ENGINE] file_type_detected: VCARD")
            text_content = file_content.decode(encoding, errors='replace')
            logger.info(f"[IMPORT ENGINE] encoding_used: {encoding}")
            
            vcards = vobject.readComponents(text_content)
            data_list = []
            
            for vcard in vcards:
                row = {}
                try:
                    # 📌 Nome (fn = formatted name)
                    row['contact_name'] = vcard.fn.value if hasattr(vcard, 'fn') else ""
                    
                    # 📌 Telefone - Pega o PRIMEIRO se houver múltiplos, com fallback
                    phones = []
                    if hasattr(vcard, 'tel_list'):
                        phones = [tel.value for tel in vcard.tel_list]
                    elif hasattr(vcard, 'tel'):
                        phones = [vcard.tel.value]
                    elif 'tel' in vcard.contents:
                        phones = [vcard.contents['tel'][0].value]
                    
                    row['phone'] = phones[0] if phones else ""
                    
                    # 📌 Email - Pega o PRIMEIRO se houver múltiplos, com fallback
                    emails = []
                    if hasattr(vcard, 'email_list'):
                        emails = [email.value for email in vcard.email_list]
                    elif hasattr(vcard, 'email'):
                        emails = [vcard.email.value]
                    elif 'email' in vcard.contents:
                        emails = [vcard.contents['email'][0].value]
                    
                    row['email'] = emails[0] if emails else ""
                    
                    # 📌 Organização/Empresa
                    company_name = ""
                    if hasattr(vcard, 'org'):
                        val = vcard.org.value
                        company_name = val[0] if isinstance(val, list) else val
                    elif 'org' in vcard.contents:
                        val = vcard.contents['org'][0].value
                        company_name = val[0] if isinstance(val, list) else val
                    
                    row['company_name'] = company_name or ""
                    
                    # 📌 Título/Cargo
                    row['job_title'] = ""
                    if hasattr(vcard, 'title'):
                        row['job_title'] = vcard.title.value
                    elif 'title' in vcard.contents:
                        row['job_title'] = vcard.contents['title'][0].value
                    
                    # 📌 Endereço completo (concatena componentes)
                    address = ""
                    if 'adr' in vcard.contents:
                        adr = vcard.contents['adr'][0].value
                        components = []
                        if hasattr(adr, 'street'):
                            components.append(adr.street)
                        if hasattr(adr, 'city'):
                            components.append(adr.city)
                        if hasattr(adr, 'region'):
                            components.append(adr.region)
                        if hasattr(adr, 'code'):
                            components.append(adr.code)
                        if hasattr(adr, 'country'):
                            components.append(adr.country)
                        
                        address = " ".join([c for c in components if c]).strip()
                    
                    row['address'] = address
                    
                    # 📌 Nota/Observações (se houver)
                    row['notes'] = ""
                    if hasattr(vcard, 'note'):
                        row['notes'] = vcard.note.value
                    
                except Exception as ve:
                    logger.warning(f"[VCARD] Erro ao processar vCard: {ve}")
                    # Mesmo com erro, adiciona a linha com o que foi possível extrair
                
                data_list.append(row)
            
            df = pd.DataFrame(data_list)
            # assegurar as colunas mínimas caso o dict esteja vazio
            if df.empty:
                df = pd.DataFrame(columns=['contact_name', 'phone', 'email', 'company_name', 'address'])

        else:
            raise FileValidationError("Arquivo inválido", f"Extensão não suportada: {filename}")
            
    except Exception as e:
        if isinstance(e, FileValidationError):
            raise e
        raise FileValidationError("Falha ao abrir o arquivo", f"O motor não conseguiu processar: {str(e)}")
    # Validações Base
    if df is None:
        raise FileValidationError("Arquivo inválido", "Falha crítica ao processar o formato do arquivo.")

    if df.empty and len(df.columns) == 0:
        raise FileValidationError("Arquivo inválido", "O arquivo possui formato mas está sem estrutura de cabeçalho.")

    if len(df.columns) == 0 or all(str(c).startswith("Unnamed") for c in df.columns):
        raise FileValidationError("Arquivo inválido", "Nenhum cabeçalho estruturado foi encontrado")

    # Inicializa lista de warnings e aplica checagens adicionais
    warnings = []
    if len(df.columns) != len(set(df.columns)):
        warnings.append("Detectamos colunas duplicadas. Isso pode causar conflito no mapeamento.")

    # Limpeza avançada via data_normalizer
    df = clean_dataframe(df)

    headers = list(df.columns)
    total_rows = len(df)

    logger.info(f"[IMPORT ENGINE] rows_detected: {total_rows}")
    logger.info(f"[IMPORT ENGINE] columns_detected: {len(headers)}")

    column_types = profile_column_types(df)

    # --- APPLIED INTELLIGENCE ---
    try:
        detected_entities = detect_entities(df)
        # detect_entities / suggest_mapping podem, em casos extremos, retornar None ou lançar.
        # Usar fallback defensivo caso retornem valores inesperados.
        try:
            suggested_mapping = suggest_mapping(headers, memory_dict)
        except Exception as sm_err:
            logger.error(f"[IMPORT ENGINE] suggest_mapping falhou: {sm_err}")
            suggested_mapping = {}

        try:
            validator = ImportValidator(df, detected_entities or {}, suggested_mapping or {})
            stats = validator.profile_and_validate()
            if not isinstance(stats, dict):
                logger.warning("[IMPORT ENGINE] ImportValidator retornou resultado inesperado, usando fallback de stats")
                stats = None
        except Exception as val_err:
            logger.error(f"[IMPORT ENGINE] ImportValidator falhou: {val_err}")
            stats = None

        # Integração segura: estende warnings caso existam validationWarnings
        if isinstance(stats, dict) and stats.get("validationWarnings"):
            try:
                warnings.extend(stats.get("validationWarnings") or [])
            except Exception:
                logger.warning("[IMPORT ENGINE] Não foi possível estender warnings com validationWarnings recebidas")

    except Exception as ai_err:
        import traceback
        logger.error(f"[IMPORT ENGINE] Erro na IA/Validação avançada: {ai_err}")
        logger.error(traceback.format_exc())
        detected_entities = {"contacts": True, "companies": True}
        suggested_mapping = {}
        stats = {
            "analyzedRows": total_rows,
            "validContacts": total_rows,
            "validCompanies": 0,
            "duplicates": 0,
            "invalidRows": 0,
            "importedContacts": total_rows,
            "importedCompanies": 0,
            "ignored": []
        }
        logger.info("[IMPORT ENGINE] Fallback de AI/Validator ativado devido a erro acima")

    # Defensive guarantees: garantir que variáveis essenciais existam e estejam no formato esperado
    if not isinstance(warnings, list):
        warnings = []

    if not isinstance(suggested_mapping, dict):
        suggested_mapping = {}

    if not isinstance(detected_entities, dict):
        detected_entities = {"contacts": True, "companies": True}

    if not isinstance(stats, dict):
        # stats pode ser None ou inválido — definir fallback consistente
        stats = {
            "analyzedRows": total_rows,
            "validContacts": 0,
            "validCompanies": 0,
            "duplicates": 0,
            "invalidRows": 0,
            "importedContacts": 0,
            "importedCompanies": 0,
            "ignored": []
        }
        logger.info("[IMPORT ENGINE] stats ausente/inválido — usando fallback padrão")

    preview_df = df.head(10)
    preview_rows = preview_df.to_dict(orient='records')

    logger.info(f"[IMPORT ENGINE] preview_generated: {len(preview_rows)} rows")

    # 🆕 Validação de Integridade de Encoding (apenas para CSV, não para Excel binário)
    if original_name_lower.endswith('.csv'):
        encoding_valid = validate_encoding_integrity(file_content, encoding)
        if not encoding_valid:
            warnings.append(f"⚠️ Arquivo pode ter caracteres corrompidos. Recomenda-se redownload do modelo padrão.")
        # Só avisa sobre encoding se NAO for UTF-8 E houver caracteres de substituição visíveis
        if encoding and encoding.upper() not in ('UTF-8', 'UTF8'):
            # Verifica se o preview possui o caractere de substituição Unicode (\ufffd)
            preview_text = " ".join(str(v) for row in preview_rows for v in row.values())
            if "\ufffd" in preview_text or "\ufffd" in str(preview_rows):
                warnings.append(f"ℹ️ Arquivo em encoding {encoding}. Se houver erros de acentuação, salve em UTF-8 e reenvie.")

    return {
        "fileName": filename,
        "headers": headers,
        "previewRows": preview_rows,
        "totalRows": total_rows,
        "columnTypes": column_types,
        "warnings": warnings,
        "detectedEntities": detected_entities,
        "suggestedMapping": suggested_mapping,
        "stats": {
        "analyzedRows": total_rows,
        "contactsImported": stats.get("validContacts", 0),
        "companiesImported": stats.get("validCompanies", 0),
        "ignoredRows": stats.get("invalidRows", 0),
        "ignoredDetails": stats.get("ignored", []),
        "warnings": stats.get("validationWarnings", [])
      }
    }
