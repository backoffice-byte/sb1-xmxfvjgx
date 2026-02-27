import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const BITRIX_WEBHOOK_URL = "https://hagperformance.bitrix24.com.br/rest/10/gzrhuqbaibutce2s";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    console.log("🔍 Buscando stages do Bitrix para pipeline 16...");

    const url = `${BITRIX_WEBHOOK_URL}/crm.status.list.json?filter[ENTITY_ID]=DEAL_STAGE_16`;

    const response = await fetch(url);
    const data = await response.json();

    console.log("📥 Resposta completa:", JSON.stringify(data, null, 2));

    let aprovadoAlexandreStage = null;

    if (data.result && Array.isArray(data.result)) {
      aprovadoAlexandreStage = data.result.find((stage: any) => {
        const name = (stage.NAME || '').toLowerCase();
        return name.includes('aprovado') && name.includes('alexandre');
      });

      console.log(`📋 Total de stages encontrados: ${data.result.length}`);
      console.log("📋 Todos os stages:", data.result.map((s: any) => `${s.STATUS_ID} - ${s.NAME}`));
      
      if (aprovadoAlexandreStage) {
        console.log("✅ Stage 'Aprovado Alexandre' encontrado:", aprovadoAlexandreStage);
      } else {
        console.log("❌ Stage 'Aprovado Alexandre' NÃO encontrado");
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        totalStages: data.result ? data.result.length : 0,
        aprovadoAlexandreStage,
        allStages: data.result,
        message: aprovadoAlexandreStage
          ? `✅ Stage encontrado: ${aprovadoAlexandreStage.STATUS_ID} - ${aprovadoAlexandreStage.NAME}`
          : "❌ Stage 'Aprovado Alexandre' não encontrado no pipeline 16"
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

  } catch (error) {
    console.error("❌ Erro ao buscar stages:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Erro desconhecido",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});