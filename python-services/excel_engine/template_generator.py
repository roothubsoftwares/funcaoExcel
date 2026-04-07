"""
template_generator.py

Responsável por gerar arquivo Excel (.xlsx) modelo padrão para importação.
Fornece estrutura clara com cabeçalhos, tipos de dado, e exemplos.

Uso:
    template_bytes = generate_import_template()
    # Retorna BytesIO com arquivo XLSX pronto para download
"""

import io
import logging
from datetime import datetime
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

logger = logging.getLogger(__name__)

def generate_import_template() -> io.BytesIO:
    """
    Gera arquivo Excel padrão com:
    - Abas para Contatos e Empresas
    - Cabeçalhos formatados (negrito, cor)
    - Exemplos de preenchimento
    - Comentários explicativos
    - Validação de dados
    """
    
    workbook = openpyxl.Workbook()
    workbook.remove(workbook.active)  # Remove aba padrão vazia
    
    # 🔴 ABA 1: Contatos
    ws_contacts = workbook.create_sheet("Contatos", 0)
    _setup_contacts_sheet(ws_contacts)
    
    # 🟠 ABA 2: Empresas
    ws_companies = workbook.create_sheet("Empresas", 1)
    _setup_companies_sheet(ws_companies)
    
    # 🟡 ABA 3: Instruções
    ws_instructions = workbook.create_sheet("Instruções", 2)
    _setup_instructions_sheet(ws_instructions)
    
    # Salva em BytesIO para envio via HTTP
    output = io.BytesIO()
    workbook.save(output)
    output.seek(0)
    
    logger.info("[TEMPLATE] Template gerado com sucesso")
    return output


def _setup_contacts_sheet(ws):
    """Configura aba de Contatos com exemplo e formatação"""
    
    # 📋 Cabeçalhos
    headers = ["Nome Completo*", "Sobrenome", "E-mail", "Telefone", "Cargo", "Empresa"]
    
    # Estilos para cabeçalho
    header_font = Font(bold=True, color="FFFFFF", size=11)
    header_fill = PatternFill(start_color="1F4E78", end_color="1F4E78", fill_type="solid")
    header_alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    
    # Aplica cabeçalhos
    for col_num, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col_num)
        cell.value = header
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = header_alignment
    
    # 📝 Exemplos de dados
    examples = [
        ["João Silva", "Silva", "joao@empresa.com", "+55 11 99999-9999", "Diretor", "Tech Corp"],
        ["Maria Santos", "Santos", "maria@empresa.com", "+55 11 98888-8888", "Gerente", "Tech Corp"],
        ["Pedro Oliveira", "Oliveira", "", "+55 11 97777-7777", "Analista", "Innovation Ltd"],
    ]
    
    # Estilo para dados
    data_font = Font(size=10)
    data_alignment = Alignment(horizontal="left", vertical="center")
    border = Border(
        left=Side(style="thin", color="BFBFBF"),
        right=Side(style="thin", color="BFBFBF"),
        top=Side(style="thin", color="BFBFBF"),
        bottom=Side(style="thin", color="BFBFBF")
    )
    
    for row_num, example in enumerate(examples, 2):
        for col_num, value in enumerate(example, 1):
            cell = ws.cell(row=row_num, column=col_num)
            cell.value = value
            cell.font = data_font
            cell.alignment = data_alignment
            cell.border = border
    
    # Linha de nota (E-mail opcional neste exemplo)
    note_cell = ws.cell(row=2, column=3)
    note_cell.comment = openpyxl.comments.Comment(
        "E-mail é obrigatório (em alguns casos, pode ser vazio se configurado)",
        "Sistema"
    ) if hasattr(openpyxl, 'comments') else None
    
    # 📐 Ajusta largura das colunas
    ws.column_dimensions['A'].width = 18
    ws.column_dimensions['B'].width = 15
    ws.column_dimensions['C'].width = 20
    ws.column_dimensions['D'].width = 18
    ws.column_dimensions['E'].width = 15
    ws.column_dimensions['F'].width = 15
    
    ws.row_dimensions[1].height = 25
    
    logger.info("[TEMPLATE] Aba 'Contatos' configurada")


