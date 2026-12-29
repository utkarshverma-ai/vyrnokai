"use strict";

const $ = (selector) => document.querySelector(selector);
const all = (selector) => document.querySelectorAll(selector);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const menu = $("#menu");
const nav = $("#nav");
function showMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}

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

$("#year").textContent = new Date().getFullYear();

function press(buttons, selected) {
  buttons.forEach((button) => button.setAttribute("aria-pressed", String(button === selected)));
}

// The housing is a fixed WebP. Draw in the reference's 640 × 590 dial coordinates.
const dial = $(".hero canvas").getContext("2d");
const turn = (2 * Math.PI) / 3;
let position = 0;
let lastCharge;
function paintDial(value, charge = 1) {
  // The button clock continues through the holds. Leave the canvas untouched.
  if (position === value && charge === lastCharge) return;
  lastCharge = charge;
  position = value;
  dial.setTransform(2, 0, 0, 2, 0, 0);
  dial.clearRect(0, 0, 640, 590);
  dial.translate(320, 262);
  dial.rotate(-0.68);
  dial.scale(1, 0.79);
  dial.rotate(-Math.PI / 2 + value * turn);

  const metal = dial.createConicGradient(0, 0, 0);
  ["#ef3f09", "#ff8852", "#ff5b1a", "#f4480b", "#c93108"].forEach((color, i) =>
    metal.addColorStop(i / 4, color),
  );
  function arc(radius, width, color) {
    dial.beginPath();
    dial.arc(0, 0, radius, 0.045, 0.045 + (turn - 0.085) * charge);
    dial.lineWidth = width;
    dial.strokeStyle = color;
    dial.stroke();
  }
  arc(177, 22, metal);
  arc(188, 1, "#ffb08a");
  dial.rotate(1.04);
  dial.fillStyle = "#ff5c21";
  dial.fillRect(70, -2.5, 94, 5);
  dial.fillStyle = "#f5f2e9";
  dial.fillRect(188, -3, 28, 6);
}

const stops = [...all(".tabs button")];
const playback = $("#playback");
const meter = $(".meter");
const playbackLabel = playback.querySelector("span");
const playbackIcon = playback.querySelector("i");
playbackLabel.dataset.initial = playbackLabel.textContent;
playbackIcon.dataset.initial = playbackIcon.textContent;
const transport = $("#transport");
const result = $(".out [aria-live]");

// Reserve the tallest result at the current font size and width so controls stay put.
for (const [title, description] of stages.slice(1)) {
  const sample = document.createElement("div");
  sample.setAttribute("aria-hidden", "true");
  sample.append(document.createElement("h2"), document.createElement("p"));
  sample.firstChild.textContent = title;
  sample.lastChild.textContent = description;
  result.after(sample);
}

let stage = 0;
function showStage(index) {
  if (stage === index) return;
  stage = index;
  press(stops, stops[index]);
  $("#stage-heading").textContent = stages[index][0];
  result.querySelector("p").textContent = stages[index][1];
}

function setControl(label) {
  playbackLabel.textContent = label;
  playbackIcon.textContent = label === "Pause" ? "Ⅱ" : "▶";
  transport.hidden = label === "Run the demo";
  transport.textContent = transport.hidden ? "Pause" : label;
}

const starts = [0, 2200, 4700];
const sweep = 520;
const duration = starts[2] + sweep;
let mode = "idle";
let frame;
let elapsed = 0;
let startedAt;
let from;
let target;

function ease(t) {
  return t * t * (3 - 2 * t);
}

function drawRun(time) {
  const index = time >= starts[2] ? 2 : time >= starts[1] ? 1 : 0;
  const local = time - starts[index];
  const t = Math.min(1, local / sweep);
  showStage(index);
  if (reduced.matches) {
    paintDial(index);
    meter.style.transform = "scaleX(0)";
    return;
  }
  if (index === 0) {
    // A brief pull back and fill on Run, then hold still until the CRM turn.
    const pull = t < 1 ? -0.075 * Math.sin(Math.PI * t) ** 2 : 0;
    paintDial(pull, 0.2 + 0.8 * ease(Math.min(1, local / 380)));
  } else {
    const tail = Math.min(1, Math.max(0, (t - 0.74) / 0.26));
    const rebound = 0.027 * Math.sin(2 * Math.PI * tail) * (1 - tail);
    paintDial(index - 1 + ease(t) + rebound);
  }
  meter.style.transform = "scaleX(" + time / duration + ")";
}

function tick(now) {
  const manual = mode === "manual";
  const end = manual ? sweep : duration;
  elapsed = Math.min(end, Math.max(0, now - startedAt));
  if (manual) paintDial(from + (target - from) * ease(elapsed / sweep));
  else drawRun(elapsed);
  if (elapsed < end) {
    frame = requestAnimationFrame(tick);
  } else {
    mode = "idle";
    if (!manual) setControl("Replay");
  }
}

function play() {
  startedAt = performance.now() - elapsed;
  frame = requestAnimationFrame(tick);
}

function pause() {
  // Keep the last painted frame, including the progress line, as the resume point.
  cancelAnimationFrame(frame);
  mode = "paused";
  setControl("Resume");
}

function togglePlayback() {
  if (mode === "playing") return pause();
  cancelAnimationFrame(frame);
  if (mode !== "paused") {
    elapsed = 0;
    drawRun(0);
  }
  mode = "playing";
  setControl("Pause");
  play();
  const panel = $("#example");
  if (panel.getBoundingClientRect().bottom > innerHeight) {
    panel.scrollIntoView({ block: "end", behavior: reduced.matches ? "instant" : "smooth" });
  }
}

playback.onclick = transport.onclick = togglePlayback;
stops.forEach((button, index) => {
  button.onclick = () => {
    cancelAnimationFrame(frame);
    showStage(index);
    setControl("Run the demo");
    meter.style.transform = "scaleX(0)";
    // Follow the shortest path from the actual needle, including an interrupted turn.
    from = position;
    target = index + 3 * Math.round((from - index) / 3);
    elapsed = 0;
    if (reduced.matches || from === target) {
      mode = "idle";
      paintDial(index);
    } else {
      mode = "manual";
      play();
    }
  };
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  if (mode === "playing") pause();
  if (mode === "manual") {
    cancelAnimationFrame(frame);
    mode = "idle";
    paintDial(stage);
  }
});
reduced.addEventListener("change", () => {
  if (mode === "playing" || mode === "paused") drawRun(elapsed);
  if (mode === "manual" && reduced.matches) {
    cancelAnimationFrame(frame);
    mode = "idle";
    paintDial(stage);
  }
});
paintDial(0);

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
}
choices.forEach((button, index) => (button.onclick = () => showResult(index)));
$("#advance").onclick = () =>
  showResult(scenarioIndex, (step + 1) % scenarios[scenarioIndex].results.length);
$("#reset").onclick = () => showResult(scenarioIndex);
showResult(0);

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
      if (mode === "playing") pause();
      trigger = button;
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
  setDraft(
    [
      "VYRNOK project brief",
      "Industry: " + $("#industry").value,
      "Service: " + $("#service").value,
      "Workflow: " + goal.value.trim(),
    ].join("\n\n"),
  );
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
