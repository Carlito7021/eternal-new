/* =========================================================
   PROJECT ETERNAL — MAIN JAVASCRIPT
   01. Hero background slideshow
   02. Other Versions dropdown
   03. Discord authentication
   04. Install button interaction
   05. Video placeholders
   ========================================================= */

/* 01. HERO BACKGROUND SLIDESHOW */
function initBackgroundSlideshow() {
    const hero = document.querySelector(".hero");

    if (!hero) return;

    const images = [
        "fortnite-hero 1.png",
        "fortnite-hero 2.png",
        "fortnite-hero 3.png"
    ];

    if (!images.length) return;

    const slideshow = document.createElement("div");
    slideshow.className = "background-slideshow";
    slideshow.setAttribute("aria-hidden", "true");

    const layers = Array.from({ length: 2 }, () => {
        const layer = document.createElement("div");
        layer.className = "background-slide";
        slideshow.appendChild(layer);
        return layer;
    });

    hero.prepend(slideshow);

    const preloadedImages = images.map((src) => {
        const image = new Image();
        image.src = src;
        return image;
    });

    let currentImage = 0;
    let activeLayer = 0;

    function showImage(imageIndex, layerIndex) {
        layers[layerIndex].style.backgroundImage =
            `url("${images[imageIndex]}")`;

        layers[layerIndex].classList.add("is-active");
    }

    function showFirstImage() {
        const firstImage = preloadedImages[0];

        if (firstImage.complete && firstImage.naturalWidth) {
            showImage(0, 0);
            return;
        }

        firstImage.addEventListener("load", () => {
            showImage(0, 0);
        }, { once: true });
    }

    async function showNextImage() {
        const nextIndex = (currentImage + 1) % images.length;
        const nextLayer = 1 - activeLayer;
        const image = preloadedImages[nextIndex];

        try {
            if (!image.complete) {
                await new Promise((resolve, reject) => {
                    image.onload = resolve;
                    image.onerror = reject;
                });
            }

            if (!image.naturalWidth) return;

            showImage(nextIndex, nextLayer);
            layers[activeLayer].classList.remove("is-active");

            currentImage = nextIndex;
            activeLayer = nextLayer;
        } catch (error) {
            console.warn("Background image unavailable:", images[nextIndex], error);
        }
    }

    showFirstImage();
    window.setInterval(showNextImage, 10000);
}

/* 02. OTHER VERSIONS DROPDOWN */
function initVersionsPanel() {
    const panel = document.getElementById("panel");
    const settingsButton = document.getElementById("settings");

    if (!panel || !settingsButton) return;

    settingsButton.addEventListener("click", () => {
        const isOpen = panel.classList.toggle("show");

        settingsButton.classList.toggle("active", isOpen);
        settingsButton.setAttribute("aria-expanded", String(isOpen));
        panel.setAttribute("aria-hidden", String(!isOpen));
    });

    document.querySelectorAll(".setting-link.unavailable").forEach((link) => {
        link.addEventListener("click", (event) => {
            event.preventDefault();
        });
    });
}

/* 03. DISCORD AUTHENTICATION */
function getDiscordLoginButton() {
    const link = document.createElement("a");
    link.href = "/auth/discord";
    link.className = "discord-login";

    const icon = document.createElement("i");
    icon.className = "fa-brands fa-discord";
    icon.setAttribute("aria-hidden", "true");

    const label = document.createElement("span");
    label.textContent = "LOGIN WITH DISCORD";

    link.append(icon, label);

    return link;
}

function showLoginButton() {
    const account = document.getElementById("account");

    if (!account) return;

    account.replaceChildren(getDiscordLoginButton());
}

function showLoggedInUser(user) {
    const account = document.getElementById("account");

    if (!account || !user) return;

    const profile = document.createElement("a");
    profile.className = "discord-profile";
    profile.href = `https://discord.com/users/${encodeURIComponent(user.id)}`;
    profile.target = "_blank";
    profile.rel = "noopener noreferrer";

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

    const username = document.createElement("span");
    username.className = "account-name";
    username.textContent = user.global_name || user.username || "Discord User";

    profile.append(avatar, username);

    const logoutButton = document.createElement("button");
    logoutButton.className = "discord-logout";
    logoutButton.type = "button";
    logoutButton.textContent = "LOGOUT";
    logoutButton.addEventListener("click", logoutDiscord);

    account.replaceChildren(profile, logoutButton);
}

async function loadDiscordAccount() {
    const account = document.getElementById("account");

    if (!account) return;

    try {
        const response = await fetch("/api/me", {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Discord session check failed");
        }

        const data = await response.json();

        if (data.user) {
            showLoggedInUser(data.user);
        } else {
            showLoginButton();
        }
    } catch (error) {
        console.warn("Discord session unavailable:", error);
        showLoginButton();
    }
}

async function logoutDiscord() {
    try {
        const response = await fetch("/auth/logout", {
            method: "POST",
            credentials: "same-origin"
        });

        if (!response.ok) {
            throw new Error("Discord logout failed");
        }

        showLoginButton();
    } catch (error) {
        console.error("Could not log out from Discord:", error);
    }
}

/* 04. INSTALL BUTTON INTERACTION */
function initLaunchButton() {
    const launchButton = document.getElementById("launch");

    if (!launchButton) return;

    const supportsHover = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    );

    if (!supportsHover.matches) return;

    launchButton.addEventListener("pointermove", (event) => {
        const rect = launchButton.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        launchButton.style.setProperty(
            "--move-x",
            `${(x - rect.width / 2) * 0.018}px`
        );

        launchButton.style.setProperty(
            "--move-y",
            `${(y - rect.height / 2) * 0.018}px`
        );
    });

    launchButton.addEventListener("pointerleave", () => {
        launchButton.style.setProperty("--move-x", "0px");
        launchButton.style.setProperty("--move-y", "0px");
    });
}

/* 05. VIDEO PLACEHOLDERS
   Works with the featured video and both secondary videos.
*/
function initVideoPlaceholders() {
    const videoFrames = document.querySelectorAll(".video-frame");

    videoFrames.forEach((frame) => {
        const video = frame.querySelector(".game-video");
        const placeholder = frame.querySelector(".video-placeholder");

        if (!video || !placeholder) return;

        const hidePlaceholder = () => {
            placeholder.remove();
        };

        video.addEventListener("loadedmetadata", hidePlaceholder, { once: true });
        video.addEventListener("error", () => {
            placeholder.style.display = "flex";
        });

        /* Handle videos whose metadata loaded before this script ran. */
        if (video.readyState >= 1) {
            hidePlaceholder();
        }
    });
}

/* INITIALIZE SITE */
document.addEventListener("DOMContentLoaded", () => {
    initBackgroundSlideshow();
    initVersionsPanel();
    loadDiscordAccount();
    initLaunchButton();
    initVideoPlaceholders();
});
