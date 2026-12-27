export default function Home() {
  return (
    <main>
      <h1>Noor Skin catalog MCP server</h1>
      <p>
        This small server gives the AI shopping assistant on{" "}
        <a href="https://tensordemo.myshopify.com">tensordemo.myshopify.com</a> three tools over
        the store catalog: <code>search_products</code>, <code>get_product</code> and{" "}
        <code>list_collections</code>.
      </p>
      <p>
        MCP endpoint: <code>/api/mcp</code> (Streamable HTTP, stateless). Built with AI Connect by
        TensorPass: the answers run on the visitor&apos;s own AI account, this server only serves
        catalog data.
      </p>
    </main>
  );
}