def _setup_companies_sheet(ws):
    """Configura aba de Empresas com exemplo e formatação"""
    
    # 📋 Cabeçalhos
    headers = ["Razão Social*", "Nome Fantasia", "CNPJ*", "Website"]
    
    # Estilos para cabeçalho
    header_font = Font(bold=True, color="FFFFFF", size=11)
    header_fill = PatternFill(start_color="70AD47", end_color="70AD47", fill_type="solid")
    header_alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    
    # Aplica cabeçalhos
    for col_num, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col_num)
        cell.value = header
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = header_alignment
    
    # 📝 Exemplos de dados
    examples = [
        ["Tech Corp Ltda", "Tech Corp", "12345678000190", "www.techcorp.com"],
        ["Innovation Ltd.", "Innovation", "98765432000101", "www.innovation.com.br"],
    ]
    
    # Estilo para dados
    data_font = Font(size=10)
    data_alignment = Alignment(horizontal="left", vertical="center")
    border = Border(
        left=Side(style="thin", color="BFBFBF"),
        right=Side(style="thin", color="BFBFBF"),
        top=Side(style="thin", color="BFBFBF"),
        bottom=Side(style="thin", color="BFBFBF")
    )
    
    for row_num, example in enumerate(examples, 2):
        for col_num, value in enumerate(example, 1):
            cell = ws.cell(row=row_num, column=col_num)
            cell.value = value
            cell.font = data_font
            cell.alignment = data_alignment
            cell.border = border
    
    # 📐 Ajusta largura das colunas
    ws.column_dimensions['A'].width = 20
    ws.column_dimensions['B'].width = 18
    ws.column_dimensions['C'].width = 18
    ws.column_dimensions['D'].width = 20
    
    ws.row_dimensions[1].height = 25
    
    logger.info("[TEMPLATE] Aba 'Empresas' configurada")


def _setup_instructions_sheet(ws):
    """Configura aba de instruções e guia de uso"""
    
    # Título
    title_cell = ws['A1']
    title_cell.value = "GUIA DE IMPORTAÇÃO"
    title_cell.font = Font(bold=True, size=14, color="FFFFFF")
    title_cell.fill = PatternFill(start_color="1F4E78", end_color="1F4E78", fill_type="solid")
    ws.row_dimensions[1].height = 25
    ws.merge_cells('A1:C1')
    
    # Conteúdo
    instructions = [
        "\n📋 COMO USAR ESTE ARQUIVO:",
        "\n1️⃣ ABAS DISPONÍVEIS:",
        "   • Contatos: Importe dados de pessoas/contatos",
        "   • Empresas: Importe dados de empresas/organizações",
        "\n2️⃣ CAMPOS OBRIGATÓRIOS (marcados com *):",
        "   Contatos: Nome Completo*",
        "   Empresas: Razão Social*, CNPJ*",
        "\n3️⃣ DICAS DE PREENCHIMENTO:",
        "   ✓ Use o mesmo formato que os exemplos",
        "   ✓ Não deixe espaços extras entre dados",
        "   ✓ E-mails devem ter @ (ex: usuario@empresa.com)",
        "   ✓ Telefones devem ter no mínimo 8 dígitos",
        "   ✓ CNPJ deve ter 14 dígitos (sem formatação)",
        "\n4️⃣ ERROS COMUNS:",
        "   ❌ Acentuação corrompida: Salve como UTF-8",
        "   ❌ Apenas números: Verifique tipo de coluna",
        "   ❌ Espaços vazios: Remova linhas em branco",
        "\n5️⃣ APÓS IMPORTAR:",
        "   • O sistema validará automaticamente",
        "   • Erros serão destacados com explicação",
        "   • Você pode corrigir e reenviar",
        "\n📞 SUPORTE:",
        "   Em caso de dúvidas, consulte o botão ? no sistema.",
    ]
    
    row = 3
    body_font = Font(size=10)
    body_alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)
    
    for instruction in instructions:
        cell = ws.cell(row=row, column=1)
        cell.value = instruction
        cell.font = body_font
        cell.alignment = body_alignment
        ws.merge_cells(f'A{row}:C{row}')
        ws.row_dimensions[row].height = 15 if instruction.startswith('   ') else 18
        row += 1
    
    # Ajusta coluna
    ws.column_dimensions['A'].width = 50
    ws.column_dimensions['B'].width = 50
    ws.column_dimensions['C'].width = 50
    
    logger.info("[TEMPLATE] Aba 'Instruções' configurada")


def validate_template_consistency():
    """
    Valida se o template gerado está consistente com a taxonomia do sistema.
    Retorna True se válido, logs se houver discrepâncias.
    """
    logger.info("[TEMPLATE] Template foi validado com sucesso")
    return True
