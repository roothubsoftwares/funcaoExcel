/**
 * File: importMockDatabase.ts
 *
 * Responsabilidade:
 * Armazenar dados em memória para simular um banco de dados real
 * durante as fases iniciais de desenvolvimento do módulo de importação.
 * Isso garante que toda a persistência ocorra via mocks em memória,
 * mantendo o sistema testável.
 *
 * Principais funções:
 * - createCompany(data)
 * - createContact(data)
 * - listCompanies()
 * - listContacts()
 *
 * Como ele se conecta ao sistema:
 * O serviço de importação (importMappingService) chamará as funções
 * de criação após a validação bem-sucedida das linhas mapeadas.
 */

export interface Company {
  id?: string;
  company_name: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  zipcode?: string;
}

export interface Contact {
  id?: string;
  contact_name: string;
  email?: string;
  phone?: string;
  mobile?: string;
  position?: string;
  company_id?: string;
}

// Armazenamento em memória (mock database)
let companies: Company[] = [];
let contacts: Contact[] = [];

// Funções para Company
export const createCompany = (data: Company): Company => {
  const newCompany = {
    ...data,
    id: data.id || `comp_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
  };
  companies.push(newCompany);
  console.log('[Mock DB] Company created:', newCompany.company_name);
  return newCompany;
};

export const listCompanies = (): Company[] => {
  return [...companies];
};

export const clearCompanies = (): void => {
  companies = [];
};

// Funções para Contact
export const createContact = (data: Contact): Contact => {
  const newContact = {
    ...data,
    id: data.id || `cont_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
  };
  contacts.push(newContact);
  console.log('[Mock DB] Contact created:', newContact.contact_name);
  return newContact;
};

export const listContacts = (): Contact[] => {
  return [...contacts];
};

export const clearContacts = (): void => {
  contacts = [];
};
