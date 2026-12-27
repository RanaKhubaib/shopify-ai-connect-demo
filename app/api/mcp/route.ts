import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { getProduct, listCollections, searchProducts } from "../../../lib/catalog";

// MCP server for the Noor Skin demo store.
// The visitor's AI model calls these three tools from the store page
// through AI Connect. The tools only read the catalog, so the endpoint
// needs no login. Tool names match TensorPass's own Shopify app.

const READ_ONLY = { readOnlyHint: true, openWorldHint: false };

function jsonResult(value: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] };
}

function buildServer() {
  const server = new McpServer({ name: "noor-skin-catalog", version: "1.0.0" });

  server.registerTool(
    "search_products",
    {
      title: "Search products",
      description:
        "Search the Noor Skin catalog. Use this first when a shopper describes a skin type, a concern (dryness, acne, dark spots, dullness) or a product they want. Returns up to 5 products with price in PKR and the product page link.",
      inputSchema: {
        query: z.string().describe("Words from the shopper, e.g. 'moisturiser for dry skin'"),
        skinType: z
          .enum(["dry", "oily", "combination", "sensitive", "all"])
          .optional()
          .describe("Shopper's skin type if they mentioned it"),
        maxPricePkr: z.number().optional().describe("Budget limit in PKR if they gave one"),
      },
      annotations: READ_ONLY,
    },
    async ({ query, skinType, maxPricePkr }) =>
      jsonResult({ products: searchProducts(query, skinType, maxPricePkr) })
  );

  server.registerTool(
    "get_product",
    {
      title: "Product details",
      description:
        "Full details of one product by its handle: description, how to use, price, stock and link. Use after search_products when the shopper wants to know more or compare.",
      inputSchema: {
        handle: z.string().describe("Product handle from search_products, e.g. 'ceramide-rich-moisturiser'"),
      },
      annotations: READ_ONLY,
    },
    async ({ handle }) => {
      const product = getProduct(handle);
      if (!product) {
        return {
          content: [{ type: "text" as const, text: `No product with handle '${handle}'.` }],
          isError: true,
        };
      }
      return jsonResult(product);
    }
  );

  server.registerTool(
    "list_collections",
    {
      title: "List collections",
      description:
        "The store collections (Dry Skin, Oily Skin, Serums, Moisturisers) with links. Use when a shopper wants to browse instead of searching.",
      inputSchema: {},
      annotations: READ_ONLY,
    },
    async () => jsonResult({ collections: listCollections() })
  );

  return server;
}

// The chat runs on tensordemo.myshopify.com and calls this server from
// the visitor's browser, so the endpoint must allow that origin.
const CORS = {
  "Access-Control-Allow-Origin": "https://tensordemo.myshopify.com",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version",
  "Access-Control-Expose-Headers": "Mcp-Session-Id",
};

function withCors(response: Response) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(CORS)) headers.set(key, value);
  return new Response(response.body, { status: response.status, headers });
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function POST(request: Request) {
  const server = buildServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // stateless: no session stored between calls
    enableJsonResponse: true,
  });
  await server.connect(transport);
  const response = await transport.handleRequest(request);
  return withCors(response);
}

// Stateless server has no server stream to open.
export async function GET() {
  return withCors(
    new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    })
  );
}
