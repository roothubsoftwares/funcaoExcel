"""
auto_mapper.py

Responsável pelo "auto-mapping" inteligente das colunas.
Usa RapidFuzz para encontrar as melhores correspondências entre os
cabeçalhos detectados no arquivo do usuário e os campos esperados (sinônimos).
"""
import logging
from rapidfuzz import fuzz, process
from column_synonyms import get_base_synonyms
from mapping_memory import apply_memory

logger = logging.getLogger(__name__)

# Campos taxonomia "alvo" que a UI Next.js espera por padrão.
# Isso garante compatibilidade com os tipos Mock no frontend.
# Em produção, seriam puxados da base.
EXPECTED_TAXONOMY_FIELDS = [
    # Contact
    "contact_name", "first_name", "last_name", "email", "phone",
    # Company
    "company_name", "website", "cnpj",
    # Misto/Outros
    "address", "city", "state", "zip"
]

def suggest_mapping(file_columns: list, memory_dict: dict | None = None) -> dict:
    """
    ✅ MELHORADO - Recebe list de headers do arquivo lido
    Retorna dicionário { "Nome": "contact_name", "E-mail": "email" ... }
    
    Estratégia de matching:
    1. Busca match exato (após normalização)
    2. Busca match em sinônimos respeitando ORDEM (priority-based)
    3. Usa fuzzy score > 85% para aceitar
    
    Exemplo:
        - "Nome" → "contact_name" (nome está em contact_name antes de first_name)
        - "Primeiro Nome" → "first_name" (match explícito)
    """
    mapping: dict = apply_memory(file_columns, memory_dict) if memory_dict else {}
    synonyms_dict = get_base_synonyms()
    
    for col in file_columns:
        if col in mapping:
            continue
        
        best_match = None
        best_score = 0
        matching_reasons = []
        
        clean_col = str(col).lower().strip()
        
        for canonical, synonyms_list in synonyms_dict.items():
            # 🔴 PRIORIDADE 1: Match exato na lista de sinônimos
            if clean_col in synonyms_list:
                best_match = canonical
                best_score = 100
                matching_reasons.append(f"Exact match in {canonical} synonyms")
                break  # Termina se encontrou exato
            
            # 🟡 PRIORIDADE 2: Fuzzy match dos sinônimos respeitando ordem
            # O índice no array importa! Sinônimos no início têm prioridade
            match_result = process.extractOne(clean_col, synonyms_list, scorer=fuzz.WRatio)
            
            if match_result:
                matched_str, score, idx = match_result
                
                # Aplica BOOST ao score se o sinônimo está no início da lista
                # Primeiro sinônimo (idx=0) merece boost de 10%, segundo (idx=1) 5%, etc
                position_boost = max(0, (len(synonyms_list) - idx) / len(synonyms_list)) * 15
                adjusted_score = score + position_boost
                
                if adjusted_score > best_score and adjusted_score >= 85:  # Aumentado de 80 para 85
                    best_score = adjusted_score
                    best_match = canonical
                    matching_reasons.append(
                        f"Fuzzy match '{matched_str}' in {canonical} (score={round(score, 1)}%, boosted={round(adjusted_score, 1)}%)"
                    )
        
        if best_match:
            mapping[col] = best_match
            log_msg = f"[IMPORT ENGINE] fuzzy_match: '{col}' → '{best_match}' (score={round(best_score, 1)}%)"
            if matching_reasons:
                log_msg += f" [{matching_reasons[-1]}]"
            logger.info(log_msg)
            
    return mapping
