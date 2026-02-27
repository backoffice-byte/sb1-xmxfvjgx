import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface BitrixDeal {
  ID: string;
  TITLE: string;
  ASSIGNED_BY_ID: string;
  UF_CRM_1750199925: string;
  UF_CRM_1750199990: string;
  UF_CRM_1750200048: string;
  UF_CRM_1750200103: string;
  STAGE_ID: string;
  DATE_MODIFY: string;
  MOVED_TIME: string;
}

interface BitrixUser {
  ID: string;
  NAME: string;
  LAST_NAME: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const WEBHOOK = "https://hagperformance.bitrix24.com.br/rest/10/rvkdg3yc4pz9jn8m/";
    const url = WEBHOOK + "crm.deal.list.json";

    let start = 0;
    const allDeals: BitrixDeal[] = [];
    const MAX_DEALS = 50000;

    const payloadBase = {
      filter: {
        "STAGE_SEMANTIC_ID": "S"
      },
      select: [
        "ID",
        "TITLE",
        "ASSIGNED_BY_ID",
        "UF_CRM_1750199925",
        "UF_CRM_1750199990",
        "UF_CRM_1750200048",
        "UF_CRM_1750200103",
        "STAGE_ID",
        "DATE_MODIFY",
        "MOVED_TIME"
      ],
      order: { "MOVED_TIME": "DESC" }
    };

    console.log("Iniciando busca de deals...");

    while (allDeals.length < MAX_DEALS) {
      console.log(`Buscando deals... Total atual: ${allDeals.length}`);

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ...payloadBase, start }),
      });

      const json = await response.json();

      if (!json.result || json.result.length === 0) break;

      allDeals.push(...json.result);
      start += json.result.length;

      if (!json.next) break;
    }

    console.log(`Total de deals carregados: ${allDeals.length}`);

    if (allDeals.length === 0) {
      return new Response(
        JSON.stringify({ deals: [], count: 0 }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const userIds = [...new Set(allDeals.map(deal => deal.ASSIGNED_BY_ID).filter(Boolean))];
    const userMap: Record<string, string> = {};

    console.log(`Buscando informações de ${userIds.length} usuários únicos...`);

    if (userIds.length > 0) {
      const usersResponse = await fetch(WEBHOOK + "user.get.json", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          filter: { ID: userIds }
        }),
      });

      const usersJson = await usersResponse.json();
      const users: BitrixUser[] = usersJson.result || [];

      console.log(`${users.length} usuários encontrados`);

      users.forEach(user => {
        userMap[user.ID] = `${user.NAME || ""} ${user.LAST_NAME || ""}`.trim();
      });
    }

    console.log("Formatando dados...");

    const formattedDeals = allDeals.map(deal => ({
      id: deal.ID,
      responsavel: userMap[deal.ASSIGNED_BY_ID] || "—",
      candidato: deal.TITLE || "—",
      cpf: deal.UF_CRM_1750199925 || "—",
      polo: deal.UF_CRM_1750200048 || "—",
      curso: deal.UF_CRM_1750199990 || "—",
      fase: deal.UF_CRM_1750200103 || deal.STAGE_ID || "—",
      dataModificacao: deal.DATE_MODIFY || "—",
      dataMudancaEtapa: deal.MOVED_TIME || "—",
    }));

    console.log(`Retornando ${formattedDeals.length} deals formatados`);

    return new Response(
      JSON.stringify({
        deals: formattedDeals,
        count: formattedDeals.length,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error fetching Bitrix deals:", error);

    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Failed to fetch deals",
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