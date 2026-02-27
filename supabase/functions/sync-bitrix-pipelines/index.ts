import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const BITRIX_DOMAIN = 'https://hagperformance.bitrix24.com.br';
const USER_ID = '10';
const WEBHOOK = '0qhy0cxniwq1wna1';

interface BitrixCategory {
  ID: string;
  NAME: string;
  ENTITY_TYPE_ID?: string;
  SORT?: string;
  IS_DEFAULT?: string;
}

interface BitrixResponse {
  result: any[];
  total?: number;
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
      const errorText = await response.text();
      console.error(`Bitrix API error response: ${errorText}`);
      throw new Error(`Bitrix API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    console.log(`Bitrix response for ${method}:`, JSON.stringify(data).substring(0, 500));
    return data;
  } catch (error) {
    console.error(`Error in bitrixRequest for ${method}:`, error);
    throw error;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    console.log('Starting Bitrix pipelines sync...');

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Buscar todas as categorias/pipelines do CRM
    console.log('Fetching CRM categories (pipelines)...');
    const categoriesResponse = await bitrixRequest('crm.category.list', {
      entityTypeId: '2' // 2 = DEAL (negócios)
    });

    const pipelines = [];
    let savedCount = 0;
    let updatedCount = 0;

    if (categoriesResponse.result && categoriesResponse.result.categories) {
      const categories = categoriesResponse.result.categories as BitrixCategory[];

      console.log(`Found ${categories.length} categories/pipelines`);

      for (const category of categories) {
        // Buscar contagem de deals ganhos para este pipeline
        let dealCount = 0;
        try {
          const dealsResponse = await bitrixRequest('crm.deal.list', {
            filter: JSON.stringify({
              'CATEGORY_ID': category.ID,
              'STAGE_SEMANTIC_ID': 'S'
            }),
            select: JSON.stringify(['ID'])
          });

          if (dealsResponse.result) {
            dealCount = Array.isArray(dealsResponse.result) ? dealsResponse.result.length : 0;
            // Se houver mais de 50 resultados, pode ter paginação
            if (dealsResponse.total) {
              dealCount = dealsResponse.total;
            }
          }
        } catch (error) {
          console.error(`Error counting deals for pipeline ${category.ID}:`, error);
        }

        const pipelineData = {
          id_bitrix: category.ID,
          name: category.NAME,
          entity_type_id: category.ENTITY_TYPE_ID || '2',
          sort: parseInt(category.SORT || '500'),
          is_default: category.IS_DEFAULT === 'Y',
          is_active: true,
          deal_count: dealCount,
        };

        pipelines.push(pipelineData);

        // Upsert pipeline to database
        const { data, error } = await supabase
          .from('bitrix_pipelines')
          .upsert(pipelineData, {
            onConflict: 'id_bitrix',
            ignoreDuplicates: false,
          })
          .select()
          .single();

        if (error) {
          console.error(`Error upserting pipeline ${category.ID}:`, error);
        } else {
          if (data) {
            // Check if it was an insert or update based on created_at vs updated_at
            const wasInserted = new Date(data.created_at).getTime() === new Date(data.updated_at).getTime();
            if (wasInserted) {
              savedCount++;
            } else {
              updatedCount++;
            }
          }
        }
      }

      // Mark pipelines as inactive if they no longer exist in Bitrix
      const currentBitrixIds = categories.map(c => c.ID);
      const { error: deactivateError } = await supabase
        .from('bitrix_pipelines')
        .update({ is_active: false })
        .not('id_bitrix', 'in', `(${currentBitrixIds.join(',')})`);

      if (deactivateError) {
        console.error('Error deactivating removed pipelines:', deactivateError);
      }
    } else {
      console.log('No categories found or unexpected response format');
    }

    console.log(`Sync complete: ${savedCount} created, ${updatedCount} updated`);

    return new Response(
      JSON.stringify({
        success: true,
        total: pipelines.length,
        created: savedCount,
        updated: updatedCount,
        pipelines: pipelines.map(p => ({
          name: p.name,
          deal_count: p.deal_count || 0
        })),
        data: pipelines,
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    console.error('Error syncing Bitrix pipelines:', error);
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