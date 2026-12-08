const normalize = text => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR").trim();
const search = document.querySelector("#search");
const order = document.querySelector("#order");
const tags = [...document.querySelectorAll("[name=tag]")];
const grid = document.querySelector("#cards");
const cards = [...grid.children];
const alphabetical = new Intl.Collator("pt-BR");

function update() {
  const selected = tags.filter(tag => tag.checked).map(tag => tag.value);
  const query = normalize(search.value);
  const ordered = [...cards];
  if (order.value !== "original") {
    const direction = order.value === "asc" ? 1 : -1;
    ordered.sort((a, b) => direction * alphabetical.compare(a.dataset.title, b.dataset.title));
  }
  let matches = 0;
  for (const card of ordered) {
    card.hidden = !normalize(card.textContent).includes(query)
      || !selected.every(tag => card.dataset.tags.split(",").includes(tag));
    matches += Number(!card.hidden);
  }
  if (!ordered.every((card, index) => grid.children[index] === card)) grid.append(...ordered);
  document.querySelector("#count").textContent = matches
    ? matches + (matches === 1 ? " efeito encontrado" : " efeitos encontrados")
    : "Nenhum efeito encontrado.";
}
search.addEventListener("input", update);
order.addEventListener("change", update);
tags.forEach(tag => tag.addEventListener("change", update));
document.querySelector("#clear").addEventListener("click", () => {
  search.value = "";
  order.value = "original";
  tags.forEach(tag => { tag.checked = false; });
  update();
});
grid.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  const original = button.closest(".card").classList.toggle("original");
  button.setAttribute("aria-pressed", String(original));
});
update();
