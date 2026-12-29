"use strict";

// Fictional snapshots for the solution selector and the interactive lab.
const services = {
  "AI agents": {
    description:
      "We build assistants around your approved business information. They can answer support questions, qualify sales leads or help colleagues find an internal policy.",
    visual: "chat",
    example: [
      "Can I change my delivery address?",
      "Has your order shipped yet? I can check which options apply.",
    ],
  },
  "Workflow automation": {
    description:
      "We connect your tools to route leads, trigger email follow-ups and keep records in sync. Finance teams can use the same approach for invoice approvals and reporting.",
    visual: "route",
    example: ["Order received by email", "Check stock in inventory", "Prepare a dispatch note"],
  },
  "AI voice agents": {
    description:
      "We design phone assistants for inbound calls, appointment requests and common questions. Agree on when to transfer to a person and what goes into the call summary.",
    visual: "voice",
    example: ["“Could I move my appointment to Friday?”", "“Let me check Friday’s available times.”"],
  },
  "Custom AI solutions": {
    description:
      "We engineer document processing, knowledge search, internal assistants and dashboards around your own data, approval rules and APIs.",
    visual: "document",
    example: [
      "Purchase order  /  PO-507",
      "Invoice total  /  ₹18,200",
      "Amount differs · Review required",
    ],
  },
};

// Names also populate the local project planner.
const sectors = {
  "Real estate":
    "Match a buyer’s budget and preferred area to approved listings, then offer a site visit.",
  "Professional services":
    "Collect a client’s requirements and brief the right consultant before the first call.",
  Education: "Answer questions about course dates and help applicants schedule a counselling session.",
  "Healthcare administration":
    "Route appointment requests to reception, answer questions about forms and opening hours, and prepare reminders.",
  "E-commerce":
    "Look up orders, check returns against store policy and send exceptions to a support specialist.",
  Agencies:
    "Turn client briefs into project tasks, route creative work for approval and compile campaign reports.",
  "Finance operations":
    "Match invoices to purchase orders, flag discrepancies and prepare payment reminders for approval.",
  "Local service businesses":
    "Check service areas by postcode, coordinate site visits and follow up on unconfirmed estimates.",
};

// Each stop pairs the supplied artwork with the fictional workflow text.
const stages = [
  [
    "“Can we discuss a rollout for 20 users?”",
    "Northline Studio asks about a team plan. The agent checks the request against your sales criteria.",
  ],
  [
    "Northline Studio · 20 users",
    "The agent adds the enquiry to your CRM, assigns it to Sales and notes that the lead qualifies for a discovery call.",
  ],
  [
    "Discovery call · Thursday, 2:00 pm IST",
    "The customer selects a time. The agent reserves 30 minutes on the sales calendar and adds the enquiry to the meeting notes.",
  ],
];

const scenarios = [
  {
    source: "Customer question",
    message: "“How long do I have to return an unopened item?”",
    results: [
      {
        title: "Approved answer",
        text: "“You can return an unopened item within 30 days of delivery.”",
        action: "View exception",
      },
      {
        source: "Customer follow-up",
        message: "“It’s been 42 days. Can I make a late return?”",
        title: "Sent for human review",
        text: "The request falls outside the 30-day policy. A support specialist must decide whether to allow a late return.",
        action: "View approved answer",
      },
    ],
  },
  {
    source: "Sample invoice",
    message: "Fieldstone Paper · INV-2048\n12 December 2026 · ₹18,200\nDue date left blank",
    results: [
      {
        title: "Extracted data",
        text: "Supplier: Fieldstone Paper\nInvoice: INV-2048 · 12 Dec 2026\nTotal: INR 18,200",
        action: "Check for missing fields",
      },
      {
        title: "Missing due date",
        text: "Flagged for human review. Finance needs to confirm the due date before scheduling payment.",
        action: "View extracted data",
      },
    ],
  },
];
