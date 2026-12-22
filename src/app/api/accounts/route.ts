import { NextResponse } from "next/server";
import { handleStoreError, isErrorResponse, requireApiUser, withChaos } from "@/lib/http";
import { listAccounts } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    if (isErrorResponse(user)) {
      return user;
    }
    const chaos = await withChaos(request);
    if (chaos) {
      return chaos;
    }
    return NextResponse.json({ accounts: listAccounts() });
  } catch (error) {
    return handleStoreError(error);
  }
}
