// Route d'exemple du connecteur privé Oto : `GET /api/v1/status`, sur le même service que l'outil
// MCP `get_status` (mcp-patterns § 1 : un service, trois adaptateurs). Contrat : `statusContract`.
import { statusContract } from "@/lib/api/contract"
import { apiRoute } from "@/lib/api/route"
import { getStatus } from "@/lib/services/status-service"

export const GET = apiRoute(statusContract, (caller, input) => getStatus(caller, input))
