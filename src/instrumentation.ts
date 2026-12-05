import { captureServerError } from "@/lib/monitoring/capture";

type NextErrorRequest = {
  path: string;
  method: string;
  headers: Headers;
};

type NextErrorContext = {
  routePath?: string;
  routeType?: string;
  routerKind?: string;
};

export async function onRequestError(
  error: unknown,
  request: NextErrorRequest,
  context: NextErrorContext,
) {
  await captureServerError(error, {
    route: request.path || context.routePath,
    method: request.method,
    request_id: request.headers.get("x-request-id") ?? undefined,
    metadata: {
      router: context.routerKind,
      route_type: context.routeType,
    },
  });
}
