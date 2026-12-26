# Professional case studies

Edit `selectedWork.items` in `data/site.json`. Each item appears in the page and in a JSON-LD list of creative works linked to Ryan Scott. Keep drafts and private material separate. The default page order is intentional.

| Case | Stable fragment | What to preserve |
| --- | --- | --- |
| Executive Reporting & Financial Analysis | `#work-ar-aging-reporting` | Explain the reporting date, invoice grouping, and membership comparisons. |
| Financial Process Integrity | `#work-payment-reminders` | Describe the pre-send pause, joint review, and order-level payment links. |
| Enterprise Data Integration & Automation | `#work-marketing-audience-automation` | Credit the upstream CRM extraction to the colleague who built it. Ryan’s implementation begins at file arrival. |
| Data Quality & Governance | `#work-operational-monitoring` | Separate reusable audits from the email eligibility controls. |
| CRM Modernization & Data Reconciliation | `#work-legacy-crm-migration` | Describe mapping, imports, exception handling, and validation within a larger migration. |
| Sales Intelligence & Workflow Improvement | `#work-weekly-sales-leads` | Focus on report preparation and context for follow-up. |
| Domain-Specific AI Technical Assistant | `#work-sql-assistant` | Explain the tested technical reference, guidance, and human review. |

## Fields

- `id` is a unique lowercase identifier. It becomes part of the fragment and social metadata references.
- `category`, `title`, and `summary` form the visible index. Each summary should introduce a business question or concrete situation.
- `challenge`, `approach`, and `outcome` explain what mattered, how Ryan contributed, and what changed.
- `technologies` lists the relevant tools and methods.
- Optional `flow` is an ordered array of short steps for a process diagram. Optional `breakdown` is an array of objects with `label` and `text` for related analyses or controls.

Each entry renders as native HTML `details`. Test links directly and check Enter and Space with keyboard focus on the summary. The older membership link now opens the financial reporting case, and the retired booth-selection link leads to the work index.

## Review

Confirm that the copy distinguishes individual contributions from team work. Keep operational figures, private data, proprietary details, and unsupported financial or sales outcomes out of the page. Certification belongs in education. Use fictional examples or general process diagrams when an illustration helps.

The rendering tests check the current set of seven entries. If the number of published studies changes, review that expectation with the content change. Run the checks in [README.md](../README.md) after editing.
