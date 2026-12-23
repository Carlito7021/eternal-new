```javascript
const SESSION_COOKIE = "eternal_session";
const STATE_COOKIE = "eternal_oauth_state";
const SESSION_TTL = 60 * 60 * 24 * 30;

const REDIRECT_PATH = "/auth/discord/callback";

// ==========================================
// UTILITIES
// ==========================================

function randomToken(bytes = 32) {
  const array = new Uint8Array(bytes);
  crypto.getRandomValues(array);

  return Array.from(array, b =>
    b.toString(16).padStart(2, "0")
  ).join("");
}

function getCookie(request, name) {
  const cookies = request.headers.get("Cookie") || "";

  const item = cookies
    .split(";")
    .map(v => v.trim())
    .find(v => v.startsWith(name + "="));

  return item
    ? decodeURIComponent(item.slice(name.length + 1))
    : null;
}

function makeCookie(name, value, maxAge) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

function clearCookie(name) {
  return makeCookie(name, "", 0);
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function redirect(location, cookies = []) {
  const headers = new Headers({
    "Location": location,
    "Cache-Control": "no-store"
  });

  for (const value of cookies) {
    headers.append("Set-Cookie", value);
  }

  return new Response(null, {
    status: 302,
    headers
  });
}

// ==========================================
// SESSION VERIFICATION
// ==========================================

async function getSessionUser(request, env) {
  const sessionId = getCookie(request, SESSION_COOKIE);

  if (!sessionId) {
    return null;
  }

  const stored = await env.SESSIONS.get(sessionId);

  if (!stored) {
    return null;
  }

  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

// ==========================================
// CUSTOM LOGIN PAGE
// ==========================================

function loginPage() {
  return new Response(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">

  <meta name="theme-color" content="#111313">
  <meta name="robots" content="noindex, nofollow">

  <title>Login Required | Project Eternal</title>

  <link rel="icon" type="image/png" href="/favicon.png">

  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      min-height: 100vh;
      background: #111313;
      color: #f3f5f7;
      font-family: Arial, Helvetica, sans-serif;
      display: flex;
      flex-direction: column;
    }

    .background {
      position: fixed;
      inset: 0;
      background:
        linear-gradient(
          rgba(10, 12, 14, .72),
          rgba(10, 12, 14, .88)
        ),
        radial-gradient(
          circle at 50% 45%,
          rgba(138, 218, 131, .13),
          transparent 55%
        );
      z-index: -1;
    }

    header {
      height: 76px;
      display: flex;
      align-items: center;
      padding: 0 6%;
      border-bottom: 1px solid rgba(255,255,255,.07);
      background: rgba(14,16,19,.65);
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .logo {
      width: 43px;
      height: 43px;
      object-fit: contain;
      display: block;
    }

    .brand-text {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .brand-text span:first-child {
      font-size: 10px;
      letter-spacing: 4px;
      font-weight: 700;
    }

    .brand-text span:last-child {
      font-size: 19px;
      font-weight: 800;
      letter-spacing: 1px;
    }

    main {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 35px 20px;
    }

    .login-card {
      width: 100%;
      max-width: 440px;
      padding: 48px 35px;
      text-align: center;
      background: rgba(14,16,19,.94);
      border: 1px solid rgba(138,218,131,.65);
      border-radius: 15px;
      box-shadow:
        0 0 45px rgba(0,0,0,.35),
        0 0 30px rgba(138,218,131,.05);
    }

    .eternal-mark {
      display: block;
      width: 75px;
      height: 75px;
      object-fit: contain;
      margin: 0 auto 17px;
    }

    h1 {
      font-size: 25px;
      margin-bottom: 13px;
    }

    .description {
      color: #aeb5b3;
      font-size: 14px;
      line-height: 1.7;
      margin-bottom: 30px;
    }

    .discord-button {
      width: 100%;
      min-height: 50px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 11px;
      background: #5865F2;
      color: white;
      text-decoration: none;
      border-radius: 7px;
      font-size: 14px;
      font-weight: 700;
      transition: background .2s, transform .2s;
    }

    .discord-button:hover {
      background: #4752c4;
      transform: translateY(-2px);
    }

    .discord-button svg {
      width: 22px;
      height: 22px;
      fill: white;
    }

    .separator {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 23px 0;
      color: #727a78;
      font-size: 12px;
    }

    .separator::before,
    .separator::after {
      content: "";
      flex: 1;
      height: 1px;
      background: rgba(255,255,255,.12);
    }

    .community {
      color: #aeb5b3;
      font-size: 12px;
      line-height: 1.6;
    }

    footer {
      padding: 25px 6%;
      border-top: 1px solid rgba(255,255,255,.07);
      color: #727a78;
      font-size: 11px;
      text-align: center;
    }

    @media (max-width: 480px) {
      header {
        height: 65px;
        padding: 0 22px;
      }

      .login-card {
        padding: 40px 23px;
      }

      h1 {
        font-size: 22px;
      }
    }
  </style>
</head>

<body>

  <div class="background"></div>

  <header>
    <div class="brand">

      <img
        src="/logo.png"
        alt="Project Eternal"
        class="logo"
      >

      <div class="brand-text">
        <span>PROJECT</span>
        <span>ETERNAL</span>
      </div>

    </div>
  </header>

  <main>
    <section class="login-card">

      <img
        src="/logo.png"
        alt="Project Eternal"
        class="eternal-mark"
      >

      <h1>Welcome to Project Eternal</h1>

      <p class="description">
        You need to log in with Discord to
        access Project Eternal and continue
        your journey.
      </p>

      <a class="discord-button" href="/auth/discord">

        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19.73 5.1a18.2 18.2 0 0 0-4.5-1.4l-.55 1.12a16.7 16.7 0 0 0-5.36 0l-.56-1.12a18.1 18.1 0 0 0-4.5 1.4C1.4 9.27.63 13.34 1.01 17.35a18.2 18.2 0 0 0 5.54 2.8l1.2-1.96a11.8 11.8 0 0 1-1.89-.91l.46-.36a13.1 13.1 0 0 0 11.36 0l.46.36c-.6.36-1.24.66-1.9.91l1.2 1.96a18.1 18.1 0 0 0 5.55-2.8c.44-4.65-.75-8.68-3.26-12.25ZM8.49 14.92c-1.1 0-2-.99-2-2.21s.88-2.22 2-2.22 2.02.99 2 2.22c0 1.22-.88 2.21-2 2.21Zm7.02 0c-1.1 0-2-.99-2-2.21s.88-2.22 2-2.22 2.02.99 2 2.22c0 1.22-.88 2.21-2 2.21Z"/>
        </svg>

        Login with Discord

      </a>

      <div class="separator">or</div>

      <p class="community">
        Join our community and become part of
        Project Eternal!
      </p>

    </section>
  </main>

  <footer>
    © Project Eternal. All rights reserved.
  </footer>

</body>
</html>`, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin"
    }
  });
}

