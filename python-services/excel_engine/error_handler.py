"""
error_handler.py

Responsável por formatação de erros amigáveis ao usuário.
Cada erro sai com:
- Mensagem clara
- Detalhes técnicos (apenas para debug)
- Sugestões de ação
- Link para documentação/template
"""

import logging
from typing import List, Optional, Dict, Any

logger = logging.getLogger(__name__)

class ImportError:
    """Estrutura padronizada de erro com sugestões"""
    
    def __init__(
        self,
        error_code: str,
        message: str,
        details: str = "",
        suggestions: List[str] = None,
        action_url: str = None,
        http_status: int = 400
    ):
        self.error_code = error_code
        self.message = message
        self.details = details
        self.suggestions = suggestions or []
        self.action_url = action_url
        self.http_status = http_status

    def to_dict(self) -> Dict[str, Any]:
        """Converte para resposta JSON"""
        return {
            "error": True,
            "errorCode": self.error_code,
            "message": self.message,
            "details": self.details,
            "suggestions": self.suggestions,
            "actionUrl": self.action_url,
        }


class ErrorCatalog:
    """Catálogo padronizado de erros possíveis na importação"""
    
    @staticmethod
    def empty_file() -> ImportError:
        return ImportError(
            error_code="EMPTY_FILE",
            message="Arquivo vazio",
            details="O arquivo enviado não contém dados ou está corrompido.",
            suggestions=[
                "Verifique se o arquivo foi salvo corretamente",
                "Tente baixar o modelo padrão",
                "Procure usar UTF-8 como encoding"
            ],
            action_url="/import-template"
        )
    
    @staticmethod
    def invalid_format(filename: str) -> ImportError:
        return ImportError(
            error_code="INVALID_FORMAT",
            message="Formato de arquivo não suportado",
            details=f"Arquivo '{filename}' tem extensão não reconhecida.",
            suggestions=[
                "Use arquivo formato: Excel (.xlsx, .xls) ou CSV (.csv)",
                "Se está em outro formato, converta para Excel primeiro",
                "Baixe o modelo padrão como referência"
            ],
            action_url="/import-template"
        )
    
    @staticmethod
    def no_headers() -> ImportError:
        return ImportError(
            error_code="NO_HEADERS",
            message="Arquivo sem cabeçalhos estruturados",
            details="O sistema não conseguiu identificar os nomes das colunas.",
            suggestions=[
                "A primeira linha deve conter nomes de coluna",
                "Não deixe linhas em branco no início",
                "Use o modelo padrão como referência"
            ],
            action_url="/import-template"
        )
    
    @staticmethod
    def encoding_error(filename: str, encoding_used: str) -> ImportError:
        return ImportError(
            error_code="ENCODING_ERROR",
            message="Possível problema de acentuação no arquivo",
            details=f"Arquivo foi processado como {encoding_used}. Caracteres acentuados podem estar corrompidos.",
            suggestions=[
                "Salve o arquivo com encoding UTF-8",
                "Se está usando Excel, simplesmente resalve e reenvie",
                "Se está usando CSV, abra com editor de texto e salve como UTF-8"
            ]
        )
    
    @staticmethod
    def csv_delimiter_error() -> ImportError:
        return ImportError(
            error_code="CSV_DELIMITER_ERROR",
            message="Não consegui detectar a estrutura do CSV",
            details="O arquivo CSV não usa delimitadores recognizíveis (,;|\\t).",
            suggestions=[
                "Verifique se o CSV usa vírgula (,) como separador",
                "Se usa outro separador, resalve com vírgula",
                "Ou converta para Excel (.xlsx) e reenvie"
            ],
            action_url="/import-template"
        )
    
    @staticmethod
    def duplicate_columns() -> ImportError:
        return ImportError(
            error_code="DUPLICATE_COLUMNS",
            message="Arquivo tem colunas duplicadas",
            details="Foram detectadas duas ou mais colunas com o mesmo nome.",
            suggestions=[
                "Renomeie as colunas duplicadas no arquivo",
                "Use nomes descritivos (ex: 'Email', 'Email Alternativo')",
                "Reenvie o arquivo corrigido"
            ]
        )
    
    @staticmethod
    def row_limit_exceeded(max_rows: int) -> ImportError:
        return ImportError(
            error_code="ROW_LIMIT_EXCEEDED",
            message=f"Arquivo tem mais de {max_rows} linhas",
            details=f"Por limitação de sistema, importações devem ter no máximo {max_rows} registros.",
            suggestions=[
                "Divida o arquivo em partes menores",
                "Importe uma parte de cada vez",
                "Entre em contato com suporte se precisa de limite maior"
            ]
        )
    
    @staticmethod
    def file_size_exceeded(max_mb: int) -> ImportError:
        return ImportError(
            error_code="FILE_TOO_LARGE",
            message=f"Arquivo que pesa mais de {max_mb}MB",
            details="Limite de tamanho de arquivo foi excedido.",
            suggestions=[
                "Reduza o tamanho do arquivo",
                "Divida em múltiplos arquivos menores",
                "Remova colunas desnecessárias"
            ]
        )
    
    @staticmethod
    def parsing_error(details: str) -> ImportError:
        return ImportError(
            error_code="PARSING_ERROR",
            message="Erro ao processar arquivo",
            details=details,
            suggestions=[
                "Verifique a formatação do arquivo",
                "Tente salvar em UTF-8",
                "Baixe e use o modelo padrão como referência"
            ],
            action_url="/import-template"
        )
    
    @staticmethod
    def validation_error(invalid_rows: int, issues: str) -> ImportError:
        return ImportError(
            error_code="VALIDATION_ERROR",
            message=f"Arquivo tem {invalid_rows} linhas com erro(s)",
            details=f"Problemas encontrados: {issues}",
            suggestions=[
                "Revise a preview para ver quais linhas têm erro",
                "Corrija no arquivo e reenvie",
                "Ou procure por um padrão nos erros"
            ]
        )
    
    @staticmethod
    def vcard_parsing_error() -> ImportError:
        return ImportError(
            error_code="VCARD_ERROR",
            message="Erro ao processar arquivo vCard",
            details="O arquivo .vcf não está em formato válido.",
            suggestions=[
                "Verifique se o arquivo é vCard válido",
                "Tente exportar o vCard novamente da fonte original",
                "Ou use CSV/Excel como alternativa"
            ]
        )
    
    @staticmethod
    def server_error(error_id: str = None) -> ImportError:
        return ImportError(
            error_code="SERVER_ERROR",
            message="Erro interno do servidor",
            details=f"Ocorreu um erro inesperado. ID: {error_id or 'UNKNOWN'}",
            suggestions=[
                "Tente novamente em alguns instantes",
                "Se o problema persistir, entre em contato com suporte",
                f"Mencione o código de erro: {error_id or 'N/A'}"
            ],
            http_status=500
        )


