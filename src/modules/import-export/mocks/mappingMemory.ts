/**
 * /mocks/mappingMemory.ts
 * 
 * Simula o banco de dados armazenando o aprendizado de mapping dos usuários
 * para que o sistema não dependa sempre do algoritmo de fuzzy.
 */

// Memória em "banco" mockado
let inMemoryMapping: Record<string, string> = {
    // Exemplo de pré-treino
    "compact_name": "contact_name",
    "empresa": "company_name"
};

/**
 * Lê todos os mappings aprendidos até o momento.
 */
export const getMappingMemory = (): Record<string, string> => {
    return { ...inMemoryMapping };
};

/**
 * Salva novos mappings definidos manualmente pelo usuário no modal.
 * 
 * @param newMappings Dicionário com key = coluna_excel_lower, value = system_field
 */
export const saveMappingMemory = (newMappings: Record<string, string>) => {
    inMemoryMapping = {
        ...inMemoryMapping,
        ...newMappings
    };
    console.log('[MappingMemory] Memória atualizada:', inMemoryMapping);
};
