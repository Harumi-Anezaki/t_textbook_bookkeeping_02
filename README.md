# BOKI-MAP 2D | Master Nissho Bookkeeping Level 3 to Level 2 via Spatial Memory

[English](README.md) | [日本語](README.ja.md) | [简体中文](README.zh-CN.md)

An offline-first interactive learning web application that takes you from zero accounting knowledge (Nissho Bookkeeping Level 3) to passing Level 2 (Commercial & Industrial Bookkeeping) on **a single expansive 2D spatial map (6000 × 4200)** through location memory, five-element color coding, visual SVG diagrams ("Ponchie"), and hands-on accounting labs.

## Features

- **Unified 2D Spatial Map (6000 × 4200 / 7 Zones & 38 Topics)**: Organizes all 38 curriculum nodes (`N01`–`N38`) and 172 standard accounts with consistent five-element color coding (Assets, Liabilities, Equity, Expenses, Revenues). Includes instant topic search, zone quick-jump pills, 4-color draggable sticky notes, and an animated Golden Path GPS route overlay.
- **4-Step Topic Study Drawer**: Every node provides (1) Dialogue Story Intro & Core Takeaways, (2) 6 SVG Visual Schema Diagrams (`PonchieRenderer`), (3) 12 Interactive Accounting Labs (Journal Pad, Linked 5-Box B/S & P/L, T-Account Studio, FIFO vs. Moving-Average Inventory Ledger, 8-Column Worksheet, Financial Statements, Bank Reconciliation, Fixed Asset & Old/New Lease Schedule, Consolidation Lab, Cost & Variance Box Builder, Interactive Schlatter Diagram, and Industrial Pipeline & CVP), and (4) Mini Drills (3+ graded exercises per node).
- **Full CBT Mock Exams (3 Sets) & Weakness Heatmap**: Includes 1 Level 3 Graduation CBT Mock Exam (60 min) and 2 Level 2 Comprehensive CBT Mock Exams (90 min each, covering current standards and April 2027 revised standards). Missed topics automatically glow red on the 2D map for one-click targeted review.
- **Spatial Recall Quiz ("Blank Map" Quiz)**: Prioritizes weak topics and tests your ability to locate topics and zones directly on the 2D map to reinforce spatial memory.
- **Built-in Bookkeeping Tools**: Features a draggable 12-digit Bookkeeping Calculator (`GT`, `M+`/`M-`/`MRC`, tax-inclusive/exclusive) and a 3-tab Scratchpad Drawer (freehand drawing canvas, quick T-accounts, and 4-cell cost box memo).
- **100% Offline & JSON Backup/Restore**: Requires no external API calls or user registration. Study progress and sticky notes persist automatically in browser storage and can be exported or restored via JSON files.

## Recommended Study Roadmap (Shortest Golden Path)

1. **Step 0 (Core)**: Grasp the accounting map, the 5 elements, and debit/credit spatial rules in `N01`–`N02`
2. **Step 1 (Level 3 Daily Entries)**: Master daily journal entries for cash, merchandise, notes/electronic claims, fixed assets, and accruals
3. **Step 2 (Level 3 Closing)**: Connect closing adjustments, 8-column worksheets, Balance Sheets (B/S), and Income Statements (P/L) end to end
4. **Step 3 (Level 2 Industrial Bookkeeping)**: Build a stable, high-scoring foundation across cost flow diagrams, job/process costing, standard costing, and CVP analysis
5. **Step 4 (Level 2 Commercial Bookkeeping)**: Conquer the 2027 new lease accounting standard, revenue recognition, securities, tax-deferred reduction entries, foreign currency, and corporate equity
6. **Step 5 (Level 2 Consolidation & Branch)**: Master branch accounting, consolidated financial statements (capital elimination, goodwill, downstream/upstream), and tax-effect accounting
7. **CBT Mock Exams & Weakness Heatmap**: Take full-length CBT mock exams and review any missed topics highlighted in red on the 2D weakness heatmap!

## April 2027 Exam Scope Revision Support (New Lease Standard, Promissory Notes Phase-Out, etc.)

Switch exam target modes at any time using the selector in the top header bar:
- **Until March 2027 (`〜2027.3 現行`)**: Focuses on traditional promissory notes receivable/payable and legacy finance lease accounting
- **From April 2027 (`2027.4〜 新基準`)**: Reflects promissory note scope changes, the new lease accounting standard (right-of-use assets & lease liabilities), and updated exam classifications
- **Compare Both (Recommended)**: Displays side-by-side comparison badges and revision notes for both legacy and new standards

## Requirements

- **Node.js**: v18 or higher (LTS recommended) and `npm`
- **Browser**: Latest Chrome, Edge, Firefox, or Safari
- **OS**: Windows (includes one-click `.bat` launchers), macOS, or Linux

## Installation & Usage

### Quick Launch (Windows — Recommended)
- Double-click **`起動.bat`** in the project root folder.
- On the first run, it automatically installs dependencies and builds `dist/`, then starts the built-in local HTTP server (default port `4173`, auto-incrementing if busy) and opens your browser.

### Development Mode Launch (Windows)
- Double-click **`開発モード起動.bat`** when editing code or curriculum data with live reload via the Vite dev server.

### Command-Line Execution
```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run build
npm.cmd run verify:accounting
node scripts/serve-dist.mjs
```

## Configuration & Data Storage

- **Environment Variables & API Keys**: None required (no `.env` file or external API credentials are used).
- **Local Persistence**: Mastery status, drill records, exam history, sticky notes, and UI preferences are automatically saved to browser `localStorage` under the key `boki-map-2d-v1`.
- **JSON Backup & Restore**: Open the "Save" (`保存`) modal in the top header to download a JSON backup file, restore data from a JSON file or pasted JSON text, or reset all progress.

## Notes & Limitations

- Because study records are stored in your browser's `localStorage`, clearing browser site data or switching machines will not carry over progress unless you periodically download a JSON backup from the header menu.
- A desktop PC or landscape tablet screen is recommended for comfortable navigation across the `6000 × 4200` spatial map and wide accounting worksheets.
- All curriculum content and UI text are designed in Japanese for Nissho Bookkeeping (日商簿記) examinees; after editing any topic or exam data, always run `npm.cmd run verify:accounting` to verify zero coordinate overlaps, balanced journal entries, and master account consistency.
