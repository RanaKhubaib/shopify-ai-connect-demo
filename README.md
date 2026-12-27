# Shopify AI Connect demo — Noor Skin

I built this to learn AI Connect properly, the way I would deliver it for a
client. It is a small skincare store on Shopify with an AI shopping
assistant. The assistant answers on the visitor's own AI account (through
AI Wallet), and it searches the real store catalog before recommending
anything. The store pays nothing per answer and holds no AI provider key.

Live demo store: https://tensordemo.myshopify.com (development store,
password protected — ask me for the password)

## What is in here

- `app/api/mcp/route.ts` — the MCP catalog server. Three read-only tools:
  `search_products`, `get_product`, `list_collections`. Tool names match
  TensorPass's own Shopify app so the behaviour is familiar.
- `lib/catalog.json` + `lib/catalog.ts` — the demo catalog (12 products,
  4 collections, prices in PKR) and the search logic.
- `theme/sections/ai-shopping-assistant.liquid` — the Shopify section that
  adds the chat to every page. Site key, MCP URL, heading and the
  instructions for the visitor's AI are all Customizer settings, so a
  merchant can change them without touching code.
- `theme/sections/noor-*.liquid` — homepage sections (hero, collections,
  product grid, trust points), also with editable settings.
- `public/images/` — simple product visuals I drew for the demo.

## How it works

1. Shopper opens the store and taps **Ask AI**.
2. AI Connect checks for AI Wallet in the browser (`window.aiwallet`).
   If the shopper has it, they approve the store once and answers run on
   their own ChatGPT / Claude / Gemini account. If they do not, the site
   key gives them 3 free answers a day, then the chat invites them to
   sign in or install the wallet.
3. The shopper asks something like "best moisturiser for dry skin under
   Rs 3,000?"
4. The model does not guess. It calls `search_products` on my MCP server,
   gets the matching products with real prices and links, and answers
   from that data.
5. The MCP server only serves catalog data. It never sees the shopper's
   AI credentials — those stay in their wallet.

The embed is the Web Components build from the AI Connect docs: one
script tag with `data-site-key`, plus one `<aiconnect-chat>` element with
`variant="popup"`, the `mcp` address, a `system` instruction and
suggestion questions.

One change from the docs example: the docs load the elements script from
jsDelivr, but that CDN answered our test browser with a bot-check page, so
the chat button never appeared. The docs also allow hosting the script
with your own files, so `public/aiconnect-elements.js` here is the pinned
v0.1.27 build, served by the same Vercel app as the MCP server, and the
theme loads it from there.

## Run the MCP server locally

```bash
npm install
npm run dev
# MCP endpoint: http://localhost:3000/api/mcp
```

Test it like the AI client would:

```bash
curl -X POST http://localhost:3000/api/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

curl -X POST http://localhost:3000/api/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"search_products","arguments":{"query":"moisturiser dry skin","skinType":"dry","maxPricePkr":3000}}}'
```

Deploy: any Node host works. I deploy this folder to Vercel; the
endpoint is then `https://<project>.vercel.app/api/mcp`, and that URL
goes into the theme section's "MCP catalog server URL" setting. CORS on
the endpoint allows the store origin, because the shopper's browser calls
it directly.

## Honest notes and production next steps

- The catalog here is a snapshot file (`lib/catalog.json`) that mirrors
  the 12 products in the demo store. I kept it simple for the demo. In
  production I would read the live catalog from Shopify (Storefront API,
  or the app-proxy MCP route TensorPass's Shopify app uses) so prices and
  stock are always current.
- The store is a Shopify development store, so it stays password
  protected. A client store would use its own domain, and the site key
  would be created for that domain (which also enables the Explore
  listing — myshopify.com subdomains cannot be listed).
- Next things I would add for a client: order-status tool with proper
  customer authentication, rate limiting on the MCP endpoint, and
  measuring how many chats end in a product click or an order.

## Why I built it this way

Most of my client work is Shopify themes and store builds. The part I
wanted to prove here is the delivery side: audit the catalog, decide
which tools the model needs, write instructions that stop it inventing
products, and make every setting merchant-editable. That is the same
shape as the Solutions Engineer work — scope it, build it on the client's
stack, and explain it in plain words.
