"use strict";

const $ = (selector) => document.querySelector(selector);
const all = (selector) => document.querySelectorAll(selector);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const menu = $("#menu");
const nav = $("#nav");
const header = $("header");
const headerCTA = $(".bar [data-plan]");

function showMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}

function arrangeHeader() {
  showMenu(false);
  if (matchMedia("(max-width: 620px)").matches) {
    nav.append(headerCTA);
  } else if (matchMedia("(max-width: 980px)").matches) {
    menu.before(headerCTA);
  } else {
    nav.after(headerCTA);
  }
}
arrangeHeader();
matchMedia("(max-width: 620px)").onchange = arrangeHeader;
matchMedia("(max-width: 980px)").onchange = arrangeHeader;
menu.onclick = () => showMenu(!nav.classList.contains("open"));
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener("focusin", (event) => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) showMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    showMenu(false);
    menu.focus();
  }
});
function updateHeader() {
  header.classList.toggle("scrolled", scrollY > 8);
}
updateHeader();
window.addEventListener("scroll", updateHeader, { passive: true });
$("#year").textContent = new Date().getFullYear();

function reveal(element) {
  if (!reduced.matches) {
    element.animate(
      [
        { opacity: 0.72, transform: "translateY(7px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 240, easing: "ease-out" },
    );
  }
}
if ("IntersectionObserver" in window && !reduced.matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal(entry.target);
      observer.unobserve(entry.target);
    }
  });
  all("main section h2, ol").forEach((item) => observer.observe(item));
}
all("details").forEach(
  (item) =>
    (item.ontoggle = () => {
      if (item.open) reveal(item.querySelector("p"));
    }),
);

function press(buttons, selected) {
  buttons.forEach((button) => button.setAttribute("aria-pressed", String(button === selected)));
}

// Short overview. The complete diagram stays readable until the visitor starts it.
const playback = $("#playback");
const nodes = [...all(".node")];
const lines = all(".lines path");
const agentNote = $(".agent small");
agentNote.textContent = qualification;
$("#enquiry").textContent = enquiry;
const results = [...all(".outcomes button")];
results.forEach((button, index) => {
  button.querySelector("small").textContent = leadResults[index].preview;
});
const stages = [
  "Enquiry received",
  "Reading request",
  "Qualifying lead",
  "Creating CRM record",
  "Booking meeting",
  "Notifying team",
];
let timer;
let stage = -1;

function control(label, icon) {
  playback.querySelector("span").textContent = label;
  playback.querySelector("use").setAttribute("href", "#" + icon);
}
function advanceWorkflow() {
  stage++;
  const active = stage > 1 ? stage - 1 : stage;
  agentNote.textContent = ["Waiting for enquiry", "Intent: user rollout"][stage] || qualification;

  nodes.forEach((node, index) => {
    node.classList.toggle("active", index === active);
    node.classList.toggle("done", index < active);
    node.classList.toggle("waiting", index > active);
  });
  lines.forEach((line, index) => line.classList.toggle("lit", index < active));
  if (stage === stages.length) {
    timer = undefined;
    control("Replay", "replay-icon");
    $("#progress").textContent = "Simulation complete";
    return;
  }
  $("#progress").textContent = "Simulation · " + stages[stage];
  timer = setTimeout(advanceWorkflow, 1450);
}
function pauseWorkflow() {
  clearTimeout(timer);
  timer = undefined;
  control("Resume", "play");
  $("#progress").textContent = "Simulation paused";
}
playback.onclick = () => {
  if (timer !== undefined) return pauseWorkflow();
  if (stage === stages.length) stage = -1;
  control("Pause", "pause");
  if (stage === -1) advanceWorkflow();
  else {
    $("#progress").textContent = "Simulation · " + stages[stage];
    timer = setTimeout(advanceWorkflow, 1450);
  }
};

// Keep the selectors and the planner options in sync.
function selector(id, options, field, render) {
  const container = $(id);
  Object.keys(options).forEach((name) => {
    $(field).add(new Option(name));
    const button = document.createElement("button");
    button.textContent = name;
    button.onclick = () => {
      press([...container.children], button);
      render(name, options[name]);
    };
    container.append(button);
  });
  $(field).add(new Option("Other / not sure"));
  container.firstElementChild.click();
}
function textElement(tag, value) {
  const element = document.createElement(tag);
  element.textContent = value;
  return element;
}
selector("#services", services, "#service", (name, item) => {
  const example = document.createElement("div");
  example.className = "sample " + item.visual;
  example.append(...item.example.map((value) => textElement("span", value)));
  $("#illustration").replaceChildren(example);
  $("#description").textContent = item.description;
  $("#service-plan").dataset.plan = name;
  reveal(example);
});
// The disclosure, direct links and brief share the same industry names.
const disclosure = $("#more-industries");
Object.entries(sectors).forEach(([name, description], index) => {
  $("#industry").add(new Option(name));
  const article = document.createElement("article");
  article.id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  article.append(textElement("h3", name), textElement("p", description));
  $(index < 3 ? "#featured-industries" : "#extra-industries").append(article);
});
$("#industry").add(new Option("Other / not sure"));

function openIndustry(hash) {
  const target = document.getElementById(hash.slice(1));
  if (!target || !disclosure.contains(target)) return;
  disclosure.open = true;
  target.scrollIntoView();
}
window.addEventListener("hashchange", () => openIndustry(location.hash));
document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (link && !event.defaultPrevented && !event.metaKey && !event.ctrlKey) openIndustry(link.hash);
});
openIndustry(location.hash);

