"""
import_validator.py

Executa validações sobre as linhas da planilha de acordo com seu Tipo ou 
Lógica de Entidade (nome vazio, e-mail/empresa duplicada na própria planilha).
"""
import pandas as pd
import re
import logging

logger = logging.getLogger(__name__)

class ImportValidator:
    def __init__(self, df: pd.DataFrame, entities: dict, mapping: dict):
        self.df = df.copy() 
        self.entities = entities
        self.mapping = mapping
        self.total_rows = len(df)
        self.valid_contacts = 0
        self.valid_companies = 0
        self.invalid_rows = 0
        self.duplicates = 0
        self.ignored_rows = [] 
        self.warnings = []
        
        # Trackers de empresas em memória (Pandas & Dict Cache)
        self.empresa_cache = {}
        self.empresas_unicas_encontradas = 0
        
        # Trackers de duplicatas baseados em Set
        self.seen_emails = set()
        self.seen_phones = set()
        
    def _is_valid_email(self, email: str) -> bool:
        email = str(email).strip()
        return "@" in email and "." in email
        
    def _is_valid_phone(self, phone: str) -> bool:
        phone = re.sub(r'\D', '', str(phone))
        return len(phone) >= 8

    def profile_and_validate(self):
        """
        Aplica o mapping nas linhas cruas e decide baseado na linha MAPEADA.
        """
        for index, row in self.df.iterrows():
            row_num = index + 2
            
            raw_row = row.to_dict()
            mapped_row = {}
            for raw_col, val in raw_row.items():
                target_field = self.mapping.get(raw_col)
                if target_field:
                    raw_val = val
                    if pd.isna(val) or val is None:
                        parsed_val = ""
                    else:
                        parsed_val = str(val).strip()
                        if parsed_val.lower() == "none":
                            parsed_val = ""
                    
                    # Obrigatório: log de valor bruto da célula e após parsing
                    logger.debug(f"[ImportValidator] row={row_num} col='{raw_col}' field='{target_field}': raw='{raw_val}' -> parsed='{parsed_val}'")
                    mapped_row[target_field] = parsed_val
            
            is_contact_expected = self.entities.get("contacts")
            is_company_expected = self.entities.get("companies")
            
            # --- Regra e Normalização de Empresa (Cache e Deduplicação) ---
            comp_name = mapped_row.get("company_name", "")
            comp_cnpj = mapped_row.get("cnpj", "")
            company_is_valid = bool(comp_name)
            
            if company_is_valid:
                import unicodedata
                cnpj_normalizado = re.sub(r'\D', '', str(comp_cnpj))
                n = str(comp_name).lower().strip()
                nome_normalizado = ''.join(c for c in unicodedata.normalize('NFD', n) if unicodedata.category(c) != 'Mn')
                
                # Gera chave de prioridade
                chave_empresa = cnpj_normalizado if cnpj_normalizado else nome_normalizado
                
                # Cache em memória: mesmo arquivo não consulta múltiplas vezes
                if chave_empresa:
                    if chave_empresa in self.empresa_cache:
                        pass # Reutiliza nas próximas linhas, sem nova consulta
                    else:
                        self.empresa_cache[chave_empresa] = f"db_id_{self.empresas_unicas_encontradas}"
                        self.empresas_unicas_encontradas += 1
            
            # --- Regra Tolerante de Contato ---
            c_name = mapped_row.get("contact_name", "")
            c_phone = mapped_row.get("phone", "")
            c_email = mapped_row.get("email", "")
            
            has_valid_email = self._is_valid_email(c_email)
            has_valid_phone = self._is_valid_phone(c_phone)
            
            # Contato existe se houver nome válido e (telefone ou email)
            c_name_is_valid = bool(c_name and c_name.strip() != "")
            contact_is_valid = bool(c_name_is_valid and (has_valid_email or has_valid_phone))
            
            # --- Verifica se a linha como um todo é inválida ---
            line_is_invalid = False
            if is_contact_expected and is_company_expected:
                line_is_invalid = not contact_is_valid and not company_is_valid
            elif is_contact_expected:
                line_is_invalid = not contact_is_valid
            elif is_company_expected:
                line_is_invalid = not company_is_valid
            else:
                line_is_invalid = True 
                
            if line_is_invalid:
                self.invalid_rows += 1
                self.ignored_rows.append(f"Linha {row_num}: sem dados suficientes (nome ausente ou falto email/telefone)")
                continue

            # --- Detecção de Duplicidade Tolerante (Email / Phone) ---
            is_dup = False
            clean_email = c_email.strip().lower() if has_valid_email else ""
            clean_phone = re.sub(r'\D', '', str(c_phone)) if has_valid_phone else ""
            
            if clean_email:
                if clean_email in self.seen_emails:
                    is_dup = True
                self.seen_emails.add(clean_email)
                
            if clean_phone:
                if clean_phone in self.seen_phones:
                    is_dup = True
                self.seen_phones.add(clean_phone)
                
            if is_dup:
                self.duplicates += 1
                self.warnings.append(f"Linha {row_num}: registro tem contato duplicado na planilha")
            
            # --- Incrementar Estatísticas ---
            if is_contact_expected and contact_is_valid:
                self.valid_contacts += 1
            if is_company_expected and company_is_valid:
                self.valid_companies += 1

        return {
             "analyzedRows": self.total_rows,
             "validContacts": self.valid_contacts,
             "validCompanies": self.valid_companies,
             "duplicates": self.duplicates,
             "invalidRows": self.invalid_rows,
             # Para manter retrocompatibilidade com o app local Node
             "importedContacts": self.valid_contacts,
             "importedCompanies": self.valid_companies,
             "ignored": self.ignored_rows,
             "validationWarnings": self.warnings
        }
