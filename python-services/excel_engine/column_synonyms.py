"""
column_synonyms.py

Dicionário para normalizar e encontrar sinônimos de colunas.
Ajuda o Fuzzy Matching a identificar campos comuns mesmo quando
escritos de maneiras diferentes (abreviações, português/inglês, etc).

✅ REFATORADO: "contact_name" agora tem PRIORIDADE sobre "first_name"
para evitar confusão entre "Nome" (completo) vs "Primeiro Nome".
"""

SYNONYMS = {
    # CONTATOS - contact_name COM PRIORIDADE
    # 🔴 PRIORIDADE ALTA: "Nome" sem qualificador = Nome Completo
    "contact_name": [
        "nome completo",     # 🔴 Explícito - prioridade máxima
        "full_name",         # Inglês
        "contact_name",      # Exato
        "nome",              # Genérico - pega "Nome" sozinho (antes de first_name!)
        "person",
        "display_name",
        "compact_name",
        "contato",
        "nome do contato"
    ],
    
    "first_name": [
        "first_name",        # Apenas variações EXPLÍCITAS de primeiro nome
        "primeiro_nome",
        "primeiro nome",
        "fname"
    ],
    
    "last_name": [
        "last_name",
        "sobrenome",
        "ultimo_nome",
        "sobrenome completo",
        "lname"
    ],
    
    "email": [
        "email",
        "e-mail",
        "mail",
        "e_mail",
        "correio_eletronico",
        "email_address",
        "email_principal"
    ],
    
    "phone": [
        "phone",
        "telefone",
        "tel",
        "mobile",
        "celular",
        "cel",
        "whatsapp",
        "whats",
        "fone",
        "telephone"
    ],
    
    # EMPRESAS
    "company_name": [
        "company",
        "empresa",
        "organization",
        "org",
        "business",
        "employer",
        "workplace",
        "nome_fantasia",
        "razao_social",
        "company_name",
        "nome empresa",
        "nome da empresa"
    ],
    
    "website": [
        "website",
        "site",
        "web",
        "url",
        "domain",
        "dominio",
        "homepage",
        "site_url"
    ],
    
    # ENDEREÇO MISTO
    "address": [
        "address",
        "endereco",
        "endereço",
        "rua",
        "street",
        "local",
        "location",
        "endereco_completo"
    ],
    
    "city": [
        "city",
        "cidade",
        "municipio",
        "localidade"
    ],
    
    "state": [
        "state",
        "estado",
        "uf",
        "provincia",
        "region",
        "regiao"
    ],
    
    "zip": [
        "zip",
        "cep",
        "postal",
        "postal_code",
        "zipcode",
        "codigo_postal"
    ]
}

def get_base_synonyms():
    return SYNONYMS
