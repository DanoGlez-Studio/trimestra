/** Minimal MCP client for the tests: one JSON-RPC call to `/api/mcp`. */
export async function callMcp(
  handle: (request: Request) => Promise<Response>,
  token: string | null,
  method: string,
  params: unknown = {},
) {
  const response = await handle(
    new Request("http://localhost/api/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        "MCP-Protocol-Version": "2025-06-18",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
  );
  const text = await response.text();
  const json = text.startsWith("{") ? text : text.split("\n").find((line) => line.startsWith("data: {"))?.slice(6);
  return { status: response.status, headers: response.headers, body: json ? JSON.parse(json) : null };
}

export async function callTool(
  handle: (request: Request) => Promise<Response>,
  token: string,
  name: string,
  args: Record<string, unknown> = {},
) {
  const { body } = await callMcp(handle, token, "tools/call", { name, arguments: args });
  const text: string = body.result?.content?.[0]?.text ?? body.error?.message ?? "";
  const isError = Boolean(body.error || body.result?.isError);
  return { isError, text, data: isError ? null : JSON.parse(text) };
}
