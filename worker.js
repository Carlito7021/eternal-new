
const SESSION_COOKIE = "eternal_session";
const STATE_COOKIE = "eternal_oauth_state";
const SESSION_TTL = 60 * 60 * 24 * 30;

const REDIRECT_PATH = "/auth/discord/callback";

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

async function handleRequest(request, env) {
  const url = new URL(request.url);

  const redirectUri = `${url.origin}${REDIRECT_PATH}`;

  // DISCORD LOGIN
  if (
    url.pathname === "/auth/discord" &&
    request.method === "GET"
  ) {
    if (!env.DISCORD_CLIENT_ID) {
      return new Response("Discord Client ID não configurado.", {
        status: 500
      });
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

  // DISCORD CALLBACK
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

    const user = {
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
      JSON.stringify(user),
      {
        expirationTtl: SESSION_TTL
      }
    );

    return redirect("/", [
      makeCookie(SESSION_COOKIE, sessionId, SESSION_TTL),
      clearCookie(STATE_COOKIE)
    ]);
  }

  // GET LOGGED USER
  if (
    url.pathname === "/api/me" &&
    request.method === "GET"
  ) {
    const sessionId = getCookie(request, SESSION_COOKIE);

    if (!sessionId) {
      return json({ user: null });
    }

    const stored = await env.SESSIONS.get(sessionId);

    if (!stored) {
      return json({ user: null });
    }

    try {
      return json({
        user: JSON.parse(stored)
      });
    } catch {
      return json({ user: null });
    }
  }

  // LOGOUT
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

  // STATIC WEBSITE
  return env.ASSETS.fetch(request);
}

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
