const template = `
<style>
  :host { display: block; color: inherit; }
  label { display: inline-flex; gap: .65rem; align-items: center; cursor: pointer; }
  .switch { appearance: none; width: 2.8rem; height: 1.45rem; margin: 0;
    border: 1px solid #80694b; border-radius: 1rem; background: #e4dac7;
    position: relative; cursor: pointer; }
  .switch::before { content: ""; position: absolute; width: .9rem; height: .9rem;
    top: .22rem; left: .22rem; border-radius: 2px; transform: rotate(45deg);
    background: #80694b; }
  .switch:checked { background: #623e2a; }
  .switch:checked::before { left: 1.55rem; background: #f3d9a1; }
  .switch:focus-visible { outline: 2px solid #80694b; outline-offset: 3px; }
  section { margin-top: .65rem; padding: .8rem; border: 1px solid #aa946e;
    border-radius: .35rem; background: #faf4e7; color: #38281d; }
  .actions { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .4rem; }
  input[type=url] { flex: 1 1 12rem; min-width: 0; font: inherit; }
  button { font: inherit; }
  p { margin: .45rem 0 0; }
  p:empty { margin: 0; }
  [hidden] { display: none; }
</style>
<label>
  <input class="switch" type="checkbox" role="switch" aria-controls="invitation">
  Appariement à distance
</label>
<section id="invitation" hidden>
  <button type="button" class="create" hidden>Réessayer</button>
  <div class="link" hidden>
    <label for="invitation-url">Lien d’invitation</label>
    <div class="actions">
      <input id="invitation-url" type="url" readonly>
      <button type="button" class="copy">Copier le lien</button>
    </div>
  </div>
  <p role="status"></p>
</section>`;

/** Mount with an invitation service scoped to the current captain and round. */
export function mountInvitationPanel(container, { createInvitation }) {
  const panel = document.createElement("div");
  const root = panel.attachShadow({ mode: "open" });
  root.innerHTML = template;

  const toggle = root.querySelector(".switch");
  const section = root.getElementById("invitation");
  const create = root.querySelector(".create");
  const link = root.querySelector(".link");
  const input = root.getElementById("invitation-url");
  const copy = root.querySelector(".copy");
  const status = root.querySelector('[role="status"]');

  toggle.addEventListener("change", () => {
    section.hidden = !toggle.checked;
    if (toggle.checked && link.hidden && create.hidden) loadInvitation();
  });

  async function loadInvitation() {
    if (create.disabled) return;
    create.disabled = true;
    create.hidden = true;
    status.textContent = "Création du lien…";
    try {
      const url = new URL(await createInvitation());
      if (url.protocol !== "https:" || url.username || url.password) {
        throw new Error("Invalid invitation URL");
      }
      input.value = url.href;
      create.hidden = true;
      link.hidden = false;
      status.textContent = "Lien prêt à partager.";
    } catch {
      status.textContent = "Impossible de créer le lien.";
      create.hidden = false;
    } finally {
      create.disabled = false;
    }
  }

  create.addEventListener("click", loadInvitation);
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(input.value);
      status.textContent = "Lien copié.";
    } catch {
      input.select();
      status.textContent = "Lien sélectionné. Copie-le manuellement.";
    }
  });

  container.append(panel);
  return panel;
}
