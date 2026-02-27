import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const BITRIX_WEBHOOK = 'https://hagperformance.bitrix24.com.br/rest/10/rvkdg3yc4pz9jn8m/';

interface BitrixDeal {
  ID: string;
  TITLE: string;
  ASSIGNED_BY_ID: string;
  CATEGORY_ID: string;
  STAGE_SEMANTIC_ID?: string;
  CLOSEDATE?: string;
}

interface BitrixUser {
  ID: string;
  NAME: string;
  LAST_NAME: string;
}

interface BitrixResponse {
  result?: any[];
  total?: number;
  next?: number;
}

async function bitrixRequest(method: string, params: Record<string, any> = {}): Promise<BitrixResponse> {
  const url = `${BITRIX_WEBHOOK}${method}.json`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!response.ok) throw new Error(`Bitrix API error: ${response.status}`);
  return await response.json();
}

async function getWonDealsLast7Days(): Promise<BitrixDeal[]> {
  const allDeals: BitrixDeal[] = [];
  let start = 0;
  let iterations = 0;
  const MAX_ITERATIONS = 10;

  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 7);

  const formatDate = (date: Date): string => {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}T00:00:00-03:00`;
  };

  const startISO = formatDate(sevenDaysAgo);
  const endISO = formatDate(now);

  console.log(`Fetching deals from ${startISO} to ${endISO}`);

  while (iterations < MAX_ITERATIONS) {
    iterations++;
    const response: BitrixResponse = await bitrixRequest('crm.deal.list', {
      filter: { '>=CLOSEDATE': startISO, '<=CLOSEDATE': endISO, 'CLOSED': 'Y' },
      select: ['ID', 'TITLE', 'ASSIGNED_BY_ID', 'CATEGORY_ID', 'STAGE_SEMANTIC_ID', 'CLOSEDATE'],
      start,
    });

    if (!response.result || response.result.length === 0) break;

    const wonDeals = response.result.filter((d: BitrixDeal) => d.STAGE_SEMANTIC_ID === 'S');
    allDeals.push(...wonDeals);
    console.log(`Iteration ${iterations}: ${wonDeals.length} won deals`);

    if (!response.next || response.next <= start) break;
    start = response.next;
  }

  console.log(`Total: ${allDeals.length} won deals`);
  return allDeals;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    console.log('Starting sync (last 7 days)...');

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !supabaseServiceKey) throw new Error('Missing env vars');

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const wonDeals = await getWonDealsLast7Days();

    if (wonDeals.length === 0) {
      return new Response(JSON.stringify({ success: true, total_deals: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userIds = [...new Set(wonDeals.map(d => d.ASSIGNED_BY_ID).filter(Boolean))];
    const usersResp = await bitrixRequest('user.get', { filter: { ID: userIds } });
    const userMap = new Map<string, string>();
    if (usersResp.result) {
      for (const u of usersResp.result as BitrixUser[]) {
        userMap.set(u.ID, `${u.NAME || ''} ${u.LAST_NAME || ''}`.trim());
      }
    }

    const { data: pipelinesData } = await supabase.from('bitrix_pipelines').select('id, id_bitrix, name');
    const pipelineMap = new Map<string, { id: string; name: string }>();
    if (pipelinesData) {
      for (const p of pipelinesData) {
        pipelineMap.set(p.id_bitrix, { id: p.id, name: p.name });
      }
    }

    const { data: consultants } = await supabase
      .from('consultants')
      .select('id, profiles!inner(full_name)')
      .eq('status', 'ativo');

    const consultantMap = new Map<string, { id: string; name: string }>();
    if (consultants) {
      for (const c of consultants) {
        const name = c.profiles?.full_name?.toLowerCase().trim();
        if (name) consultantMap.set(name, { id: c.id, name: c.profiles.full_name });
      }
    }

    const dealsByPipeline = new Map<string, number>();
    const consultantPipeline = new Map<string, Map<string, number>>();

    for (const deal of wonDeals) {
      const userName = userMap.get(deal.ASSIGNED_BY_ID)?.toLowerCase().trim();
      const pipeline = pipelineMap.get(deal.CATEGORY_ID);
      if (!pipeline) continue;

      dealsByPipeline.set(pipeline.name, (dealsByPipeline.get(pipeline.name) || 0) + 1);

      if (userName) {
        let consultant = consultantMap.get(userName);
        if (!consultant) {
          for (const [cName, cData] of consultantMap.entries()) {
            if (cName.includes(userName) || userName.includes(cName)) {
              consultant = cData;
              break;
            }
          }
        }

        if (consultant) {
          if (!consultantPipeline.has(consultant.id)) {
            consultantPipeline.set(consultant.id, new Map());
          }
          const pMap = consultantPipeline.get(consultant.id)!;
          const key = `${pipeline.id}|${pipeline.name}`;
          pMap.set(key, (pMap.get(key) || 0) + 1);
        }
      }
    }

    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);
    const periodStart = sevenDaysAgo.toISOString().split('T')[0];
    const periodEnd = today.toISOString().split('T')[0];

    for (const [pName, count] of dealsByPipeline.entries()) {
      const p = Array.from(pipelineMap.values()).find(x => x.name === pName);
      if (p) {
        await supabase.from('pipeline_results').upsert({
          pipeline_id: p.id,
          pipeline_name: pName,
          period_start: periodStart,
          period_end: periodEnd,
          deals_won: count,
          synced_at: new Date().toISOString(),
        }, { onConflict: 'pipeline_id,period_start,period_end' });
      }
    }

    let upsertCount = 0;
    for (const [cId, pMap] of consultantPipeline.entries()) {
      for (const [key, count] of pMap.entries()) {
        const [pId, pName] = key.split('|');
        await supabase.from('consultant_pipeline_results').upsert({
          consultant_id: cId,
          pipeline_id: pId,
          pipeline_name: pName,
          period_start: periodStart,
          period_end: periodEnd,
          deals_won: count,
          synced_at: new Date().toISOString(),
        }, { onConflict: 'consultant_id,pipeline_id,period_start,period_end' });
        upsertCount++;
      }
    }

    const stats = Array.from(dealsByPipeline.entries()).map(([p, c]) => ({ pipeline: p, count: c }));

    return new Response(JSON.stringify({
      success: true,
      total_deals: wonDeals.length,
      consultant_pipeline_results_upserted: upsertCount,
      deals_by_pipeline: stats,
      period: { start: periodStart, end: periodEnd },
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