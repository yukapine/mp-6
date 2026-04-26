import { NextRequest, NextResponse } from "next/server";

async function exchangeCodeForToken(code: string): Promise<string> {
  const response = await fetch(
    "https://github.com/login/oauth/access_token",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: process.env.OAUTH_REDIRECT_URI,
      }),
    }
  );

  if (!response.ok) {
    throw new Error("Failed to exchange code for token");
  }

  const data = await response.json();

  if (data.error) {
    throw new Error(data.error_description ?? data.error);
  }

  return data.access_token as string;
}

async function fetchGitHubUser(accessToken: string) {
  const [userRes, emailRes] = await Promise.all([
    fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
      },
    }),
    fetch("https://api.github.com/user/emails", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
      },
    }),
  ]);

  if (!userRes.ok) {
    throw new Error("Failed to fetch GitHub user");
  }

  const user = await userRes.json();

  let primaryEmail: string | null = null;
  if (emailRes.ok) {
    const emails: { email: string; primary: boolean; verified: boolean }[] =
      await emailRes.json();
    const primary = emails.find((e) => e.primary && e.verified);
    primaryEmail = primary?.email ?? null;
  }

  return { ...user, primaryEmail };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  if (error || !code) {
    const reason = error ?? "no_code";
    return NextResponse.redirect(
      new URL(`/?error=${encodeURIComponent(reason)}`, request.url)
    );
  }

  try {
    const accessToken = await exchangeCodeForToken(code);
    const user = await fetchGitHubUser(accessToken);
    const encoded = Buffer.from(JSON.stringify(user)).toString("base64url");

    return NextResponse.redirect(
      new URL(`/?user=${encoded}`, request.url)
    );
  } catch (err) {
    console.error("OAuth callback error:", err);
    return NextResponse.redirect(
      new URL("/?error=auth_failed", request.url)
    );
  }
}
