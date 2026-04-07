import { TaxonomyField } from './types';

export const TAXONOMY_COMPANY: TaxonomyField[] = [
    { key: 'company_name', label: 'Razão Social', type: 'string', required: true, entity: 'company', description: 'Nome oficial e legal da empresa' },
    { key: 'website', label: 'Website', type: 'string', required: false, entity: 'company', description: 'URL do site da empresa' },
    { key: 'cnpj', label: 'CNPJ', type: 'string', required: true, entity: 'company', description: 'Cadastro Nacional da Pessoa Jurídica (apenas Brasil)' },
    { key: 'email', label: 'E-mail', type: 'string', required: false, entity: 'company', description: 'E-mail corporativo da empresa' },
    { key: 'phone', label: 'Telefone', type: 'string', required: false, entity: 'company', description: 'Telefone da empresa' },
    { key: 'address', label: 'Endereço', type: 'string', required: false, entity: 'company', description: 'Endereço completo da empresa' },
];

export const TAXONOMY_CONTACT: TaxonomyField[] = [
    { key: 'contact_name', label: 'Nome Completo', type: 'string', required: true, entity: 'contact', description: 'Nome completo do contato' },
    { key: 'email', label: 'E-mail Principal', type: 'string', required: false, entity: 'contact', description: 'E-mail corporativo ou de contato primário' },
    { key: 'phone', label: 'Telefone', type: 'string', required: false, entity: 'contact', description: 'Telefone fixo (com ou sem DDI/DDD)' },
    { key: 'mobile', label: 'Celular', type: 'string', required: false, entity: 'contact', description: 'Celular/Whatsapp' },
    { key: 'position', label: 'Cargo', type: 'string', required: false, entity: 'contact', description: 'Cargo ou função na empresa' },
    { key: 'company_name', label: 'Empresa', type: 'string', required: false, entity: 'contact', description: 'Nome da empresa do contato' },
];

// Junção de contatos e empresas para consultas fáceis
export const FULL_TAXONOMY: TaxonomyField[] = [...TAXONOMY_COMPANY, ...TAXONOMY_CONTACT];
