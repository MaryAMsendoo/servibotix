import { NextRequest, NextResponse } from "next/server";

const API_BASE_URL =
  process.env.API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://localhost:3000/api/v1";

const IS_PROD = process.env.NODE_ENV === "production";

export async function POST(req: NextRequest) {
  const refreshToken = req.cookies.get("serv_refresh_token")?.value;

  if (!refreshToken) {
    return NextResponse.json({ message: "No refresh token" }, { status: 401 });
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ message: "Failed to reach backend server" }, { status: 502 });
  }

  if (!res.ok) {
    const response = NextResponse.json({ message: "Refresh failed" }, { status: 401 });
    response.cookies.delete("serv_access_token");
    response.cookies.delete("serv_refresh_token");
    return response;
  }

  const json = await res.json().catch(() => ({}));
  const data = (json as Record<string, unknown>).data ?? json;
  const newToken = (data as Record<string, string>).token;
  const newRefresh = (data as Record<string, string>).refresh_token;

  if (!newToken || !newRefresh) {
    return NextResponse.json({ message: "Invalid refresh response" }, { status: 500 });
  }

  const response = NextResponse.json({ success: true });

  response.cookies.set("serv_access_token", newToken, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: "lax",
    maxAge: 15 * 60,
    path: "/",
  });

  response.cookies.set("serv_refresh_token", newRefresh, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60,
    path: "/",
  });

  return response;
}
