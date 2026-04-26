"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";

interface GitHubUser {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  email: string | null;
  primaryEmail: string | null;
  company: string | null;
  location: string | null;
  public_repos: number;
  followers: number;
  following: number;
  html_url: string;
}

function ProfileView({ user, onSignOut }: { user: GitHubUser; onSignOut: () => void }) {
  const email = user.primaryEmail ?? user.email;

  return (
    <div>
      <h1>Your Profile</h1>
      <img src={user.avatar_url} alt={user.login} />

      <table>
        <tbody>
          <tr><td>Name</td><td>{user.name ?? "—"}</td></tr>
          <tr><td>Username</td><td>@{user.login}</td></tr>
          <tr><td>Email</td><td>{email ?? "—"}</td></tr>
          {user.bio && <tr><td>Bio</td><td>{user.bio}</td></tr>}
          {user.company && <tr><td>Company</td><td>{user.company}</td></tr>}
          {user.location && <tr><td>Location</td><td>{user.location}</td></tr>}
          <tr><td>Repos</td><td>{user.public_repos}</td></tr>
          <tr><td>Followers</td><td>{user.followers}</td></tr>
          <tr><td>Following</td><td>{user.following}</td></tr>
          <tr><td>GitHub</td><td><a href={user.html_url} target="_blank" rel="noreferrer">{user.html_url}</a></td></tr>
        </tbody>
      </table>

      <br />
      <button onClick={onSignOut}>Sign out</button>
    </div>
  );
}

function SignInView({ error }: { error: string | null }) {
  const errorMessages: Record<string, string> = {
    auth_failed: "Authentication failed. Please try again.",
    access_denied: "Access was denied.",
    no_code: "No authorization code received.",
  };

  return (
    <div>
      <h1>Sign in</h1>
      {error && <p className="error">{errorMessages[error] ?? `Error: ${error}`}</p>}
      <a className="btn" href="/api/auth/login">Sign in with GitHub</a>
    </div>
  );
}

function HomeInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [user, setUser] = useState<GitHubUser | null>(null);

  useEffect(() => {
    const encoded = searchParams.get("user");
    if (encoded) {
      try {
        const json = atob(encoded.replace(/-/g, "+").replace(/_/g, "/"));
        setUser(JSON.parse(json) as GitHubUser);
        router.replace("/", { scroll: false });
      } catch {
      }
    }
  }, [searchParams, router]);

  return user
    ? <ProfileView user={user} onSignOut={() => setUser(null)} />
    : <SignInView error={searchParams.get("error")} />;
}

export default function Home() {
  return (
    <Suspense>
      <HomeInner />
    </Suspense>
  );
}
