const storageKey = "rh-elektro-order-v1";
const sequenceKey = "rh-elektro-monthly-sequence-v2";
const supplierProfilesKey = "rh-elektro-supplier-profiles-v1";
const orderPrefix = "RHE";

const fixedBuyer = {
  buyerName: "RH Elektro s.r.o.", buyerStreet: "Nad Tyrkou 99",
  buyerCity: "739 61 Třinec - Kanada", buyerId: "27802736", buyerVat: "CZ27802736",
  buyerContact: "Samuel Bocek", buyerPhone: "+420 774 084 047",
  buyerEmail: "bocek@rhelektro.com", buyerContact2: "Robin Stafinski",
  buyerPhone2: "+420 725 660 845", buyerEmail2: "stafinski@rhelektro.com",
  issuedBy: "RH Elektro s.r.o.",
};

const eltrabProfile = {
  id: "eltrab-group", name: "Eltrab Group s.r.o.", builtIn: true,
  data: {
    supplierName: "Eltrab Group s.r.o.", supplierStreet: "Lublaňská 1002/9",
    supplierCity: "120 00 Praha 2", supplierId: "05060761", supplierVat: "CZ05060761",
    supplierContact: "František Hlavatík", supplierPhone: "+420 607 947 718",
    supplierEmail: "hlavatik@eltrab.cz", supplierContact2: "Radim Blažek",
    supplierPhone2: "+420 775 890 602", supplierEmail2: "blazek@eltrab.cz",
  },
};

const supplierFields = [
  "supplierName", "supplierStreet", "supplierCity", "supplierId", "supplierVat",
  "supplierContact", "supplierPhone", "supplierEmail",
  "supplierContact2", "supplierPhone2", "supplierEmail2",
];

const defaultItems = [
  { description: "Realizační činnosti včetně legislativního ukončení stavby", price: 284460 },
];

let items = [...defaultItems];
let saveTimer;

const money = new Intl.NumberFormat("cs-CZ", {
  style: "currency",
  currency: "CZK",
  maximumFractionDigits: 0,
});

function syncField(input) {
  document.querySelectorAll(`[data-output="${input.dataset.field}"]`).forEach((output) => {
    output.textContent = input.dataset.format === "money" && input.value !== ""
      ? money.format(Number(input.value))
      : input.value || "—";
  });
  if (input.dataset.field === "applicantName") {
    const initials = input.value.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
    document.querySelector(".contact-identity > span").textContent = initials || "—";
  }
}

function syncPrimaryItemPrice(value) {
  if (!items.length) return;
  items[0].price = Number(value) || 0;
  const priceInput = document.querySelector('[data-item="price"][data-index="0"]');
  if (priceInput) priceInput.value = items[0].price;
  renderPreviewItems();
}

function scheduleSave() {
  const status = document.querySelector("#saveStatus");
  status.textContent = "Ukládám…";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const fields = {};
    document.querySelectorAll("[data-field]").forEach((input) => {
      fields[input.dataset.field] = input.value;
    });
    try {
      localStorage.setItem(storageKey, JSON.stringify({ fields, items }));
      status.textContent = "Uloženo v tomto zařízení";
    } catch {
      status.textContent = "Uložení se nezdařilo";
    }
  }, 250);
}

function renderItems() {
  const editor = document.querySelector("#itemEditor");
  editor.innerHTML = "";

  items.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "item-edit-row";
    row.innerHTML = `
      <label>Popis<input data-item="description" data-index="${index}" value="${escapeHtml(item.description)}"></label>
      <label>${index === 0 ? "Cena podle ceny díla" : "Cena"}<input data-item="price" data-index="${index}" type="number" min="0" step="1" value="${item.price}" ${index === 0 ? "readonly" : ""}></label>
      <button class="remove-item" data-remove="${index}" type="button" aria-label="Odstranit položku">×</button>`;
    editor.append(row);
  });

  renderPreviewItems();
  bindItemEvents();
}

function renderPreviewItems() {
  const list = document.querySelector("#itemTable");
  list.innerHTML = "";

  items.forEach((item) => {
    const total = Number(item.price);
    const row = document.createElement("article");
    row.className = "work-row";
    row.innerHTML = `
      <span class="work-number" aria-hidden="true"></span>
      <div class="work-description"><small>POPIS PRÁCE</small><strong>${escapeHtml(item.description) || "—"}</strong></div>
      <div class="work-line-total"><small>CENA POLOŽKY</small><strong>${money.format(total)}</strong></div>`;
    list.append(row);
  });
}