def handle_file_validation_error(fve_message: str, fve_details: str) -> ImportError:
    """Mapeia FileValidationError genérico para erro amigável específico"""
    
    msg_lower = fve_message.lower()
    details_lower = fve_details.lower()
    
    # Tenta detectar tipo de erro pela mensagem
    if "vazio" in msg_lower or "empty" in msg_lower:
        return ErrorCatalog.empty_file()
    elif "arquivo inválido" in msg_lower and "extensão" in details_lower:
        return ErrorCatalog.invalid_format(fve_details.split(": ")[-1])
    elif "cabeçalho" in msg_lower or "header" in msg_lower:
        return ErrorCatalog.no_headers()
    elif "csv" in msg_lower and "delimiter" in details_lower:
        return ErrorCatalog.csv_delimiter_error()
    elif "duplicad" in msg_lower:
        return ErrorCatalog.duplicate_columns()
    else:
        return ErrorCatalog.parsing_error(fve_details)


def wrap_with_error_suggestions(error_response: Dict[str, Any]) -> Dict[str, Any]:
    """
    Wrapper que pega uma resposta de erro e adiciona sugestões
    se não tiver sido feito já
    """
    if not error_response.get("suggestions"):
        error_response["suggestions"] = [
            "Você pode baixar o modelo padrão para referência",
            "Consulte o botão '?' para mais informações"
        ]
        error_response["actionUrl"] = "/import-template"
    
    return error_response
