// agent.js — SAP Pro Code MCP Agent (Northwind MCP - 3 Tools)
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { Client as McpClient } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

dotenv.config({ path: fileURLToPath(new URL('.env', import.meta.url)) });
 
// ─────────────────────────────────────────────
// STEP 1: Fetch OAuth Token from SAP BTP XSUAA
// ─────────────────────────────────────────────
async function fetchOAuthToken(tokenUrl, clientId, clientSecret) {
  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: 'grant_type=client_credentials'
  });
  const data = await response.json();
  if (!data.access_token) throw new Error('Token fetch failed: ' + JSON.stringify(data));
  return data.access_token;
}
 
// ─────────────────────────────────────────────
// STEP 2: Connect to SAP Integration Suite MCP Gateway
// ─────────────────────────────────────────────
async function connectToMcpGateway(token) {
  const transport = new StreamableHTTPClientTransport(
    new URL(process.env.MCP_SERVER_URL),
    {
      requestInit: {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    }
  );
  const client = new McpClient({ name: "sap-northwind-agent", version: "1.0.0" }, {});
  await client.connect(transport);
  return client;
}
 
// ─────────────────────────────────────────────
// STEP 3: Discover Available Tools
// ─────────────────────────────────────────────
async function discoverTools(client) {
  const { tools } = await client.listTools();
  console.log("Available Northwind MCP Tools:");
  tools.forEach(t => console.log(`  → ${t.name}: ${t.description}`));
  return tools;
}
 
// ─────────────────────────────────────────────
// STEP 4: Tool Definitions — Northwind MCP (3 Tools)
// ─────────────────────────────────────────────
 
// Tool 1: get_northwind_Employees
// Returns employee records. Supports $filter, $top, $select, $orderby
async function getEmployees(client, { filter, top, select, orderby } = {}) {
  console.log("\n Calling tool: get_northwind_Employees");
  const args = {};
  if (filter)  args.filter  = filter;   // e.g. "City eq 'London'"
  if (top)     args.top     = top;      // e.g. 5
  if (select)  args.select  = select;   // e.g. "FirstName,LastName,City"
  if (orderby) args.orderby = orderby;  // e.g. "LastName asc"
 
const result = await client.callTool({
  name: "get_northwind_Employees",
  arguments: args
});
  console.log("Employees Response:", JSON.stringify(result.content, null, 2));
  return result.content;
}
 
// Tool 2: get_northwind_Customers
// Returns customer records. Supports $filter, $top, $select, $orderby
async function getCustomers(client, { filter, top, select, orderby } = {}) {
  console.log("\n Calling tool: get_northwind_Customers");
  const args = {};
  if (filter)  args.filter  = filter;   // e.g. "Country eq 'Germany'"
  if (top)     args.top     = top;      // e.g. 10
  if (select)  args.select  = select;   // e.g. "CustomerID,CompanyName,Country"
  if (orderby) args.orderby = orderby;  // e.g. "CompanyName asc"
 
const result = await client.callTool({
  name: "get_northwind_Customers",
  arguments: args
});
  console.log("Customers Response:", JSON.stringify(result.content, null, 2));
  return result.content;
}
 
// Tool 3: get_northwind_Orders
// Returns order records. Supports $filter, $top, $select, $orderby
async function getOrders(client, { filter, top, select, orderby } = {}) {
  console.log("\n Calling tool: get_northwind_Orders");
  const args = {};
  if (filter)  args.filter  = filter;   // e.g. "ShipCountry eq 'France'"
  if (top)     args.top     = top;      // e.g. 5
  if (select)  args.select  = select;   // e.g. "OrderID,ShipCountry,ShipCity"
  if (orderby) args.orderby = orderby;  // e.g. "OrderDate desc"
 
const result = await client.callTool({
  name: "get_northwind_Orders",
  arguments: args
});
  console.log("Orders Response:", JSON.stringify(result.content, null, 2));
  return result.content;
}
 
// ─────────────────────────────────────────────
// MAIN: Orchestrate All 3 Tool Calls
// ─────────────────────────────────────────────
async function main() {
  try {
    // 1. Get OAuth token
    const token = await fetchOAuthToken(
      process.env.MCP_TOKEN_URL,
      process.env.MCP_CLIENT_ID,
      process.env.MCP_CLIENT_SECRET
    );
    console.log("Token obtained successfully.");
 
    // 2. Connect to MCP Gateway
    const client = await connectToMcpGateway(token);
    console.log("Connected to SAP Integration Suite MCP Gateway (northwind_MCP).");
 
    // 3. Discover tools (confirms all 3 are available)
    await discoverTools(client);
 
    // ── TOOL CALLS ──────────────────────────────
 
    // Call Tool 1: Get top 3 employees in London, sorted by LastName
    await getEmployees(client, {
      filter:  "City eq 'London'",
      top:     3,
      select:  "FirstName,LastName,City",
      orderby: "LastName asc"
    });
 
    // Call Tool 2: Get top 5 customers from Germany
    await getCustomers(client, {
      filter:  "Country eq 'Germany'",
      top:     5,
      select:  "CustomerID,CompanyName,Country",
      orderby: "CompanyName asc"
    });
 
    // Call Tool 3: Get top 5 most recent orders shipped to France
    await getOrders(client, {
      filter:  "ShipCountry eq 'France'",
      top:     5,
      select:  "OrderID,ShipCountry,ShipCity,OrderDate",
      orderby: "OrderDate desc"
    });
 
  } catch (err) {
    console.error("Agent error:", err.message);
  }
}
 
main();