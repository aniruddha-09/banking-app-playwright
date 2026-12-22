import { NextResponse } from "next/server";
import { handleStoreError, isErrorResponse, requireApiUser } from "@/lib/http";
import { listRiskQueue, pendingReviewCount } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireApiUser();
    if (isErrorResponse(user)) {
      return user;
    }
    const items = listRiskQueue();
    return NextResponse.json({ items, pendingCount: pendingReviewCount() });
  } catch (error) {
    return handleStoreError(error);
  }
}
