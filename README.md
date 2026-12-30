# VetriVazhi – Your Gateway to Opportunities

> An opportunity-discovery and deadline notification platform for government schemes, scholarships, competitive examinations, and public welfare benefits.

---

## 1. Schemes Implemented by IC & DIC (Industries Commissionerate & District Industries Centres)

All official schemes from the Directorate of Industries and Commerce (IC & DIC), Government of Tamil Nadu and Central Ministries are integrated with full eligibility, subsidy structures, and direct portal links:

| Scheme | Target Beneficiary | Project Cost Limit | Subsidy / Grant | Interest Subvention | Promoter Contribution | Age Limit | Educational Qualification | Mandatory Training | Collateral | Official Portal |
|---|---|---|---|---|---|---|---|---|---|---|
| **KKT (Kalaignar Kaivinai Thittam)** | Artisans & craftspersons aged 35+ with min 5 yrs experience in 25 identified trades | Max loan ₹3.00 Lakh (Cap. exp. + working capital) | 25% of loan value (Max cap ₹50,000) | 5% (Other Banks), 2% (TAICO) | Not specified (Subsidy can cover margin) | Min 35 yrs (No upper limit) | No minimum qualification (Focus on experience) | Mandatory trade-specific skill training | Collateral-free (Covered under TNCGS) | [msmeonline.tn.gov.in](https://msmeonline.tn.gov.in/) |
| **NEEDS (New Entrepreneur-cum-Enterprise Development Scheme)** | Educated 1st Generation Youth (Degree, Diploma, ITI/Vocational) | > ₹10 Lakh to ₹5 Crore (Mfg & Service) | 25% of Project Cost (Max ₹75 Lakh). Sanitary workers: Enhanced to 40% | 3% (State Govt) | 10% (General), 5% (Special Category) | 21-45 yrs (General), 21-55 yrs (Special) | Min Higher Secondary (12th Std) Pass | Mandatory 15 days EDP by EDII–TN (before disbursement) | As per Bank/TIIC norms (CGTMSE possible) | [msmeonline.tn.gov.in/needs](https://msmeonline.tn.gov.in/needs/) |
| **AABCS (Annal Ambedkar Business Champions Scheme)** | SC/ST Entrepreneurs (New & Existing). 100% SC/ST owned | No explicit limit (Subsidy capped at ₹1.00 Cr) | 35% Capital Subsidy (Max ₹1 Crore). SC/ST Sanitary workers: Enhanced to 50% | 6% (State Govt) | Not specified (Subsidy can cover margin) | Max 55 yrs | No minimum qualification prescribed | Mandatory 2 Weeks EDP by EDII | No Collateral Required | [msmeonline.tn.gov.in/aabcs](https://msmeonline.tn.gov.in/aabcs/) |
| **PMEGP (Prime Minister's Employment Generation Programme)** | Any individual > 18 yrs (New) / Existing units (Upgradation) | New: ≤₹50L (Mfg), ≤₹20L (Service); Upgrad: ≤₹1 Cr (Mfg), ≤₹25L (Service) | Urban: 15% (Gen) / 25% (Spl); Rural: 25% (Gen) / 35% (Spl) | Nil | 10% (General), 5% (Special Category) | Min 18 yrs (No upper limit) | None for <₹5L service / <₹10L mfg; VIII Pass for >₹10L mfg / >₹5L service | Mandatory EDP (duration varies, pre-disbursement) | No collateral up to ₹10 Lakh (RBI norms); CGTMSE possible | [kviconline.gov.in](https://www.kviconline.gov.in/pmegpeportal/pmegphome/index.jsp) |
| **PMFME (PM Formalisation of Micro food processing Enterprises)** | Micro food units, FPOs, SHGs, Coops. (New units for ODOP only) | Max loan assistance ₹1 Crore | Indiv: 35% credit-linked (Max ₹10L); Groups: 35% grant (Max ₹3 Cr); SHG Seed: ₹40k/mbr; Mktg: 50% grant | Eligible for 3% under AIF scheme | Min 10% | Min 18 yrs | Min VIII Std Pass | Mandatory (EDP, Product Specific, etc.) | CGTMSE coverage available | [pmfme.mofpi.gov.in](https://pmfme.mofpi.gov.in/) |
| **UYEGP (Unemployed Youth Employment Generation Programme)** | Unemployed Youth of Tamil Nadu (Trading, Business, Mfg, Service) | Max loan ₹15L (Business/Trading & Mfg); ₹5L (Service) | 25% of Project Cost (Capped at ₹3.75 Lakh) | Nil | 5% (Special Category), 10% (General Category) | 18-45 yrs (General), 18-55 yrs (Special) | Min VIII Std Pass | Mandatory 4-Day Online EDP (Post Sanction) | No Collateral Required | [msmeonline.tn.gov.in/uyegp](https://msmeonline.tn.gov.in/uyegp/) |
| **TWEES (Tamil Nadu Women Entrepreneurs Empowerment Scheme)** | Women residing in Tamil Nadu (>18 yrs). Priority to SC/ST, Transgender, Widows, BPL | Max loan assistance ₹10 Lakh (Mfg / Service & Trading) | 25% of Project Cost (Max ₹2 Lakh) | Nil | Minimum 5% | 18 - 55 yrs | No minimum qualification prescribed | Mandatory 3-Day Online EDP (Post Sanction) | No Collateral Required | [msmeonline.tn.gov.in](https://msmeonline.tn.gov.in/) |

---

## 2. Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, React Router 7, Lucide Icons
- **Backend:** Node.js, Express.js, TypeScript
- **Database:** MongoDB Atlas, Mongoose 9 (with seamless fallback in-memory store)
- **Scheduler:** node-cron (automated deadline alerts at 7 days, 3 days, and 1 day)
- **PWA:** Vite PWA with offline caching and home screen install

---

## 3. Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Run the application
npm run dev
```

Visit `http://localhost:3000` to access the platform.


## Personalized citizen homepage update
- Citizen profiles focused on welfare, disability, agriculture, women, senior citizen, or government schemes land on Government & Welfare Schemes from the dashboard.
- Navigation options for entrepreneurship, scholarships, study abroad, exams, and government jobs are visually disabled when their interests are not selected. Explore and Government Schemes remain available so users can manually search other opportunities.
- Disabled navigation is a visual personalization aid, not an access-control/security boundary; category routes remain available directly.

## Latest personalization updates
- Added profile interests for International Opportunities (Study Abroad), International Scholarships & Fellowships, and Overseas Internships & Research.
- Recommendation matching now recognizes international/overseas opportunity interests.
- Dashboard Recommended metric and Recommended for You tab count use the same personalized recommendation list.
- Notification display and pending-alert count filter out alerts that do not match the user's selected interests.

Note: Run `npm install --legacy-peer-deps` before testing. A full build could not be completed in this packaging environment because Vite type packages were not installed here.
