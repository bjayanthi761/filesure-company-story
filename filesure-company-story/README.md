# FileSure – A Company's Story
A dashboard for the fictional Tarangini Packaging Private Limited: overview, four charts, insights, timeline, data quality report, filing explorer and a text summary download.

**Stack:** React, Vite, Recharts, Lucide React. No backend or API key.

## Run locally
Install Node.js 20.19+ or 22.12+, extract the ZIP, then:

    cd filesure-company-story
    npm install
    npm run dev      # open the URL shown, usually http://localhost:5173
    npm test
    npm run build

## Structure
- `public/data/filings.json`: original data, never modified
- `src/utils/data.js`: load, validate, dates, units, duplicates, revised accounts
- `src/utils/analysis.js`: anomalies, calculations, insights
- `src/components/`, `src/App.jsx`: interface
- `tests/`: data logic tests

## How data is processed
Source records are copied into normalised records (ISO date, rupees), then selected for analysis. The original stays in `raw`.
- **Duplicates:** same ID and content is counted once. Same ID with different content is kept and flagged Critical.
- **Revisions:** a record noted "Revised" wins, otherwise the latest filed.
- **Missing years:** gaps between the first and last accounts year show as empty, never zero.
- **Loans:** flagged when a repayment is filed before every matching registration (same lender and amount).
- **Revenue movement:** flagged on a fall of 50% or more, or a rise of 500% or more, between available years. These thresholds are a judgement call.
- **Dates:** slash dates are read as DD/MM/YYYY.

## Deploy on Vercel
Push the folder to a public GitHub repository (commit `package-lock.json`). In Vercel choose Add New, then Project, import it, keep the Vite preset (build `npm run build`, output `dist`) and deploy.

## Known limitations
- Single company, single JSON file.
- Summary download is plain text, not PDF.
- No component tests.
- FY 2023-24 revenue (₹8.91 L) may be a unit error, but the data cannot prove it.

## Multiple companies
- **Upload:** choose "Upload JSON" at the top and pick one or more files (up to 2 MB each). Try `samples/sample-second-company.json`.
- **Switch:** use the Company dropdown. Every section recalculates for that company only.
- **Compare:** tick two or more companies under Compare.
- **Remove:** use Manage companies. The demo company cannot be removed.

Uploads stay in your browser's local storage. Nothing is sent to a server. Clearing site data removes them.

A file needs a `company` name and a `filings` array, like `public/data/filings.json`. Each filing needs `id` and `form`. Accounts also need `financial_year` (such as `2023-24`), `unit` (`rupees`, `lakhs` or `crores`), `revenue` and `profit`.

Files with invalid JSON, no company name, no filings, or a repeated company name are rejected with a message. Missing values, duplicate filings, bad dates and unusual figures are accepted and listed under Data quality.

Limits: the date checks assume April to March financial years, and missing fields are checked for filing date and accounts values only.
