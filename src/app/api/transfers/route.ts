import { NextResponse } from "next/server";
import { handleStoreError, isErrorResponse, jsonError, requireApiUser, withChaos } from "@/lib/http";
import { createTransfer } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    if (isErrorResponse(user)) {
      return user;
    }

    const chaos = await withChaos(request);
    if (chaos) {
      return chaos;
    }

    let body: {
      fromAccountId?: unknown;
      toAccountId?: unknown;
      recipientName?: unknown;
      amountCents?: unknown;
      memo?: unknown;
    };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return jsonError(400, "Request body must be JSON.", "INVALID_JSON");
    }

    if (typeof body.fromAccountId !== "string" || typeof body.amountCents !== "number") {
      return jsonError(400, "fromAccountId and amountCents are required.", "INVALID_TRANSFER");
    }

    const result = await createTransfer(
      {
        fromAccountId: body.fromAccountId,
        toAccountId: typeof body.toAccountId === "string" ? body.toAccountId : undefined,
        recipientName: typeof body.recipientName === "string" ? body.recipientName : undefined,
        amountCents: body.amountCents,
        memo: typeof body.memo === "string" ? body.memo : undefined,
      },
      request.headers.get("Idempotency-Key") ?? undefined,
    );

    return NextResponse.json(
      { transfer: result.transfer, accounts: result.accounts },
      {
        status: result.httpStatus,
        headers: result.replayed ? { "Idempotent-Replayed": "true" } : undefined,
      },
    );
  } catch (error) {
    return handleStoreError(error);
  }
}
