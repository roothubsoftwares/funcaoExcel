"""
entity_detector.py

Módulo responsável por analisar o DataFrame para detecção automática.
Com base no nome das colunas ou até mesmo pequenas amostras (se aprofundado),
conclui se o arquivo importa contatos, empresas ou ambos.
"""
import pandas as pd
import logging

logger = logging.getLogger(__name__)

# Palavras chaves fortes por entidade
CONTACT_HINTS = [
    "name", "nome", "contact", "person", "first_name", 
    "last_name", "email", "mobile", "phone", "sobrenome", "celular"
]

COMPANY_HINTS = [
    "company", "empresa", "organization", "business", 
    "employer", "website", "domain", "razao_social", "nome_fantasia", "cnpj"
]

def detect_entities(df: pd.DataFrame) -> dict:
    """
    Retorna quais entidades parecem estar nesse arquivo
    olhando apenas os nomes de coluna em minúsculo e sem acentos baseicos.
    """
    columns_lower = [str(c).lower().strip() for c in df.columns]
    
    has_contact = False
    has_company = False
    
    for col in columns_lower:
        # Se achar pelo menos 1 match forte pra contato, ativamos (podemos refinar pra exigir mais dps)
        if any(hint in col for hint in CONTACT_HINTS):
            has_contact = True
            
        if any(hint in col for hint in COMPANY_HINTS):
            has_company = True
            
    # Fallback se não detectar nada (ex: tabela genérica)
    # Assumimos temporariamente Contato se houver algo mínimo, mas é bom ter flags
    if not has_contact and not has_company:
        has_contact = True 
        
    logger.info(f"[IMPORT ENGINE] entity_detected: contacts={has_contact}, companies={has_company}")
    
    return {
        "contacts": has_contact,
        "companies": has_company
    }