// Overlap the fictional examples in one grid area. The tallest sets the height
// without moving the controls when the current result changes.
const choices = all(".scenarios button");
const lab = $(".lab");
const frames = scenarios.map((scenario) =>
  scenario.results.map((result) => {
    const frame = document.createElement("div");
    frame.className = "frame";
    const source = document.createElement("div");
    source.append(
      textElement("h3", result.source || scenario.source),
      textElement("p", result.message || scenario.message),
    );
    const output = document.createElement("div");
    output.append(textElement("h3", result.title), textElement("p", result.text));
    frame.append(source, output);
    frame.inert = true;
    lab.append(frame);
    return frame;
  }),
);

let scenarioIndex = 0;
let step = 0;
function showResult(index, resultIndex = 0) {
  frames[scenarioIndex][step].inert = true;
  scenarioIndex = index;
  step = resultIndex;
  press(choices, choices[index]);
  const frame = frames[index][step];
  frame.inert = false;
  $("#advance").textContent = scenarios[index].results[step].action;
  reveal(frame);
}
choices.forEach((button, index) => (button.onclick = () => showResult(index)));
$("#advance").onclick = () =>
  showResult(scenarioIndex, (step + 1) % scenarios[scenarioIndex].results.length);
$("#reset").onclick = () => showResult(scenarioIndex);
showResult(0);

function openDemo(index) {
  if (timer !== undefined) pauseWorkflow();
  showResult(0, index);
  const heading = $("#demo-heading");
  heading.focus({ preventScroll: true });
  if (location.hash !== "#demo") history.pushState(null, "", "#demo");
  $("#demo").scrollIntoView({ block: "start" });
}
$(".hero [href='#demo']").onclick = (event) => {
  event.preventDefault();
  openDemo(0);
};
results.forEach((button, index) => (button.onclick = () => openDemo(index)));

const dialog = $("dialog");
const form = $("#planner");
const brief = $("#brief");
const draft = $("#draft");
const feedback = $("#status");
const goal = $("#goal");
let trigger;

// The module listens for direct edits. Planner assignments also need a refresh.
let refreshEmailDraft;
import("./vyrnok-email.mjs")
  .then(({ mountEmailDraft }) => {
    refreshEmailDraft = mountEmailDraft({
      container: $("#email-draft"),
      draft,
      buttonClass: "btn secondary",
    });
  })
  .catch(() => {
    $("#email-draft").textContent = "Email draft unavailable. Use Copy brief instead.";
  });

function setDraft(text) {
  draft.value = text;
  refreshEmailDraft?.();
}

function edit() {
  form.hidden = false;
  brief.hidden = true;
  dialog.setAttribute("aria-labelledby", "title");
}
function clearError(input) {
  input.removeAttribute("aria-invalid");
  $("#" + input.id + "-error").textContent = "";
}
const fields = [$("#industry"), $("#service"), goal];
fields.forEach((input) => {
  input.setAttribute("aria-errormessage", input.id + "-error");
  input.oninput = () => clearError(input);
});
all("[data-plan]").forEach(
  (button) =>
    (button.onclick = () => {
      trigger = nav.contains(button) ? menu : button;
      if (trigger === menu) menu.focus();
      showMenu(false);
      edit();
      fields.forEach(clearError);
      $("#industry").value = "";
      $("#service").value = button.dataset.plan || "";
      dialog.showModal();
      $("#industry").focus();
      dialog.scrollTop = 0;
    }),
);
$(".close").onclick = () => dialog.close();
dialog.onclose = () => {
  form.reset();
  setDraft("");
  feedback.textContent = "";
  if (document.activeElement === document.body) trigger.focus({ preventScroll: true });
};
dialog.onclick = (event) => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  )
    dialog.close();
};

form.onsubmit = (event) => {
  event.preventDefault();
  const errors = [
    "Choose an industry or select Other.",
    "Choose a service or select Other.",
    "Describe the task in 1 to 700 characters.",
  ];
  const invalid = fields.filter((input, index) => {
    if (input.value.trim() && (input !== goal || input.value.length <= input.maxLength)) return false;
    input.setAttribute("aria-invalid", "true");
    $("#" + input.id + "-error").textContent = errors[index];
    return true;
  });
  if (invalid.length) {
    invalid[0].focus();
    return;
  }
  setDraft([
    "VYRNOK project brief",
    "Industry: " + $("#industry").value,
    "Service: " + $("#service").value,
    "Workflow: " + goal.value.trim(),
  ].join("\n\n"));
  form.hidden = true;
  brief.hidden = false;
  dialog.setAttribute("aria-labelledby", "brief-title");
  feedback.textContent = "";
  draft.focus();
  draft.setSelectionRange(0, 0);
  draft.scrollTop = 0;
  dialog.scrollTop = 0;
};
$("#edit").onclick = () => {
  edit();
  goal.focus();
};
draft.oninput = () => (feedback.textContent = "");
$("#copy").onclick = async () => {
  if (!draft.value.trim()) {
    feedback.textContent = "Add some text before copying.";
    draft.focus();
    return;
  }
  try {
    const value = draft.value;
    await navigator.clipboard.writeText(value);
    if (dialog.open && draft.value === value) feedback.textContent = "Brief copied.";
  } catch {
    if (!dialog.open || brief.hidden) return;
    draft.focus();
    draft.select();
    feedback.textContent = "Use Copy on your device to copy the selected text.";
  }
};
