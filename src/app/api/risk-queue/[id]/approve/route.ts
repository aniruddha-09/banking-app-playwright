import { NextResponse } from "next/server";
import { handleStoreError, isErrorResponse, requireApiUser } from "@/lib/http";
import { approveRiskTransfer } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    if (isErrorResponse(user)) {
      return user;
    }
    const { id } = await context.params;
    const result = await approveRiskTransfer(id);
    return NextResponse.json({ transfer: result.transfer, accounts: result.accounts });
  } catch (error) {
    return handleStoreError(error);
  }
}
