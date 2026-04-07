"""
mapping_memory.py

Módulo do backend responsável por gerenciar a inteligência da "memória" de mapeamento.
Lê as memórias aprendidas (enviadas pelo payload do frontend) e aplica isso como prioridade.
"""
import logging

logger = logging.getLogger(__name__)

def apply_memory(file_columns: list, memory_dict: dict) -> dict:
    """
    Passo 1 do fluxo de mapeamento.
    Aplica a memória aprendida antes do fuzzy matching.
    `memory_dict` vem do frontend e mapeia "excel_column" -> "system_field"
    """
    mapping = {}
    if not memory_dict:
        return mapping
        
    for col in file_columns:
        clean_col = str(col).lower().strip()
        
        # Verifica se o clean_col existe diretamente na memória enviada (geralmente chave salva vai estar lower/trim ou exata)
        found = False
        for mem_key, mem_val in memory_dict.items():
            if str(mem_key).lower().strip() == clean_col:
                mapping[col] = mem_val
                logger.info(f"[IMPORT ENGINE] memory_match: {col} -> {mem_val}")
                found = True
                break
                
    return mapping
