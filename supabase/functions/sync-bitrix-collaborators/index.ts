const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const BITRIX_DOMAIN = 'https://hagperformance.bitrix24.com.br';
const USER_ID = '10';
const WEBHOOK = 's7xiifw3lussalwz';

interface BitrixUser {
  ID: string;
  NAME: string;
  LAST_NAME: string;
  EMAIL?: string;
  WORK_POSITION?: string;
  UF_DEPARTMENT?: string[];
  ACTIVE: string;
  LAST_LOGIN?: string;
  PERSONAL_PHOTO?: string;
}

interface BitrixDepartment {
  ID: string;
  NAME: string;
}

interface BitrixResponse {
  result: any[];
  total?: number;
  next?: number;
}

async function bitrixRequest(method: string, params: Record<string, any> = {}) {
  try {
    let url = `${BITRIX_DOMAIN}/rest/${USER_ID}/${WEBHOOK}/${method}.json`;
    
    if (Object.keys(params).length > 0) {
      const queryString = new URLSearchParams(params as any).toString();
      url += `?${queryString}`;
    }

    console.log(`Fetching Bitrix: ${url}`);
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Bitrix API error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log(`Bitrix response for ${method}:`, JSON.stringify(data).substring(0, 300));
    return data;
  } catch (error) {
    console.error(`Error in bitrixRequest for ${method}:`, error);
    throw error;
  }
}

async function getAllUsers(): Promise<BitrixUser[]> {
  const allUsers: BitrixUser[] = [];
  let start = 0;
  let hasMore = true;

  console.log('Starting to fetch all users...');

  while (hasMore) {
    console.log(`Fetching batch starting at ${start}...`);

    const response: BitrixResponse = await bitrixRequest('user.get', {
      start: start.toString(),
      'filter[ACTIVE]': 'true'
    });

    if (response.result && response.result.length > 0) {
      allUsers.push(...response.result as BitrixUser[]);
      console.log(`Fetched ${response.result.length} users. Total so far: ${allUsers.length}`);

      if (response.next !== undefined && response.next > start) {
        start = response.next;
      } else {
        hasMore = false;
      }
    } else {
      hasMore = false;
    }

    if (start > 10000) {
      console.log('Reached maximum iteration limit');
      hasMore = false;
    }
  }

  console.log(`Finished fetching all users. Total: ${allUsers.length}`);
  return allUsers;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    console.log('Starting Bitrix sync...');

    console.log('Fetching departments...');
    const departmentsResponse = await bitrixRequest('department.get');
    const departments: Record<string, string> = {};

    if (departmentsResponse.result) {
      for (const dept of departmentsResponse.result as BitrixDepartment[]) {
        departments[dept.ID] = dept.NAME;
      }
      console.log(`Found ${Object.keys(departments).length} departments`);
    }

    console.log('Fetching all users with pagination...');
    const allUsers = await getAllUsers();
    console.log(`Total users fetched: ${allUsers.length}`);

    const uniqueDepartments = new Set<string>();
    for (const user of allUsers) {
      if (user.UF_DEPARTMENT && user.UF_DEPARTMENT[0] && departments[user.UF_DEPARTMENT[0]]) {
        uniqueDepartments.add(departments[user.UF_DEPARTMENT[0]]);
      }
    }
    console.log('Unique departments found:', Array.from(uniqueDepartments));

    const departmentToProductMapping: Record<string, string> = {
      'Unicesumar Graduação': 'Unicesumar – Graduação',
      'Unicesumar Continuada': 'Unicesumar – Continuada',
      'Uninasselvi Graduação': 'Uniasselvi – Graduação',
      'Uninasselvi Omnichat': 'Uniasselvi – Graduação',
      'Integrado': 'Integrado – Presencial',
      'UniBF': 'UniBF – Cobrança',
      'Fasul': 'FASUL – Pós-Graduação / Graduação',
      'Unicesumar': 'Unicesumar – Graduação',
      'Uniasselvi': 'Uniasselvi – Graduação',
      'Uninasselvir': 'Uniasselvi – Graduação',
      'Uniftec': 'UniBF – Cobrança',
      'Geral': 'Integrado – Presencial',
      'Administrativo': 'Integrado – Presencial',
      'Comercial': 'Integrado – Presencial',
      'Marketing': 'Integrado – Presencial',
      'RH': 'Integrado – Presencial',
      'Gente e Cultura': 'Integrado – Presencial',
      'TI': 'Integrado – Presencial',
      'Financeiro': 'Integrado – Presencial',
      'Vendas': 'Integrado – Presencial',
    };

    const collaborators = [];
    const mappingStats: Record<string, number> = {};

    for (const user of allUsers) {
      let departmentName = 'Sem departamento';
      if (user.UF_DEPARTMENT && user.UF_DEPARTMENT[0] && departments[user.UF_DEPARTMENT[0]]) {
        departmentName = departments[user.UF_DEPARTMENT[0]];
      }

      const produto = departmentToProductMapping[departmentName] || 'Integrado – Presencial';

      mappingStats[departmentName] = (mappingStats[departmentName] || 0) + 1;

      let status = 'Ativo';
      if (user.ACTIVE !== 'Y') {
        status = 'Convidado';
      } else if (!user.LAST_LOGIN) {
        status = 'Confirmação de login pendente';
      }

      const fullName = `${user.NAME || ''} ${user.LAST_NAME || ''}`.trim();
      const email = user.EMAIL?.toLowerCase();
      const cargo = user.WORK_POSITION && user.WORK_POSITION.trim() !== ''
        ? user.WORK_POSITION.trim()
        : 'Consultor Educacional';

      collaborators.push({
        id_bitrix: user.ID,
        nome: fullName,
        email: email || null,
        cargo: cargo,
        departamento: departmentName,
        produto: produto,
        status: status,
        foto: user.PERSONAL_PHOTO || null,
      });
    }

    console.log(`Returning ${collaborators.length} collaborators`);
    console.log('Department mapping statistics:', mappingStats);

    return new Response(
      JSON.stringify({
        success: true,
        total: collaborators.length,
        data: collaborators,
        debug: {
          uniqueDepartments: Array.from(uniqueDepartments),
          mappingStats: mappingStats
        }
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    console.error('Error syncing Bitrix collaborators:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});