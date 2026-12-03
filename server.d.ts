export function createConsentHandler(opts: {
  site: string;
  sinkUrl?: string;
  sinkToken?: string;
  allowedOrigins?: string[];
}): (ctx: { request: Request; clientAddress?: string }) => Promise<Response>;
