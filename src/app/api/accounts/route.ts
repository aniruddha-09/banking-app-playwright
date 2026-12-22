import { NextResponse } from "next/server";
import { handleStoreError, isErrorResponse, requireApiUser } from "@/lib/http";
import { listAccounts } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireApiUser();
    if (isErrorResponse(user)) {
      return user;
    }
    return NextResponse.json({ accounts: listAccounts() });
  } catch (error) {
    return handleStoreError(error);
  }
}
