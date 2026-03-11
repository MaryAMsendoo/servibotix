import { NextRequest, NextResponse } from "next/server";

const API_BASE_URL =
  process.env.API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://localhost:3000/api/v1";

const IS_PROD = process.env.NODE_ENV === "production";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Invalid request body" }, { status: 400 });
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ message: "Failed to reach backend server" }, { status: 502 });
  }

  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    const errBody = json as Record<string, string>;
    return NextResponse.json(
      { message: errBody.message || "Login failed", code: errBody.code },
      { status: res.status }
    );
  }

  const data = (json as Record<string, unknown>).data ?? json;
  const token = (data as Record<string, string>).token;
  const refreshToken = (data as Record<string, string>).refresh_token;

  if (!token || !refreshToken) {
    return NextResponse.json({ message: "Invalid response from server" }, { status: 500 });
  }

  const response = NextResponse.json({ success: true }, { status: 200 });

  response.cookies.set("serv_access_token", token, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: "lax",
    maxAge: 15 * 60, // 15 minutes
    path: "/",
  });

  response.cookies.set("serv_refresh_token", refreshToken, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60, // 7 days
    path: "/",
  });

  return response;
}
