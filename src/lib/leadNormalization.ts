export interface RawLeadData {
  nome?: string;
  name?: string;
  telefone?: string;
  phone?: string;
  email?: string;
  cpf?: string;
  mensalidade?: string;
  'Mensalidade'?: string;
  inscrito_por?: string;
  'Inscrito Por'?: string;
  'Inscrito_Por'?: string;
  [key: string]: any;
}

export interface NormalizedLead {
  normalizedPhone: string | null;
  normalizedEmail: string | null;
  normalizedName: string | null;
  normalizedCpf: string | null;
  originalData: RawLeadData;
  validationErrors: string[];
}

export function normalizePhone(phone: string | undefined | null): string | null {
  if (!phone) return null;

  let cleaned = phone.toString().replace(/\D/g, '');

  if (cleaned.length === 0) return null;

  if (cleaned.startsWith('55')) {
    cleaned = cleaned.substring(2);
  }

  if (cleaned.length === 10) {
    const ddd = cleaned.substring(0, 2);
    const number = cleaned.substring(2);
    cleaned = `${ddd}9${number}`;
  }

  if (cleaned.length === 11) {
    const ddd = cleaned.substring(0, 2);
    const nineDigit = cleaned.substring(2, 3);
    const number = cleaned.substring(3);

    if (nineDigit !== '9') {
      cleaned = `${ddd}9${nineDigit}${number}`;
    }
  }

  if (cleaned.length < 10 || cleaned.length > 11) {
    return null;
  }

  if (cleaned.length === 10) {
    const ddd = cleaned.substring(0, 2);
    const number = cleaned.substring(2);
    cleaned = `${ddd}9${number}`;
  }

  const ddd = parseInt(cleaned.substring(0, 2));
  if (ddd < 11 || ddd > 99) {
    return null;
  }

  return cleaned;
}

export function normalizeEmail(email: string | undefined | null): string | null {
  if (!email) return null;

  const cleaned = email.toString().trim().toLowerCase();

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(cleaned)) {
    return null;
  }

  return cleaned;
}