// ==========================================
// MAIN WORKER
// ==========================================

async function handleRequest(request, env) {
  const url = new URL(request.url);

  const redirectUri = `${url.origin}${REDIRECT_PATH}`;

  // ========================================
  // PUBLIC IMAGES
  // ========================================

  // These images are accessible without login.
  // All other website files remain protected.

  if (
    request.method === "GET" &&
    (
      url.pathname === "/logo.png" ||
      url.pathname === "/favicon.png"
    )
  ) {
    return env.ASSETS.fetch(request);
  }

  // ========================================
  // CHECK SESSION
  // ========================================

  const user = await getSessionUser(request, env);

  // ========================================
  // DISCORD LOGIN
  // ========================================

  if (
    url.pathname === "/auth/discord" &&
    request.method === "GET"
  ) {
    if (user) {
      return redirect("/");
    }

    if (!env.DISCORD_CLIENT_ID) {
      return new Response(
        "Discord Client ID não configurado.",
        { status: 500 }
      );
    }

    const state = randomToken();

    const authorize = new URL(
      "https://discord.com/oauth2/authorize"
    );

    authorize.searchParams.set(
      "client_id",
      env.DISCORD_CLIENT_ID
    );

    authorize.searchParams.set("response_type", "code");
    authorize.searchParams.set("redirect_uri", redirectUri);
    authorize.searchParams.set("scope", "identify");
    authorize.searchParams.set("state", state);

    return redirect(authorize.toString(), [
      makeCookie(STATE_COOKIE, state, 600)
    ]);
  }

  // ========================================
  // DISCORD CALLBACK
  // ========================================

  if (
    url.pathname === REDIRECT_PATH &&
    request.method === "GET"
  ) {
    if (url.searchParams.get("error")) {
      return new Response(
        "O login com Discord foi cancelado ou recusado.",
        { status: 400 }
      );
    }

    const code = url.searchParams.get("code");
    const returnedState = url.searchParams.get("state");
    const savedState = getCookie(request, STATE_COOKIE);
    const issuer = url.searchParams.get("iss");

    if (
      !code ||
      !returnedState ||
      !savedState ||
      returnedState !== savedState ||
      (issuer && issuer !== "https://discord.com")
    ) {
      return new Response(
        "Falha na validação da autenticação Discord.",
        {
          status: 400,
          headers: {
            "Set-Cookie": clearCookie(STATE_COOKIE),
            "Cache-Control": "no-store"
          }
        }
      );
    }

    if (!env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET) {
      return new Response(
        "Credenciais Discord não configuradas.",
        { status: 500 }
      );
    }

    // EXCHANGE AUTHORIZATION CODE

    const tokenResponse = await fetch(
      "https://discord.com/api/oauth2/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
          client_id: env.DISCORD_CLIENT_ID,
          client_secret: env.DISCORD_CLIENT_SECRET,
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri
        })
      }
    );

    if (!tokenResponse.ok) {
      return new Response(
        "Não foi possível autenticar com o Discord.",
        { status: 502 }
      );
    }

    const tokenData = await tokenResponse.json();

    // GET DISCORD USER

    const userResponse = await fetch(
      "https://discord.com/api/v10/users/@me",
      {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`
        }
      }
    );

    if (!userResponse.ok) {
      return new Response(
        "Não foi possível obter os dados do Discord.",
        { status: 502 }
      );
    }

    const discordUser = await userResponse.json();

    const discordUserData = {
      id: String(discordUser.id),
      username: String(discordUser.username || ""),
      global_name: String(discordUser.global_name || ""),
      avatar: discordUser.avatar
        ? String(discordUser.avatar)
        : null
    };

    // CREATE SESSION

    const sessionId = randomToken();

    await env.SESSIONS.put(
      sessionId,
      JSON.stringify(discordUserData),
      {
        expirationTtl: SESSION_TTL
      }
    );

    return redirect("/", [
      makeCookie(SESSION_COOKIE, sessionId, SESSION_TTL),
      clearCookie(STATE_COOKIE)
    ]);
  }

  // ========================================
  // GET LOGGED USER
  // ========================================

  if (
    url.pathname === "/api/me" &&
    request.method === "GET"
  ) {
    return json({
      user: user || null
    });
  }

  // ========================================
  // LOGOUT
  // ========================================

  if (
    url.pathname === "/auth/logout" &&
    request.method === "POST"
  ) {
    const sessionId = getCookie(request, SESSION_COOKIE);

    if (sessionId) {
      await env.SESSIONS.delete(sessionId);
    }

    return new Response(
      JSON.stringify({ success: true }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Set-Cookie": clearCookie(SESSION_COOKIE),
          "Cache-Control": "no-store"
        }
      }
    );
  }

  // ========================================
  // MANDATORY DISCORD LOGIN
  // ========================================

  if (!user) {
    const response = loginPage();

    const sessionId = getCookie(request, SESSION_COOKIE);

    if (sessionId) {
      response.headers.append(
        "Set-Cookie",
        clearCookie(SESSION_COOKIE)
      );
    }

    return response;
  }

  // ========================================
  // AUTHENTICATED WEBSITE
  // ========================================

  return env.ASSETS.fetch(request);
}

// ==========================================
// EXPORT
// ==========================================

export default {
  async fetch(request, env) {
    try {
      return await handleRequest(request, env);
    } catch (error) {
      console.error("Worker error:", error);

      return new Response(
        "Erro interno ao processar a solicitação.",
        { status: 500 }
      );
    }
  }
};
```