function bindItemEvents() {
  document.querySelectorAll("[data-item]").forEach((input) => {
    input.addEventListener("input", () => {
      const index = Number(input.dataset.index);
      items[index][input.dataset.item] = input.dataset.item === "description" ? input.value : Number(input.value);
      renderPreviewItems();
      scheduleSave();
    });
  });
  document.querySelectorAll("[data-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      items.splice(Number(button.dataset.remove), 1);
      renderItems();
      scheduleSave();
    });
  });
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>'"]/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
  })[character]);
}

function loadSavedData() {
  const saved = localStorage.getItem(storageKey);
  if (!saved) return;
  try {
    const data = JSON.parse(saved);
    Object.entries(data.fields || {}).forEach(([key, value]) => {
      const input = document.querySelector(`[data-field="${key}"]`);
      if (input) input.value = value;
    });
    if (Array.isArray(data.items)) items = data.items;
  } catch {
    localStorage.removeItem(storageKey);
  }
}

function setFieldValues(values) {
  Object.entries(values).forEach(([key, value]) => {
    const input = document.querySelector(`[data-field="${key}"]`);
    if (!input) return;
    input.value = value;
    syncField(input);
  });
}

function applyFixedBuyer() {
  setFieldValues(fixedBuyer);
}

function readSupplierProfiles() {
  try {
    const custom = JSON.parse(localStorage.getItem(supplierProfilesKey)) || [];
    return [eltrabProfile, ...custom.filter((profile) => profile.id !== eltrabProfile.id)];
  } catch {
    return [eltrabProfile];
  }
}

function saveCustomProfiles(profiles) {
  localStorage.setItem(supplierProfilesKey, JSON.stringify(profiles.filter((profile) => !profile.builtIn)));
}

function currentSupplierData() {
  return Object.fromEntries(supplierFields.map((key) => [key, document.querySelector(`[data-field="${key}"]`).value]));
}

function applySupplierProfile(profile) {
  setFieldValues(Object.fromEntries(supplierFields.map((key) => [key, profile.data[key] || ""])));
  scheduleSave();
}

function renderSupplierProfiles(selectedId) {
  const select = document.querySelector("#supplierProfileSelect");
  const profiles = readSupplierProfiles();
  select.innerHTML = "";
  profiles.forEach((profile) => {
    const option = document.createElement("option");
    option.value = profile.id;
    option.textContent = profile.name + (profile.builtIn ? " · přednastavený" : "");
    select.append(option);
  });
  const currentName = document.querySelector('[data-field="supplierName"]').value;
  const matching = profiles.find((profile) => profile.name === currentName);
  if (!selectedId && !matching) {
    const currentOption = document.createElement("option");
    currentOption.value = "__current";
    currentOption.textContent = "Aktuální neuložené údaje";
    select.prepend(currentOption);
  }
  select.value = selectedId || matching?.id || "__current";
  document.querySelector("#deleteSupplierProfile").disabled = profiles.find((profile) => profile.id === select.value)?.builtIn ?? true;
}

function migrateCompanyRoles() {
  const buyerName = document.querySelector('[data-field="buyerName"]').value;
  const supplierName = document.querySelector('[data-field="supplierName"]').value;
  applyFixedBuyer();
  if (buyerName === "Eltrab Group s.r.o." && supplierName === "RH Elektro s.r.o.") {
    setFieldValues(eltrabProfile.data);
  } else if (supplierName === "Eltrab Group s.r.o.") {
    setFieldValues(eltrabProfile.data);
  }
}

function migrateInitialPrice() {
  if (items.length === 1 && Number(items[0].price) === 114460) {
    items[0].price = 284460;
  }
}

function migrateLegacyOrderNumber() {
  const input = document.querySelector('[data-field="orderNumber"]');
  if (input.value.trim() === "10 2 00232" || input.value.startsWith("OBJ-RHE-")) {
    input.value = `${orderPrefix}-${currentPeriod()}-001`;
  }
}

function parseOrderNumber(value) {
  const match = new RegExp(`^${orderPrefix}-(\\d{4})-(\\d{3,})$`).exec(value.trim());
  return match ? { period: match[1], sequence: Number(match[2]) } : null;
}

