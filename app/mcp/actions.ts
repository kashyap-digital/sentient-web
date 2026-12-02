import {
  DEFAULT_MCP_CONFIG,
  McpConfigData,
  McpRequestMessage,
  ServerConfig,
  ServerStatusResponse,
} from "./types";

// Static Cloudflare Pages export runs strictly in the browser;
// local Node stdio MCP processes are disabled here (remote MCP runs via the Sentient Gateway Worker).
export async function getClientsStatus(
  _accessCode: string,
): Promise<Record<string, ServerStatusResponse>> {
  return {};
}

export async function getClientTools(
  _clientId: string,
  _accessCode: string,
) {
  return null;
}

export async function getAvailableClientsCount(_accessCode: string) {
  return 0;
}

export async function getAllTools(_accessCode: string) {
  return [] as any[];
}

export async function initializeMcpSystem(_accessCode: string) {
  return DEFAULT_MCP_CONFIG;
}

export async function addMcpServer(
  _clientId: string,
  _config: ServerConfig,
  _accessCode: string,
) {
  return DEFAULT_MCP_CONFIG;
}

export async function pauseMcpServer(
  _clientId: string,
  _accessCode: string,
) {
  return DEFAULT_MCP_CONFIG;
}

export async function resumeMcpServer(
  _clientId: string,
  _accessCode: string,
): Promise<void> {}

export async function removeMcpServer(
  _clientId: string,
  _accessCode: string,
) {
  return DEFAULT_MCP_CONFIG;
}

export async function restartAllClients(_accessCode: string) {
  return DEFAULT_MCP_CONFIG;
}

export async function executeMcpAction(
  _clientId: string,
  _request: McpRequestMessage,
  _accessCode: string,
) {
  return null;
}

export async function getMcpConfigFromFile(
  _accessCode: string,
): Promise<McpConfigData> {
  return DEFAULT_MCP_CONFIG;
}

export async function isMcpEnabled() {
  return false;
}
