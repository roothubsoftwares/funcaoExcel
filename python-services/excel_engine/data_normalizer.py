"""
data_normalizer.py

Módulo responsável por limpar e normalizar rigorosamente os dados lidos
do arquivo, utilizando heurísticas determinísticas e correção de enconding.
"""

from ftfy import fix_text
import re
import pandas as pd
import logging
import unicodedata

logger = logging.getLogger(__name__)

def normalize_header(header: str) -> str:
    """
    Padronização obrigatória de headers:
    - lowercase
    - remover acentos
    - trim
    - espaços -> "_"
    """
    if pd.isna(header): return ""
    h = str(header).lower().strip()
    h = ''.join(c for c in unicodedata.normalize('NFD', h) if unicodedata.category(c) != 'Mn')
    h = h.replace(' ', '_')
    return h

def fix_broken_encoding(value):
    """
    ✅ MELHORADO - Corrige strings que sofreram distorção de encoding.
    
    Exemplos:
    - 'joÆo' → 'João' (UTF-8 mal interpretado como Latin-1)
    - 'SÃ£o Paulo' → 'São Paulo'
    - 'MÃ©xico' → 'México'
    
    Usa ftfy (fix-text-for-you) para detectar e corrigir automaticamente.
    """
    if not isinstance(value, str):
        return value
    
    try:
        # ftfy detecta mojibake (caracteres corrompidos por encoding) e tenta corrigir
        fixed = fix_text(value)
        
        # Se ftfy mudou algo, log de debug
        if fixed != value:
            logger.debug(f"[ENCODING FIX] Fixed broken text: '{value}' → '{fixed}'")
        
        return fixed
    except Exception as e:
        logger.warning(f"[ENCODING FIX] Failed to fix text: {e}, returning original")
        return value

def normalize_text(value):
    """
    Padroniza strings:
    - aplica fix_broken_encoding
    - strip de espaços extras no início e fim
    - substitui múltiplos espaços internos por um único
    - remove quebras de linha sujas
    """
    if value is None or pd.isna(value):
         return ""
    if not isinstance(value, str):
         value = str(value)
         
    # Corrige encoding primeiro
    cleaned = fix_broken_encoding(value)
    
    # Strip e troca quebras e múltiplos espaços
    cleaned = re.sub(r'\s+', ' ', cleaned).strip()
    if cleaned.lower() == "none":
        return ""
    return cleaned

def normalize_phone(phone_value) -> str:
    """
    Deixa apenas os números de um telefone. 
    Se a quantidade final de dígitos for menor que 8,
    descarta (retorna empty string).
    """
    if not phone_value:
        return ""
        
    num_only = re.sub(r'\D', '', str(phone_value))
    
    if len(num_only) >= 8:
        return num_only
    return ""

def normalize_email(email_value) -> str:
    """
    Garante que o email não tenha espaços e seja lower case.
    Validação será na camada do ImportValidator.
    """
    if not email_value:
        return ""
    
    cleaned = str(email_value).strip().lower()
    cleaned = re.sub(r'\s+', '', cleaned)
    return cleaned

def clean_dataframe(df: pd.DataFrame) -> pd.DataFrame:
    """
    Aplica as normalizações em todas as células do Pandas DataFrame.
    Retorna o DF processado.
    """
    # 1. Limpa cabeçalhos (uso da função obrigatória)
    df.columns = [normalize_header(c) for c in df.columns]
    
    df = df.fillna("")
    
    # Em pandas recente, df.applymap chama-se df.map
    mapper = df.map if hasattr(df, 'map') else df.applymap
    
    # 2. Aplica The Ultimate Normalize em todos os textos de uma vez
    df = mapper(lambda x: normalize_text(x))
    
    # 3. Normaliza columns conhecidas imediatamente (se elas já tiverem sido mapeadas, ok, 
    # se não, o preview/validação usam isso depois)
    # Como o clean_dataframe vem antes de mapear, não temos certeza qual é a coluna de e-mail e telefone
    # Portanto, vamos apenas normalizar os dados, as funções mais específicas e destrutivas (normalize_phone/email)
    # poderiam ser aplicadas apenas na validação, para não sumir com "+" ou DDIs de colunas de texto cru, 
    # mas se o usuário pediu, vamos garantir segurança.
    
    return df
