import { NextRequest, NextResponse } from "next/server";
import type { AppState, EditInterface } from "@/types/InitialStatus";
import { getStoreShell } from "@/lib/store/storeData";

type EditorStoreResult =
  | { ok: true; data: AppState }
  | { ok: false; response: NextResponse };

export function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function getEditorStore(
  request: NextRequest,
  shop: string,
): Promise<EditorStoreResult> {
  const headerKey =
    request.headers.get("x-editor-key") ??
    (() => {
      const auth = request.headers.get("authorization");
      if (!auth) return null;
      const parts = auth.split(" ");
      return parts.length === 2 && parts[0].toLowerCase() === "bearer"
        ? parts[1]
        : auth;
    })();

  if (!headerKey) {
    return {
      ok: false,
      response: privateJson({ error: "Editor key required" }, 401),
    };
  }

  const store = await getStoreShell(shop);
  if (!store) {
    return {
      ok: false,
      response: privateJson({ error: "Store not found" }, 404),
    };
  }

  const editorValue = `${store.Editor ?? ""}`;
  if (!editorValue) {
    return {
      ok: false,
      response: privateJson({ error: "Store has no editor configured" }, 403),
    };
  }

  if (headerKey !== editorValue) {
    return {
      ok: false,
      response: privateJson(
        { error: "Unauthorized - editor key mismatch" },
        401,
      ),
    };
  }

  if (!store.sitioweb) {
    return {
      ok: false,
      response: privateJson({ error: "Not Web" }, 400),
    };
  }

  if (!store.active) {
    return {
      ok: false,
      response: privateJson({ error: "Unavailable" }, 400),
    };
  }

  return { ok: true, data: transformData(store) };
}

function transformData(store: AppState): AppState {
  let editParsed = store.edit;
  if (typeof store.edit === "string") {
    try {
      editParsed = JSON.parse(store.edit);
    } catch {
      editParsed = {} as EditInterface;
    }
  }

  return {
    ...store,
    edit: editParsed,
    products:
      store.products?.map((product) => ({
        ...product,
        Cant: 0,
        comparar: false,
      })) ?? [],
    envios:
      store.envios?.map((envio) => ({
        ...envio,
        precio: Number(envio.precio),
      })) ?? [],
  };
}
