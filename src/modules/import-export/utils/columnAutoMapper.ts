/**
 * File: columnAutoMapper.ts
 *
 * Responsabilidade:
 * Reconhecer e mapear automaticamente as colunas extraídas de um
 * arquivo (Excel, CSV, etc.) para os campos internos do sistema,
 * baseando-se em heurísticas, comparação de strings e dicionário de sinônimos.
 *
 * Principais funções:
 * - autoMapColumns(columns: string[]): Record<string, string>
 *
 * Como ele se conecta ao sistema:
 * Usado logo após a leitura inicial (preview) do arquivo. Se fiquem
 * colunas não mapeadas, o fluxo segue para o Modal de Mapeamento Manual.
 */

// Dicionário de sinônimos mapeando possíveis nomes de colunas no Excel
// para os nomes dos campos do sistema.
const DICTIONARY: Record<string, string[]> = {
  // Company fields
  company: ['empresa', 'company', 'nome da empresa', 'razao social', 'razão social', 'organization', 'organização'],
  name: ['nome', 'name', 'nome completo', 'first name', 'fullname'],
  email: ['email', 'e-mail', 'correio eletronico', 'email address'],
  phone: ['telefone', 'phone', 'tel', 'telefone principal', 'phone number', 'telefone fixo'],
  website: ['website', 'site', 'url', 'web', 'pagina web', 'página web'],
  address: ['address', 'endereco', 'endereço', 'rua', 'logradouro'],
  city: ['city', 'cidade', 'municipio', 'município'],
  state: ['state', 'estado', 'uf', 'provincia', 'província'],
  country: ['country', 'pais', 'país', 'nacao', 'nação'],
  zipcode: ['zipcode', 'cep', 'zip', 'codigo postal', 'código postal', 'postal code'],
  
  // Contact specific fields
  mobile: ['celular', 'mobile', 'telefone celular', 'whatsapp', 'whats'],
  position: ['position', 'cargo', 'funcao', 'função', 'job title', 'title', 'role'],
};

/**
 * Normaliza uma string para comparação: converte para minúsculas,
 * remove acentos e espaços extras nas extremidades.
 */
const normalizeString = (str: string): string => {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove acentos
    .trim();
};

/**
 * Tenta mapear uma lista de colunas recebidas para os campos conhecidos
 * pelo sistema, usando o dicionário.
 * 
 * @param columns Lista de colunas lidas do arquivo (ex: ["Nome", "TELEFONE"])
 * @returns Um objeto onde a chave é o nome original da coluna no Excel e
 *          o valor é a chave do sistema (ex: { "Nome": "name" }).
 */
export const autoMapColumns = (columns: string[]): Record<string, string> => {
  const mapping: Record<string, string> = {};

  console.log('[AutoMapper] Iniciando mapeamento automático para colunas:', columns);

  columns.forEach((col) => {
    const normalizedCol = normalizeString(col);
    let mappedField = '';

    // Procura no dicionário
    for (const [systemField, synonyms] of Object.entries(DICTIONARY)) {
      if (synonyms.some((synonym) => normalizeString(synonym) === normalizedCol)) {
        mappedField = systemField;
        break; // Achou a correspondência
      }
    }

    if (mappedField) {
      mapping[col] = mappedField;
      console.log(`[AutoMapper] Coluna "${col}" mapeada para "${mappedField}"`);
    } else {
      console.log(`[AutoMapper] Coluna "${col}" não reconhecida automaticamente.`);
    }
  });

  return mapping;
};
