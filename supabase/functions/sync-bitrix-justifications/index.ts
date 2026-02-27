import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const BITRIX_DOMAIN = 'https://hagperformance.bitrix24.com.br';
const USER_ID = '10';
const WEBHOOK = '0qhy0cxniwq1wna1';

interface StageHistoryItem {
  ID: string;
  OWNER_ID: string;
  OWNER_TYPE_ID: string;
  CREATED_TIME: string;
  STAGE_ID: string;
  STAGE_SEMANTIC_ID: string;
  CATEGORY_ID: string;
  STATUS_ID: string;
  START_TIME: string;
}

interface TimelineComment {
  ID: string;
  ENTITY_ID: string;
  ENTITY_TYPE: string;
  COMMENT: string;
  AUTHOR_ID: string;
  CREATED: string;
}

interface BitrixUser {
  ID: string;
  NAME: string;
  LAST_NAME: string;
  SECOND_NAME?: string;
}

interface Deal {
  ID: string;
  TITLE: string;
  ASSIGNED_BY_ID: string;
  CONTACT_ID?: string;
}

function formatDateBrazil(dateString: string): string {
  const date = new Date(dateString);
  const saoPauloDate = new Date(date.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  const day = String(saoPauloDate.getDate()).padStart(2, '0');
  const month = String(saoPauloDate.getMonth() + 1).padStart(2, '0');
  const year = saoPauloDate.getFullYear();
  let hours = saoPauloDate.getHours();
  const minutes = String(saoPauloDate.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const hoursStr = String(hours).padStart(2, '0');
  return `${day}/${month}/${year} ${hoursStr}:${minutes} ${ampm}`;
}

async function bitrixRequest(method: string, params: Record<string, any> = {}) {
  try {
    let url = `${BITRIX_DOMAIN}/rest/${USER_ID}/${WEBHOOK}/${method}.json`;
    if (Object.keys(params).length > 0) {
      const queryString = new URLSearchParams(params as any).toString();
      url += `?${queryString}`;
    }
    const response = await fetch(url);
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Bitrix API error response: ${errorText}`);
      throw new Error(`Bitrix API error: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`Error in bitrixRequest for ${method}:`, error);
    throw error;
  }
}

async function getBitrixUser(userId: string): Promise<BitrixUser | null> {
  try {
    const data = await bitrixRequest('user.get', { ID: userId });
    if (data.result && data.result.length > 0) {
      return data.result[0];
    }
    return null;
  } catch (error) {
    console.error(`Error fetching user ${userId}:`, error);
    return null;
  }
}

async function getBitrixDeal(dealId: string): Promise<Deal | null> {
  try {
    const data = await bitrixRequest('crm.deal.get', { ID: dealId });
    if (data.result) {
      return data.result;
    }
    return null;
  } catch (error) {
    console.error(`Error fetching deal ${dealId}:`, error);
    return null;
  }
}

async function getContactName(contactId: string): Promise<string> {
  try {
    const data = await bitrixRequest('crm.contact.get', { ID: contactId });
    if (data.result) {
      const firstName = data.result.NAME || '';
      const lastName = data.result.LAST_NAME || '';
      return `${firstName} ${lastName}`.trim() || 'Nome não disponível';
    }
    return 'Nome não disponível';
  } catch (error) {
    console.error(`Error fetching contact ${contactId}:`, error);
    return 'Nome não disponível';
  }
}

async function getTimelineComments(dealId: string, afterDate?: string): Promise<TimelineComment[]> {
  try {
    const params: any = {
      'filter[ENTITY_ID]': dealId,
      'filter[ENTITY_TYPE]': 'deal',
      'order[ID]': 'DESC'
    };
    if (afterDate) {
      params['filter[>CREATED]'] = afterDate;
    }
    const data = await bitrixRequest('crm.timeline.comment.list', params);
    if (data.result && data.result.items) {
      return data.result.items;
    }
    return [];
  } catch (error) {
    console.error(`Error fetching timeline comments for deal ${dealId}:`, error);
    return [];
  }
}

async function getStageHistory(startDate?: string): Promise<StageHistoryItem[]> {
  try {
    const params: any = {
      'filter[OWNER_TYPE_ID]': '2',
      'order[ID]': 'DESC'
    };
    if (startDate) {
      params['filter[>CREATED_TIME]'] = startDate;
    }
    const data = await bitrixRequest('crm.stagehistory.list', params);
    if (data.result && data.result.items) {
      return data.result.items;
    }
    return [];
  } catch (error) {
    console.error('Error fetching stage history:', error);
    return [];
  }
}

async function getDealsInApprovedStage(): Promise<string[]> {
  try {
    const params: any = {
      'filter[CATEGORY_ID]': '16',
      'select[]': ['ID', 'STAGE_ID', 'TITLE']
    };
    const data = await bitrixRequest('crm.deal.list', params);
    if (data.result) {
      const deals = data.result.filter((deal: any) => {
        const stageId = deal.STAGE_ID || '';
        return stageId.includes('APROVADO') && stageId.includes('ALEXANDRE');
      });
      console.log(`Deals em Aprovado Alexandre:`, deals.map((d: any) => `${d.ID} - ${d.TITLE}`));
      return deals.map((d: any) => d.ID);
    }
    return [];
  } catch (error) {
    console.error('Error fetching deals in approved stage:', error);
    return [];
  }
}

async function findInconsistenciaToApproved(
  startDate?: string
): Promise<Array<{
  historyId: string;
  dealId: string;
  createdTime: string;
  stageFrom: string;
  stageTo: string;
}>> {
  const stageHistory = await getStageHistory(startDate);
  const transitions: Array<any> = [];
  console.log(`Total de registros no histórico: ${stageHistory.length}`);
  const dealHistory = new Map<string, StageHistoryItem[]>();
  for (const item of stageHistory) {
    const dealId = item.OWNER_ID;
    if (!dealHistory.has(dealId)) {
      dealHistory.set(dealId, []);
    }
    dealHistory.get(dealId)!.push(item);
  }
  console.log(`Deals com histórico: ${dealHistory.size}`);
  const dealsInApproved = await getDealsInApprovedStage();
  console.log(`Deals atualmente em Aprovado Alexandre: ${dealsInApproved.length}`);
  for (const [dealId, history] of dealHistory.entries()) {
    history.sort((a, b) => new Date(a.CREATED_TIME).getTime() - new Date(b.CREATED_TIME).getTime());
    for (let i = 0; i < history.length - 1; i++) {
      const current = history[i];
      const next = history[i + 1];
      const isFromInconsistencia = current.STAGE_ID.toUpperCase().includes('INCONSISTENCIA') ||
                                    current.STAGE_ID.toUpperCase().includes('INCONSISTÊNCIA');
      const isToApproved = next.STAGE_ID.toUpperCase().includes('APROVADO') &&
                          next.STAGE_ID.toUpperCase().includes('ALEXANDRE');
      if (dealsInApproved.includes(dealId)) {
        console.log(`Deal ${dealId} está em Aprovado Alexandre. Histórico completo:`,
          history.map(h => `${h.STAGE_ID} (${h.CREATED_TIME})`));
      }
      if (isFromInconsistencia && isToApproved) {
        transitions.push({
          historyId: next.ID,
          dealId: dealId,
          createdTime: next.CREATED_TIME,
          stageFrom: current.STAGE_ID,
          stageTo: next.STAGE_ID
        });
      }
    }
  }
  console.log(`Transições encontradas: ${transitions.length}`);
  return transitions;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);
    const url = new URL(req.url);
    const daysAgo = parseInt(url.searchParams.get("days") || "7");
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysAgo);
    const startDateStr = startDate.toISOString();
    console.log(`Buscando justificativas desde: ${startDateStr}`);
    const transitions = await findInconsistenciaToApproved(startDateStr);
    console.log(`Encontradas ${transitions.length} transições`);
    const results = {
      total_found: transitions.length,
      synced: 0,
      skipped: 0,
      errors: 0,
      details: [] as any[]
    };
    for (const transition of transitions) {
      try {
        const { data: existingData } = await supabase
          .from("audit_justifications")
          .select("id")
          .eq("deal_id", transition.dealId)
          .eq("data_alteracao", transition.createdTime)
          .maybeSingle();
        if (existingData) {
          results.skipped++;
          console.log(`Justificativa do deal ${transition.dealId} já existe, pulando...`);
          continue;
        }
        const deal = await getBitrixDeal(transition.dealId);
        if (!deal) {
          console.error(`Deal ${transition.dealId} não encontrado`);
          results.errors++;
          continue;
        }
        let studentName = 'Nome não disponível';
        if (deal.CONTACT_ID) {
          studentName = await getContactName(deal.CONTACT_ID);
        }
        const consultant = await getBitrixUser(deal.ASSIGNED_BY_ID);
        const consultantName = consultant
          ? `${consultant.NAME} ${consultant.LAST_NAME}`.trim()
          : 'Consultor não identificado';
        const transitionDate = new Date(transition.createdTime);
        const searchFromDate = new Date(transitionDate.getTime() - 3600000);
        const comments = await getTimelineComments(
          transition.dealId,
          searchFromDate.toISOString()
        );
        let justificationComment = null;
        let approvedByBitrixId = deal.ASSIGNED_BY_ID;
        if (comments.length > 0) {
          const sortedComments = comments.sort((a, b) => {
            const diffA = Math.abs(new Date(a.CREATED).getTime() - transitionDate.getTime());
            const diffB = Math.abs(new Date(b.CREATED).getTime() - transitionDate.getTime());
            return diffA - diffB;
          });
          justificationComment = sortedComments[0].COMMENT;
          approvedByBitrixId = sortedComments[0].AUTHOR_ID;
        }
        const approvedByUser = await getBitrixUser(approvedByBitrixId);
        const approvedByName = approvedByUser
          ? `${approvedByUser.NAME} ${approvedByUser.LAST_NAME}`.trim()
          : 'Usuário não identificado';
        const approvedAtFormatted = formatDateBrazil(transition.createdTime);
        const { error: insertError } = await supabase
          .from("audit_justifications")
          .insert({
            deal_id: transition.dealId,
            deal_title: deal.TITLE || '',
            aluno: studentName,
            codigo: '',
            curso: '',
            consultor: consultantName,
            etapa_origem: transition.stageFrom,
            etapa_destino: transition.stageTo,
            stage_id_origem: transition.stageFrom,
            stage_id_destino: transition.stageTo,
            comentario: justificationComment || 'Sem comentário',
            alterado_por_id: approvedByBitrixId,
            alterado_por_nome: approvedByName,
            data_alteracao: transition.createdTime,
            data_alteracao_formatada: approvedAtFormatted,
            bitrix_deal_link: `https://hagperformance.bitrix24.com.br/crm/deal/details/${transition.dealId}/`
          });
        if (insertError) {
          console.error(`Erro ao inserir justificativa ${transition.historyId}:`, insertError);
          results.errors++;
          results.details.push({
            dealId: transition.dealId,
            error: insertError.message
          });
        } else {
          const { error: updateError } = await supabase
            .from("audits")
            .update({
              resultado_avaliacao: 'JUSTIFICADA',
              justificativa_aprovacao: justificationComment || 'Aprovado no Bitrix24',
              aprovado_por: approvedByName,
              data_aprovacao: transition.createdTime,
              updated_at: new Date().toISOString()
            })
            .eq('bitrix_deal_id', transition.dealId)
            .eq('resultado_avaliacao', 'INCONSISTÊNCIA');
          if (updateError) {
            console.error(`Erro ao atualizar audit ${transition.dealId}:`, updateError);
          } else {
            console.log(`Audit ${transition.dealId} atualizado para JUSTIFICADA`);
          }
          results.synced++;
          results.details.push({
            dealId: transition.dealId,
            studentName,
            consultantName,
            approvedByName,
            approvedAt: approvedAtFormatted,
            success: true
          });
          console.log(`Justificativa ${transition.historyId} sincronizada com sucesso`);
        }
      } catch (error) {
        console.error(`Erro ao processar transição ${transition.historyId}:`, error);
        results.errors++;
        results.details.push({
          dealId: transition.dealId,
          error: error.message
        });
      }
    }
    return new Response(
      JSON.stringify({
        success: true,
        message: `Sincronização concluída: ${results.synced} novas, ${results.skipped} já existentes, ${results.errors} erros`,
        results
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error in sync-bitrix-justifications:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});