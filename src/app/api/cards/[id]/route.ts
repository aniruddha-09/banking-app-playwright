import { NextResponse } from "next/server";
import { handleStoreError, isErrorResponse, jsonError, requireApiUser } from "@/lib/http";
import { updateCard } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    if (isErrorResponse(user)) {
      return user;
    }

    const { id } = await context.params;
    let body: { frozen?: unknown; monthlyLimitCents?: unknown };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return jsonError(400, "Request body must be JSON.", "INVALID_JSON");
    }

    const patch: { frozen?: boolean; monthlyLimitCents?: number } = {};
    if (typeof body.frozen === "boolean") {
      patch.frozen = body.frozen;
    }
    if (typeof body.monthlyLimitCents === "number") {
      patch.monthlyLimitCents = body.monthlyLimitCents;
    }
    if (patch.frozen === undefined && patch.monthlyLimitCents === undefined) {
      return jsonError(400, "Provide frozen or monthlyLimitCents.", "INVALID_CARD_UPDATE");
    }

    return NextResponse.json({ card: updateCard(id, patch) });
  } catch (error) {
    return handleStoreError(error);
  }
}
