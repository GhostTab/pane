import fx from "./effects/fx.js";
import { mount } from "./moments/moments.js";

async function mountLanding() {
  for (const element of document.querySelectorAll("main [data-moment]")) await mount(element);
  const stage = document.querySelector(".landing-stage");
  if (!stage || stage.dataset.mounted || matchMedia("(prefers-reduced-motion: reduce), (max-width: 720px)").matches) return;
  stage.dataset.mounted = "true";
  const [effect] = await fx.mountAll(stage, { bg: "#080c19", surface: "#121a38", accent: "#3b56bb", muted: "#253264", ink: "#081020" });
  if (!effect || !stage.querySelector("canvas")) return;
  const button = stage.querySelector("[data-motion-toggle]");
  button.hidden = false;
  button.onclick = () => {
    const paused = button.getAttribute("aria-pressed") === "true";
    button.setAttribute("aria-pressed", String(!paused));
    button.setAttribute("aria-label", paused ? "Pause background animation" : "Play background animation");
    button.firstElementChild.textContent = paused ? "Ⅱ" : "▶";
    if (paused) effect.resume();
    else effect.pause();
  };
}

document.addEventListener("pane:landing", mountLanding);
void mountLanding();

