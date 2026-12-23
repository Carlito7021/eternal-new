/* ========================================
   PROJECT ETERNAL
======================================== */


/* ========================================
   BACKGROUND SLIDESHOW - CROSSFADE
======================================== */

const hero = document.querySelector(".hero");

const imagens = [
    "fortnite-hero 1.png",
    "fortnite-hero 2.png",
    "fortnite-hero 3.png"
];

let imagemAtual = 0;
let camadaAtiva = 0;

if (hero && imagens.length > 0) {
    const slideshow = document.createElement("div");

    slideshow.className = "background-slideshow";
    slideshow.setAttribute("aria-hidden", "true");

    const camadas = [0, 1].map(() => {
        const camada = document.createElement("div");

        camada.className = "background-slide";
        slideshow.appendChild(camada);

        return camada;
    });

    hero.prepend(slideshow);

    const imagensCarregadas = imagens.map((src) => {
        const img = new Image();
        img.src = src;
        return img;
    });

    async function trocarImagem() {
        const proximaImagem = (imagemAtual + 1) % imagens.length;
        const proximaCamada = 1 - camadaAtiva;
        const imagem = imagensCarregadas[proximaImagem];

        try {
            if (!imagem.complete) {
                await new Promise((resolve, reject) => {
                    imagem.onload = resolve;
                    imagem.onerror = reject;
                });
            }

            if (!imagem.naturalWidth) return;

            camadas[proximaCamada].style.backgroundImage =
                `url("${imagens[proximaImagem]}")`;

            camadas[proximaCamada].classList.add("is-active");
            camadas[camadaAtiva].classList.remove("is-active");

            imagemAtual = proximaImagem;
            camadaAtiva = proximaCamada;

        } catch (error) {
            console.warn("Could not load slideshow image:", error);
        }
    }

    const primeiraImagem = imagensCarregadas[0];

    if (primeiraImagem.complete && primeiraImagem.naturalWidth > 0) {
        camadas[0].style.backgroundImage = `url("${imagens[0]}")`;
        camadas[0].classList.add("is-active");
    } else {
        primeiraImagem.addEventListener("load", () => {
            camadas[0].style.backgroundImage = `url("${imagens[0]}")`;
            camadas[0].classList.add("is-active");
        }, { once: true });
    }

    window.setInterval(trocarImagem, 10000);
}


/* ========================================
   SETTINGS PANEL
======================================== */

const panel = document.getElementById("panel");
const settingsButton = document.getElementById("settings");

if (settingsButton && panel) {
    settingsButton.addEventListener("click", () => {
        const isOpen = panel.classList.toggle("show");

        settingsButton.classList.toggle("active", isOpen);
        settingsButton.setAttribute("aria-expanded", String(isOpen));
        panel.setAttribute("aria-hidden", String(!isOpen));
    });
}


/* ========================================
   DISCORD AUTHENTICATION
======================================== */

const account = document.getElementById("account");

async function loadDiscordAccount() {
    if (!account) return;

    try {
        const response = await fetch("/api/me", {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Failed to check Discord session");
        }

        const data = await response.json();

        if (!data.user) {
            renderLoginButton();
            return;
        }

        renderLoggedInUser(data.user);

    } catch (error) {
        console.warn("Discord session unavailable:", error);
        renderLoginButton();
    }
}


function renderLoginButton() {
    if (!account) return;

    account.replaceChildren();

    const link = document.createElement("a");

    link.href = "/auth/discord";
    link.className = "discord-login";

    const icon = document.createElement("i");
    icon.className = "fa-brands fa-discord";
    icon.setAttribute("aria-hidden", "true");

    const text = document.createElement("span");
    text.textContent = "LOGIN WITH DISCORD";

    link.append(icon, text);
    account.appendChild(link);
}


function renderLoggedInUser(user) {
    if (!account) return;

    account.replaceChildren();

    const profile = document.createElement("a");

    profile.className = "discord-profile";
    profile.href = "https://discord.com/users/" + encodeURIComponent(user.id);
    profile.target = "_blank";
    profile.rel = "noopener noreferrer";
    profile.title = "View Discord profile";

    const avatar = document.createElement("img");

    avatar.className = "account-avatar";
    avatar.alt = "Discord avatar";

    if (user.avatar) {
        const extension = user.avatar.startsWith("a_") ? "gif" : "png";

        avatar.src =
            `https://cdn.discordapp.com/avatars/${encodeURIComponent(user.id)}/${encodeURIComponent(user.avatar)}.${extension}?size=64`;
    } else {
        avatar.src =
            `https://cdn.discordapp.com/embed/avatars/${Number(user.id) % 6}.png`;
    }

    const name = document.createElement("span");

    name.className = "account-name";
    name.textContent =
        user.global_name || user.username || "Discord User";

    profile.append(avatar, name);

    const logout = document.createElement("button");

    logout.className = "discord-logout";
    logout.type = "button";
    logout.textContent = "LOGOUT";

    logout.addEventListener("click", logoutDiscord);

    account.append(profile, logout);
}


async function logoutDiscord() {
    try {
        const response = await fetch("/auth/logout", {
            method: "POST",
            credentials: "same-origin"
        });

        if (!response.ok) {
            throw new Error("Could not log out");
        }

        renderLoginButton();

    } catch (error) {
        console.error("Discord logout error:", error);
    }
}


loadDiscordAccount();


/* ========================================
   UNAVAILABLE VERSION LINKS
======================================== */

document.querySelectorAll(".setting-link.unavailable").forEach((link) => {
    link.addEventListener("click", (event) => {
        event.preventDefault();
    });
});


/* ========================================
   DOWNLOAD BUTTON EFFECTS
======================================== */

const launchButton = document.getElementById("launch");

if (launchButton) {
    const movementAllowed = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    );

    if (movementAllowed.matches) {
        launchButton.addEventListener("pointermove", (event) => {
            const rect = launchButton.getBoundingClientRect();

            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;

            const moveX = (x - rect.width / 2) * 0.018;
            const moveY = (y - rect.height / 2) * 0.018;

            launchButton.style.setProperty("--move-x", `${moveX}px`);
            launchButton.style.setProperty("--move-y", `${moveY}px`);

            const shinePosition = (x / rect.width) * 200 - 100;

            launchButton.style.setProperty(
                "--shine-position",
                `${shinePosition}%`
            );
        });

        launchButton.addEventListener("pointerleave", () => {
            launchButton.style.setProperty("--move-x", "0px");
            launchButton.style.setProperty("--move-y", "0px");
            launchButton.style.setProperty("--shine-position", "-120%");
        });
    }

    launchButton.addEventListener("click", () => {
        launchButton.classList.add("is-clicked");

        window.setTimeout(() => {
            launchButton.classList.remove("is-clicked");
        }, 160);
    });
}