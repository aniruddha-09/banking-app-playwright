import { NextResponse } from "next/server";
import { handleStoreError, isErrorResponse, requireApiUser } from "@/lib/http";
import { listTransactions } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    if (isErrorResponse(user)) {
      return user;
    }

    const { searchParams } = new URL(request.url);
    const limitParam = searchParams.get("limit");
    const limit = limitParam ? Number(limitParam) : undefined;
    const transactions = listTransactions({
      q: searchParams.get("q") ?? undefined,
      type: searchParams.get("type") ?? undefined,
      category: searchParams.get("category") ?? undefined,
      accountId: searchParams.get("accountId") ?? undefined,
      limit: Number.isFinite(limit) ? limit : undefined,
    });

    return NextResponse.json({ transactions, total: transactions.length });
  } catch (error) {
    return handleStoreError(error);
  }
}
