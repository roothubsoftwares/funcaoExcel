/**
 * File: importMappingService.ts
 *
 * Responsabilidade:
 * Coordenar a fase de validação inteligente dos dados importados contra
 * os campos mapeados, além de inserir os dados válidos no Mock Database.
 * Não bloqueia a importação por campos opcionais vazios, apenas registra warnings.
 *
 * Principais funções:
 * - processImport(rows, mapping, entityType)
 * 
 * Fluxo/Conexão:
 * Recebe as linhas processadas (preview da tabela) e o mapa de colunas do usuário.
 * Valida linha a linha. Se for válida, chama createCompany/createContact.
 * Retorna os resultados e estatísticas para alimentar a tela de ImportResultSummary.
 */

import { createCompany, createContact, Company, Contact } from '../mocks/importMockDatabase';

export interface ImportResult {
  companiesImported: number;
  contactsImported: number;
  ignoredRows: number;
  warnings: string[];
}

/**
 * Aplica o mapeamento para transformar uma linha do Excel num objeto do sistema
 */
const mapRowToEntity = (row: any, mapping: Record<string, string>): Record<string, any> => {
  const entityData: Record<string, any> = {};
  for (const [excelCol, systemField] of Object.entries(mapping)) {
    // Acessa o valor da coluna correspondente na linha do arquivo
    if (systemField !== 'ignore' && row[excelCol] !== undefined && row[excelCol] !== null) {
      entityData[systemField] = String(row[excelCol]).trim();
    }
  }
  return entityData;
};

/**
 * Processa as linhas importadas de acordo com as regras de negócios
 *
 * @param rows Array de objetos (linhas lidas do arquivo JSON pelo Python/Frontend)
 * @param mapping O dicionário de mapeamento definido pelo AutoMapper e Modal (ex: { "Nome da Empresa": "name" })
 * @param entityType Se estamos importando empresas ou contatos (no futuro: 'company', 'contact' ou ambos)
 */
export const processImport = (
  rows: any[],
  mapping: Record<string, string>,
  entityType: 'company' | 'contact'
): ImportResult => {
  const result: ImportResult = {
    companiesImported: 0,
    contactsImported: 0,
    ignoredRows: 0,
    warnings: []
  };

  rows.forEach((row, index) => {
    const rowNumber = index + 2; // Considerando linha 1 = cabeçalho no Excel original
    const entityData = mapRowToEntity(row, mapping);

    if (entityType === 'company') {
      // Validação Company
      if (!entityData.company_name || entityData.company_name === '') {
        const msg = `Empresa sem nome encontrada na linha ${rowNumber}. Importação ignorada para essa linha.`;
        console.warn(msg);
        result.warnings.push(msg); 
        result.ignoredRows++;
        return; // Pula esta linha
      }
      
      // Regra 4: Criar empresa mínima se houver apenas o nome.
      if (!entityData.status) {
         entityData.status = "incomplete_profile";
      }

      // Verifica campos opcionais
      const missingOptionals = [];
      if (!entityData.email) missingOptionals.push('email');
      if (!entityData.phone) missingOptionals.push('telefone');
      if (!entityData.address) missingOptionals.push('endereço');
      if (!entityData.website) missingOptionals.push('website');

      if (missingOptionals.length > 0) {
        const msg = `Empresa "${entityData.company_name}" importada sem ${missingOptionals.join(', ')}. Você poderá completar os dados depois. (Linha ${rowNumber})`;
        result.warnings.push(msg);
      }

      // Salva no Mock
      createCompany(entityData as Company);
      result.companiesImported++;

    } else if (entityType === 'contact') {
      // Validação Contact
      // Regra 5: Contato só deve ser ignorado se contact_name for vazio
      if (!entityData.contact_name || entityData.contact_name === '') {
        const msg = `Contato sem nome encontrado na linha ${rowNumber}. Importação ignorada para essa linha.`;
        console.warn(msg);
        result.warnings.push(msg);
        result.ignoredRows++;
        return; // Pula esta linha
      }

      const missingOptionals = [];
      if (!entityData.email) missingOptionals.push('email');
      if (!entityData.phone && !entityData.mobile) missingOptionals.push('telefone/celular');
      
      if (missingOptionals.length > 0) {
        const msg = `Contato "${entityData.contact_name}" importado sem ${missingOptionals.join(', ')}. Você poderá completar os dados depois. (Linha ${rowNumber})`;
        result.warnings.push(msg);
      }

      // Salva no Mock
      createContact(entityData as Contact);
      result.contactsImported++;
    }
  });

  console.log('[ImportService] Processamento concluído:', result);
  return result;
};
