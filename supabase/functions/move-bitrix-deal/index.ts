import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const BITRIX_WEBHOOK_URL = "https://hagperformance.bitrix24.com.br/rest/10/gzrhuqbaibutce2s";
const APROVADO_ALEXANDRE_STAGE_ID = "C16:UC_IP4J8Q";

interface MoveDealRequest {
  dealId: string;
  treatmentId: string;
  justification?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { dealId, treatmentId, justification }: MoveDealRequest = await req.json();

    if (!dealId) {
      return new Response(
        JSON.stringify({ error: "dealId é obrigatório" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    console.log(`🔄 Iniciando movimentação do negócio ${dealId}`);
    console.log(`📝 Tratativa ID: ${treatmentId}`);
    console.log(`💬 Justificativa: ${justification || 'Nenhuma'}`);
    console.log(`🎯 Stage destino: ${APROVADO_ALEXANDRE_STAGE_ID}`);

    const bitrixUrl = `${BITRIX_WEBHOOK_URL}/crm.deal.update.json`;
    const updatePayload = {
      id: dealId,
      fields: {
        STAGE_ID: APROVADO_ALEXANDRE_STAGE_ID,
      }
    };

    console.log(`🌐 URL Bitrix: ${bitrixUrl}`);
    console.log(`📦 Payload:`, JSON.stringify(updatePayload, null, 2));

    const bitrixResponse = await fetch(bitrixUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updatePayload),
    });

    const bitrixData = await bitrixResponse.json();

    console.log(`📥 Resposta Bitrix:`, JSON.stringify(bitrixData, null, 2));
    console.log(`📊 Status HTTP: ${bitrixResponse.status}`);

    if (!bitrixResponse.ok || bitrixData.error) {
      console.error("❌ Erro ao mover negócio no Bitrix:", {
        status: bitrixResponse.status,
        statusText: bitrixResponse.statusText,
        error: bitrixData.error,
        error_description: bitrixData.error_description,
        fullResponse: bitrixData
      });

      return new Response(
        JSON.stringify({
          error: "Erro ao mover negócio no Bitrix",
          details: bitrixData.error_description || bitrixData.error || "Erro desconhecido",
          bitrixStatus: bitrixResponse.status,
          dealId: dealId
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    console.log(`✅ Negócio ${dealId} movido com sucesso!`);
    console.log(`📊 Resposta completa:`, bitrixData);

    let commentAdded = false;
    let commentError = null;

    if (justification && justification.trim()) {
      try {
        console.log(`💬 Adicionando comentário no negócio...`);

        const commentUrl = `${BITRIX_WEBHOOK_URL}/crm.timeline.comment.add.json`;
        const commentPayload = {
          fields: {
            ENTITY_ID: dealId,
            ENTITY_TYPE: "deal",
            COMMENT: `📝 Justificativa da Aprovação:\n\n${justification}`
          }
        };

        console.log(`📦 Payload do comentário:`, JSON.stringify(commentPayload, null, 2));

        const commentResponse = await fetch(commentUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(commentPayload),
        });

        const commentData = await commentResponse.json();
        console.log(`📥 Resposta do comentário:`, JSON.stringify(commentData, null, 2));

        if (commentResponse.ok && !commentData.error) {
          console.log(`✅ Comentário adicionado com sucesso!`);
          commentAdded = true;
        } else {
          console.error(`⚠️ Erro ao adicionar comentário:`, commentData);
          commentError = commentData.error_description || commentData.error || "Erro ao adicionar comentário";
        }
      } catch (error) {
        console.error(`⚠️ Exceção ao adicionar comentário:`, error);
        commentError = error instanceof Error ? error.message : "Erro desconhecido ao adicionar comentário";
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        dealId,
        stageId: APROVADO_ALEXANDRE_STAGE_ID,
        treatmentId,
        message: "Negócio movido com sucesso para 'Aprovado Alexandre'",
        bitrixResponse: bitrixData,
        commentAdded,
        commentError
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

  } catch (error) {
    console.error("❌ Erro ao processar requisição:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Erro desconhecido",
        stack: error instanceof Error ? error.stack : undefined
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});