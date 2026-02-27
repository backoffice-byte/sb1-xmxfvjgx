import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { dealId } = await req.json();
    
    if (!dealId) {
      return new Response(
        JSON.stringify({ error: "dealId é obrigatório" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`🔍 Testando movimentação do deal ${dealId}`);
    
    const BITRIX_WEBHOOK = "https://hagperformance.bitrix24.com.br/rest/10/gzrhuqbaibutce2s";
    const NEW_STAGE = "C16:UC_IP4J8Q";

    console.log(`📋 Primeiro, buscar informações do deal...`);
    const getDealUrl = `${BITRIX_WEBHOOK}/crm.deal.get.json?id=${dealId}`;
    const getDealResponse = await fetch(getDealUrl);
    const getDealData = await getDealResponse.json();
    
    console.log(`📥 Dados do deal:`, JSON.stringify(getDealData, null, 2));

    if (getDealData.error) {
      return new Response(
        JSON.stringify({
          error: "Deal não encontrado",
          details: getDealData.error_description
        }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const currentStage = getDealData.result?.STAGE_ID;
    const categoryId = getDealData.result?.CATEGORY_ID;

    console.log(`📊 Stage atual: ${currentStage}`);
    console.log(`📊 Categoria: ${categoryId}`);

    console.log(`🔄 Atualizando stage do deal ${dealId} para ${NEW_STAGE}...`);
    
    const updateUrl = `${BITRIX_WEBHOOK}/crm.deal.update.json`;
    const updatePayload = {
      id: dealId,
      fields: {
        STAGE_ID: NEW_STAGE
      }
    };

    console.log(`📦 Payload de atualização:`, JSON.stringify(updatePayload, null, 2));

    const updateResponse = await fetch(updateUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updatePayload),
    });

    const updateData = await updateResponse.json();

    console.log(`📥 Resposta do Bitrix:`, JSON.stringify(updateData, null, 2));
    console.log(`📊 Status HTTP:`, updateResponse.status);

    if (updateData.error) {
      return new Response(
        JSON.stringify({
          success: false,
          error: updateData.error,
          error_description: updateData.error_description,
          currentStage,
          categoryId,
          attemptedStage: NEW_STAGE
        }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`✅ Deal movido com sucesso!`);

    return new Response(
      JSON.stringify({
        success: true,
        dealId,
        previousStage: currentStage,
        newStage: NEW_STAGE,
        categoryId,
        bitrixResponse: updateData
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("❌ Erro:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Erro desconhecido",
        stack: error instanceof Error ? error.stack : undefined
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});