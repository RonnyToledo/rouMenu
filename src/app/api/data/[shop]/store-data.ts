import { NextRequest, NextResponse } from "next/server";
import type { AppState, EditInterface } from "@/types/InitialStatus";
import { authenticateStoreOwner } from "@/lib/auth/store-owner-api";

type OwnerStoreResult =
  | { ok: true; data: AppState }
  | { ok: false; response: NextResponse };

export function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function getOwnerStore(
  request: NextRequest,
  shop: string,
): Promise<OwnerStoreResult> {
  const owner = await authenticateStoreOwner(request, shop);
  if (!owner.ok) return owner;

  const { store } = owner;

  if (!store.slug) {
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