export function normalizeName(name: string | undefined | null): string | null {
  if (!name) return null;

  let cleaned = name.toString().trim();

  cleaned = cleaned.replace(/\s+/g, ' ');

  cleaned = cleaned
    .split(' ')
    .map(word => {
      if (word.length <= 2) return word.toLowerCase();
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');

  if (cleaned.length < 3) {
    return null;
  }

  return cleaned;
}

export function normalizeCpf(cpf: string | undefined | null): string | null {
  if (!cpf) return null;

  const cleaned = cpf.toString().replace(/\D/g, '');

  if (cleaned.length !== 11) {
    return null;
  }

  if (/^(\d)\1{10}$/.test(cleaned)) {
    return null;
  }

  return cleaned;
}

export function isMensalidadePaga(mensalidade: string | undefined | null): boolean {
  if (!mensalidade) return false;
  const lower = mensalidade.toString().toLowerCase();
  return lower.includes('pago') || lower.includes('quitado') || lower.includes('isento');
}

export function isInscritoPorValido(inscritoPor: string | undefined | null): boolean {
  if (!inscritoPor) return false;
  const normalized = inscritoPor.toString().trim();
  return normalized === '6111 DIGITAL';
}

export function normalizeLead(rawData: RawLeadData): NormalizedLead {
  const validationErrors: string[] = [];

  const name = rawData.nome || rawData.name || rawData.Nome || rawData.Name || rawData.NOME;

  const phoneFields = [
    'telefone', 'phone', 'Telefone', 'Phone', 'TELEFONE',
    'celular', 'Celular', 'CELULAR',
    'Celular 1', 'celular 1', 'CELULAR 1',
    'fone', 'Fone', 'FONE',
    'whatsapp', 'Whatsapp', 'WHATSAPP'
  ];
  let phone = null;
  let phoneFieldFound = '';
  for (const field of phoneFields) {
    if (rawData[field]) {
      phone = rawData[field];
      phoneFieldFound = field;
      break;
    }
  }

  if (!phone) {
    const availableFields = Object.keys(rawData);
    console.log('ATENÇÃO: Telefone não encontrado!');
    console.log('Campos disponíveis no lead:', availableFields);
    console.log('Dados completos do lead:', rawData);
  } else {
    console.log(`Telefone encontrado no campo "${phoneFieldFound}":`, phone);
  }

  const email = rawData.email || rawData.Email || rawData.EMAIL;
  const cpf = rawData.cpf || rawData.CPF;
  const mensalidade = rawData.mensalidade || rawData.Mensalidade || rawData.MENSALIDADE;
  const inscritoPor = rawData.inscrito_por || rawData['Inscrito Por'] || rawData['Inscrito_Por'] || rawData['INSCRITO POR'];

  const normalizedName = normalizeName(name);
  const normalizedPhone = normalizePhone(phone);
  const normalizedEmail = normalizeEmail(email);
  const normalizedCpf = normalizeCpf(cpf);

  if (normalizedPhone) {
    console.log(`Telefone normalizado: ${phone} -> ${normalizedPhone}`);
  }

  if (!normalizedPhone) {
    if (phone) {
      console.log(`ERRO: Telefone inválido: "${phone}"`);
      validationErrors.push(`Telefone inválido: "${phone}"`);
    } else {
      validationErrors.push('Telefone ausente');
    }
  }

  if (!normalizedName) {
    validationErrors.push('Nome inválido ou ausente');
  }

  if (normalizedPhone && isMensalidadePaga(mensalidade)) {
    validationErrors.push('Mensalidade já paga/quitada/isenta');
  }

  if (normalizedPhone && !isInscritoPorValido(inscritoPor)) {
    validationErrors.push('Inscrito por diferente de "6111 DIGITAL"');
  }

  return {
    normalizedPhone,
    normalizedEmail,
    normalizedName,
    normalizedCpf,
    originalData: rawData,
    validationErrors
  };
}

export interface LeadWithDuplicateInfo extends NormalizedLead {
  id: string;
  isDuplicate: boolean;
  duplicateOf?: string;
  duplicateReason?: string;
}

export function detectInternalDuplicates(leads: NormalizedLead[]): LeadWithDuplicateInfo[] {
  const phoneMap = new Map<string, string>();
  const cpfMap = new Map<string, string>();
  const emailMap = new Map<string, string>();

  const results: LeadWithDuplicateInfo[] = [];

  leads.forEach((lead, index) => {
    const id = `temp_${index}`;
    let isDuplicate = false;
    let duplicateOf: string | undefined;
    let duplicateReason: string | undefined;

    if (lead.normalizedPhone) {
      const existingPhone = phoneMap.get(lead.normalizedPhone);
      if (existingPhone) {
        isDuplicate = true;
        duplicateOf = existingPhone;
        duplicateReason = 'Telefone duplicado no arquivo';
      } else {
        phoneMap.set(lead.normalizedPhone, id);
      }
    }

    if (!isDuplicate && lead.normalizedCpf) {
      const existingCpf = cpfMap.get(lead.normalizedCpf);
      if (existingCpf) {
        isDuplicate = true;
        duplicateOf = existingCpf;
        duplicateReason = 'CPF duplicado no arquivo';
      } else {
        cpfMap.set(lead.normalizedCpf, id);
      }
    }

    if (!isDuplicate && lead.normalizedEmail) {
      const existingEmail = emailMap.get(lead.normalizedEmail);
      if (existingEmail) {
        isDuplicate = true;
        duplicateOf = existingEmail;
        duplicateReason = 'Email duplicado no arquivo';
      } else {
        emailMap.set(lead.normalizedEmail, id);
      }
    }

    results.push({
      ...lead,
      id,
      isDuplicate,
      duplicateOf,
      duplicateReason
    });
  });

  return results;
}

export function generatePhoneVariations(phone: string): string[] {
  if (!phone || phone.length < 10) return [phone];

  const variations: string[] = [phone];

  if (phone.length === 11) {
    const withoutNine = phone.substring(0, 2) + phone.substring(3);
    variations.push(withoutNine);
  }

  if (phone.length === 10) {
    const withNine = phone.substring(0, 2) + '9' + phone.substring(2);
    variations.push(withNine);
  }

  return variations;
}
