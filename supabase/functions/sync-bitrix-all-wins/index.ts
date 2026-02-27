import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const BITRIX_WEBHOOK = 'https://hagperformance.bitrix24.com.br/rest/10/rvkdg3yc4pz9jn8m/';

interface BitrixUser {
  ID: string;
  NAME?: string;
  LAST_NAME?: string;
}

interface BitrixCategory {
  id: string;
  name: string;
}

interface BitrixDeal {
  ID: string;
  TITLE: string;
  ASSIGNED_BY_ID: string;
  CATEGORY_ID: string;
  STAGE_ID: string;
  DATE_STAGE_CHANGE: string;
}

interface BitrixResponse {
  result?: any;
  next?: number;
  total?: number;
}

async function bitrixRequest(method: string, params: Record<string, any> = {}): Promise<BitrixResponse> {
  const url = `${BITRIX_WEBHOOK}${method}.json`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!response.ok) {
    throw new Error(`Bitrix API error: ${response.status}`);
  }
  return await response.json();
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    console.log('==========================================================')
    console.log('SCRIPT DEFINITIVO — GANHOS BITRIX (RESPONSÁVEL 100% CORRETO)');
    console.log('==========================================================');

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing Supabase environment variables');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // ==================================================
    // 1. BUSCAR TODOS OS USUÁRIOS (COM PAGINAÇÃO)
    // ==================================================
    console.log('Step 1: Buscando TODOS os usuários do Bitrix...');
    let startUser = 0;
    const mapaUsuarios: Record<string, string> = {};

    while (true) {
      const respUsers: BitrixResponse = await bitrixRequest('user.get', {
        start: startUser
      });

      const users: BitrixUser[] = respUsers.result || [];

      users.forEach(u => {
        mapaUsuarios[u.ID] = `${u.NAME || ''} ${u.LAST_NAME || ''}`.trim();
      });

      console.log(`  Carregados ${users.length} usuários (total: ${Object.keys(mapaUsuarios).length})`);

      if (!respUsers.next) break;
      startUser = respUsers.next;

      await new Promise(resolve => setTimeout(resolve, 300));
    }

    console.log(`✔ Total de usuários carregados: ${Object.keys(mapaUsuarios).length}`);

    // ==================================================
    // 2. BUSCAR PIPELINES (CATEGORIES)
    // ==================================================
    console.log('Step 2: Buscando pipelines...');
    const respPipelines = await fetch(
      `${BITRIX_WEBHOOK}crm.category.list.json?entityTypeId=2`,
      { method: 'GET' }
    );

    const parsedPipelines = await respPipelines.json();
    const categorias: BitrixCategory[] = parsedPipelines?.result?.categories || [];

    const mapaPipelines: Record<string, string> = {};
    categorias.forEach(c => {
      mapaPipelines[c.id] = c.name;
    });

    console.log(`✔ Total de pipelines carregados: ${Object.keys(mapaPipelines).length}`);

    // Carregar mapeamento de pipelines do Supabase
    const { data: pipelinesData } = await supabase
      .from('bitrix_pipelines')
      .select('id, id_bitrix');

    const pipelineSupabaseMap: Record<string, string> = {};
    if (pipelinesData) {
      for (const p of pipelinesData) {
        pipelineSupabaseMap[p.id_bitrix] = p.id;
      }
    }

    // Carregar mapeamento de consultores do Supabase
    const { data: consultants } = await supabase
      .from('consultants')
      .select('id, bitrix_id')
      .not('bitrix_id', 'is', null);

    const consultantMap: Record<string, string> = {};
    if (consultants) {
      for (const c of consultants) {
        if (c.bitrix_id) {
          consultantMap[c.bitrix_id] = c.id;
        }
      }
    }
    console.log(`✔ Mapeamento de consultores: ${Object.keys(consultantMap).length}`);

    // ==================================================
    // 3. BUSCAR NEGÓCIOS GANHOS (COM PAGINAÇÃO)
    // ==================================================
    console.log('Step 3: Buscando TODOS os negócios ganhos...');
    let start = 0;
    const negocios: BitrixDeal[] = [];
    const MAX_ITERATIONS = 100;
    let iterations = 0;

    while (iterations < MAX_ITERATIONS) {
      iterations++;

      const resp: BitrixResponse = await bitrixRequest('crm.deal.list', {
        filter: {
          STAGE_SEMANTIC_ID: 'S'
        },
        select: [
          'ID',
          'TITLE',
          'ASSIGNED_BY_ID',
          'CATEGORY_ID',
          'STAGE_ID',
          'DATE_STAGE_CHANGE'
        ],
        order: { DATE_STAGE_CHANGE: 'ASC' },
        start
      });

      const deals: BitrixDeal[] = resp.result || [];
      if (deals.length === 0) {
        console.log('  Não há mais negócios para buscar');
        break;
      }

      negocios.push(...deals);
      start += deals.length;

      console.log(`  Batch ${iterations}: ${deals.length} negócios (total: ${negocios.length})`);

      if (!resp.next) break;

      await new Promise(resolve => setTimeout(resolve, 400));
    }

    console.log(`✔ Total de negócios ganhos: ${negocios.length}`);

    // ==================================================
    // 4. PROCESSAR E SALVAR NO SUPABASE
    // ==================================================
    console.log('Step 4: Processando e salvando negócios...');

    const dealsToUpsert = negocios.map(n => {
      const responsavel = mapaUsuarios[n.ASSIGNED_BY_ID] || 'RESPONSÁVEL NÃO ENCONTRADO';
      const pipeline = mapaPipelines[n.CATEGORY_ID] || 'PIPELINE NÃO IDENTIFICADO';
      const pipelineId = pipelineSupabaseMap[n.CATEGORY_ID] || null;
      const consultantId = consultantMap[n.ASSIGNED_BY_ID] || null;

      return {
        deal_id: n.ID,
        title: n.TITLE || '—',
        pipeline_id: pipelineId,
        category_id: n.CATEGORY_ID,
        stage_id: n.STAGE_ID || '—',
        date_won: n.DATE_STAGE_CHANGE || new Date().toISOString(),
        date_modify: n.DATE_STAGE_CHANGE || new Date().toISOString(),
        assigned_by_id: n.ASSIGNED_BY_ID || '—',
        assigned_by_name: responsavel,
        consultant_id: consultantId,
        value: 0
      };
    });

    // Processar em batches de 500
    const BATCH_SIZE = 500;
    let totalInserted = 0;

    for (let i = 0; i < dealsToUpsert.length; i += BATCH_SIZE) {
      const batch = dealsToUpsert.slice(i, i + BATCH_SIZE);

      const { error, count } = await supabase
        .from('deal_wins')
        .upsert(batch, { onConflict: 'deal_id', count: 'exact' });

      if (error) {
        console.error(`Erro no batch ${Math.floor(i / BATCH_SIZE) + 1}:`, error);
      } else {
        totalInserted += count || batch.length;
        console.log(`  Batch ${Math.floor(i / BATCH_SIZE) + 1}: ${count || batch.length} negócios salvos`);
      }
    }

    console.log('==========================================================');
    console.log(`✔ TOTAL DE GANHOS IMPORTADOS: ${totalInserted}`);
    console.log('==========================================================');

    return new Response(JSON.stringify({
      success: true,
      total_users: Object.keys(mapaUsuarios).length,
      total_pipelines: Object.keys(mapaPipelines).length,
      total_deals: negocios.length,
      total_inserted: totalInserted,
      message: `✔ TOTAL DE GANHOS IMPORTADOS: ${totalInserted}`
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error:', error);
    return new Response(JSON.stringify({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});