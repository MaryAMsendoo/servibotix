import { NextRequest, NextResponse } from "next/server";

const API_BASE_URL =
  process.env.API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://localhost:3000/api/v1";

export async function POST(req: NextRequest) {
  const accessToken = req.cookies.get("serv_access_token")?.value;

  // Best-effort: notify backend of logout
  if (accessToken) {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`,
        },
        cache: "no-store",
      });
    } catch {
      // ignore — we'll clear cookies regardless
    }
  }

  const response = NextResponse.json({ success: true });
  response.cookies.delete("serv_access_token");
  response.cookies.delete("serv_refresh_token");
  return response;
}
