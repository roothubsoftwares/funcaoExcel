/**
 * configurationService.ts
 * 
 * Responsável por gerenciar configurações globais de importação.
 * Permite que cada tenant/empresa customizador quais campos são obrigatórios.
 * 
 * Exemplo uso:
 *   const config = ConfigurationService.getInstance();
 *   config.setFieldRequired('email', true);  // Email vira obrigatório para este tenant
 *   config.isFieldRequired('email');  // true
 */

export interface FieldRequirementConfig {
  [fieldKey: string]: boolean;  // ex: { email: false, firstName: true }
}

export interface ImportConfig {
  fieldRequirements: FieldRequirementConfig;
  allowVCard: boolean;
  maxFileSizeMB: number;
  supportedFormats: string[];
  defaultTemplate: {
    hasExamples: boolean;
    language: 'pt-BR' | 'en' | 'es';
  };
}

class ConfigurationService {
  private static instance: ConfigurationService;
  private config: ImportConfig;

  private constructor() {
    // Configuração padrão (campo por campo customizável)
    this.config = {
      fieldRequirements: {
        // Contatos - apenas contact_name obrigatório
        contact_name: true,
        first_name: false,
        last_name: false,
        email: false,  // 🆕 EMAIL NÃO OBRIGATÓRIO POR PADRÃO
        phone: false,
        position: false,

        // Empresas
        company_name: true,
        website: false,
        cnpj: true,
      },
      allowVCard: true,
      maxFileSizeMB: 50,
      supportedFormats: ['csv', 'xlsx', 'xls', 'vcf'],
      defaultTemplate: {
        hasExamples: true,
        language: 'pt-BR',
      },
    };
  }

  static getInstance(): ConfigurationService {
    if (!ConfigurationService.instance) {
      ConfigurationService.instance = new ConfigurationService();
    }
    return ConfigurationService.instance;
  }

  /**
   * Define se um campo é obrigatório
   */
  setFieldRequired(fieldKey: string, required: boolean): void {
    this.config.fieldRequirements[fieldKey] = required;
  }

  /**
   * Verifica se um campo é obrigatório
   */
  isFieldRequired(fieldKey: string): boolean {
    return this.config.fieldRequirements[fieldKey] ?? false;
  }

  /**
   * Atualiza múltiplos requisitos de uma vez
   */
  updateFieldRequirements(requirements: FieldRequirementConfig): void {
    this.config.fieldRequirements = {
      ...this.config.fieldRequirements,
      ...requirements,
    };
  }

  /**
   * Retorna toda a configuração
   */
  getConfig(): ImportConfig {
    return { ...this.config };
  }

  /**
   * Faz reset para configuração padrão
   */
  resetToDefaults(): void {
    this.config.fieldRequirements = {
      firstName: true,
      lastName: false,
      email: false,
      phone: false,
      jobTitle: false,
      companyName: true,
      tradeName: false,
      cnpj: true,
      website: false,
    };
  }

  /**
   * Carrega configuração do backend (futuro: por tenant)
   */
  async loadFromBackend(): Promise<void> {
    try {
      const response = await fetch('/api/import/configuration');
      if (response.ok) {
        const data = await response.json();
        if (data.fieldRequirements) {
          this.updateFieldRequirements(data.fieldRequirements);
        }
      }
    } catch (error) {
      console.warn('Falha ao carregar configuração do backend, usando padrão', error);
    }
  }
}

export default ConfigurationService;