function currentPeriod() {
  const now = new Date();
  return `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function currentFormattedDate() {
  return new Intl.DateTimeFormat("cs-CZ", {
    day: "2-digit", month: "2-digit", year: "numeric",
  }).format(new Date());
}

function updateIssueDate() {
  const input = document.querySelector('[data-field="issueDate"]');
  input.value = currentFormattedDate();
  syncField(input);
}

function readSequences() {
  try {
    return JSON.parse(localStorage.getItem(sequenceKey)) || {};
  } catch {
    return {};
  }
}

function registerCurrentNumber() {
  const input = document.querySelector('[data-field="orderNumber"]');
  const parsed = parseOrderNumber(input.value);
  if (!parsed) return;
  const sequences = readSequences();
  sequences[parsed.period] = Math.max(Number(sequences[parsed.period] || 0), parsed.sequence);
  localStorage.setItem(sequenceKey, JSON.stringify(sequences));
}

function createNextOrderNumber() {
  const input = document.querySelector('[data-field="orderNumber"]');
  const parsed = parseOrderNumber(input.value);
  const period = currentPeriod();
  const sequences = readSequences();
  const visibleSequence = parsed?.period === period ? parsed.sequence : 0;
  const next = Math.max(Number(sequences[period] || 0), visibleSequence) + 1;
  sequences[period] = next;
  localStorage.setItem(sequenceKey, JSON.stringify(sequences));
  input.value = `${orderPrefix}-${period}-${String(next).padStart(3, "0")}`;

  const dateInput = document.querySelector('[data-field="issueDate"]');
  dateInput.value = currentFormattedDate();
  syncField(input);
  syncField(dateInput);
  scheduleSave();
}

document.querySelectorAll("[data-field]").forEach((input) => {
  input.addEventListener("input", () => {
    syncField(input);
    if (input.dataset.field === "contractPrice") syncPrimaryItemPrice(input.value);
    scheduleSave();
  });
});

document.querySelector("#addItemButton").addEventListener("click", () => {
  items.push({ description: "Nová položka", price: 0 });
  renderItems();
  scheduleSave();
});

document.querySelector("#printButton").addEventListener("click", () => window.print());
document.querySelector("#supplierProfileSelect").addEventListener("change", (event) => {
  const profile = readSupplierProfiles().find((item) => item.id === event.target.value);
  if (profile) applySupplierProfile(profile);
  document.querySelector("#deleteSupplierProfile").disabled = profile?.builtIn ?? true;
});
document.querySelector("#saveSupplierProfile").addEventListener("click", () => {
  const nameInput = document.querySelector("#newSupplierProfileName");
  const name = nameInput.value.trim() || document.querySelector('[data-field="supplierName"]').value.trim();
  if (!name) return;
  const profiles = readSupplierProfiles();
  const profile = { id: `supplier-${Date.now()}`, name, builtIn: false, data: currentSupplierData() };
  profiles.push(profile);
  saveCustomProfiles(profiles);
  renderSupplierProfiles(profile.id);
  nameInput.value = "";
});
document.querySelector("#deleteSupplierProfile").addEventListener("click", () => {
  const select = document.querySelector("#supplierProfileSelect");
  const profiles = readSupplierProfiles();
  const profile = profiles.find((item) => item.id === select.value);
  if (!profile || profile.builtIn) return;
  saveCustomProfiles(profiles.filter((item) => item.id !== profile.id));
  renderSupplierProfiles(eltrabProfile.id);
  applySupplierProfile(eltrabProfile);
});
document.querySelector("#newOrderButton").addEventListener("click", () => {
  if (!window.confirm("Vytvořit další číslo objednávky v aktuální číselné řadě?")) return;
  createNextOrderNumber();
});
document.querySelector("#resetButton").addEventListener("click", () => {
  if (!window.confirm("Opravdu chcete obnovit původní hodnoty objednávky?")) return;
  localStorage.removeItem(storageKey);
  window.location.reload();
});

loadSavedData();
migrateInitialPrice();
migrateCompanyRoles();
migrateLegacyOrderNumber();
updateIssueDate();
document.querySelectorAll("[data-field]").forEach(syncField);
syncPrimaryItemPrice(document.querySelector('[data-field="contractPrice"]').value);
renderItems();
renderSupplierProfiles();
registerCurrentNumber();
