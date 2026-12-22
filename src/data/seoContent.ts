export const BASE_SITE_URL = 'https://pinoyformkit.examphotokit.workers.dev/';

export type ToolSlug = 'prc-photo' | 'gwa' | 'salary' | 'pdf-compress';

export interface FaqItem {
  question: string;
  answer: string;
}

export interface GuideTableRow {
  cells: string[];
}

export interface ToolSeoContent {
  slug: ToolSlug;
  navLabel: string;
  shortTitle: string;
  h1: string;
  subtitle: string;
  metaTitle: string;
  metaDescription: string;
  guideTitle: string;
  guideParagraphs: string[];
  tableTitle: string;
  tableHeaders: string[];
  tableRows: GuideTableRow[];
  guideChecklist: string[];
  faqs: FaqItem[];
}

export const TOOL_ORDER: ToolSlug[] = ['prc-photo', 'gwa', 'salary', 'pdf-compress'];

export const TOOL_SEO_CONTENT: Record<ToolSlug, ToolSeoContent> = {
  'prc-photo': {
    slug: 'prc-photo',
    navLabel: 'Photo Resizer',
    shortTitle: 'PRC & CSE Photo Resizer',
    h1: 'PRC & Civil Service Photo Resizer with Name Tag',
    subtitle:
      'Crop, frame, stamp your full name tag, and compress ID photos to exact Philippine portal sizes right in your browser.',
    metaTitle: 'PRC & Civil Service Photo Resizer with Name Tag (Philippines 2027) | PinoyFormKit',
    metaDescription:
      'Free PRC LERIS 2x2 and Civil Service Exam (CSE) 4.5×3.5cm photo resizer with name tag generator. Compress strictly under 200KB or 150KB locally—no uploads.',
    guideTitle: 'Official Philippine Exam & ID Photo Requirements Guide (2027)',
    guideParagraphs: [
      'Submitting the wrong photo dimensions, omitting your full name tag, or exceeding portal file-size limits are the most common reasons Philippine exam applications get delayed on PRC LERIS, Civil Service Commission (CSC) filing desks, and eGovPH verification screens. Because every portal specifies slightly different pixel counts and maximum kilobytes, resizing one studio headshot cleanly saves you extra trips to the print shop.',
      'For the Professional Regulation Commission (PRC) LERIS board exam profile, upload a recent 2×2 inch colored ID photo taken within the last six months on a plain white background. Wear collared attire with both ears and eyebrows clearly visible, no eyeglasses causing glare, and include a crisp white bottom name tag strip reading SURNAME, FIRST NAME M.I. Keep the JPEG under 200 KB for fast, error-free LERIS uploading (or under 500 KB if your regional portal allows larger files).',
      'For the Civil Service Exam (CSE) Paper-and-Pencil Test, CSC requires a passport-size photo measuring 4.5 cm high by 3.5 cm wide (413 × 531 px at 300 DPI) showing a bare face against a plain white background, complete with your full name tag and handwritten signature over the printed copy on exam day. DFA Passport and NBI Clearance applications use the same 4.5 × 3.5 cm framing without any text overlay or name tag. Everything you crop and stamp in PinoyFormKit stays strictly on your device—no portrait ever leaves your browser.',
    ],
    tableTitle: '2027 Portal Photo Dimensions & File-Size Limits',
    tableHeaders: ['Portal / Exam', 'Print / Pixel Size (300 DPI)', 'Background', 'Name Tag', 'Target Limit'],
    tableRows: [
      { cells: ['PRC LERIS Board Exam', '2×2 in · 600 × 600 px', 'Plain white', 'Required (typed bar)', 'Under 200 KB / 500 KB'] },
      { cells: ['Civil Service Exam (CSE)', '4.5 × 3.5 cm · 413 × 531 px', 'Plain white', 'Required (full name)', 'Under 200 KB'] },
      { cells: ['DFA Passport / NBI', '4.5 × 3.5 cm · 413 × 531 px', 'Plain white', 'Not allowed', 'Under 200 KB'] },
      { cells: ['eGovPH / PhilSys ID', 'Square · 600 × 600 px', 'Plain white', 'Not allowed', 'Under 150 KB'] },
    ],
    guideChecklist: [
      'Face the camera straight on with neutral expression and even lighting across both sides of your face.',
      'Wear decent collared attire (no tank tops, uniforms with insignia, or heavy accessories).',
      'Remove sunglasses, tinted eyeglasses, caps, and bulky earrings before taking your photo.',
      'Verify the name tag spelling matches your PSA Birth Certificate exactly: SURNAME, FIRST NAME M.I.',
    ],
    faqs: [
      {
        question: 'What exact photo size does PRC LERIS accept in 2027?',
        answer:
          'PRC LERIS accepts a square 2×2 inch colored ID photo (600 × 600 pixels at 300 DPI) on a plain white background in JPEG format. Keeping the file under 200 KB ensures instant upload without timeout errors.',
      },
      {
        question: 'What is the Civil Service Exam (CSE) photo format and name tag rule?',
        answer:
          'CSC requires passport-size 4.5 cm × 3.5 cm photos (413 × 531 px portrait at 300 DPI) with a plain white background and a handwritten or cleanly printed full name tag (First Name, Middle Initial, Last Name) at the bottom.',
      },
      {
        question: 'Are my uploaded ID photos saved on your servers?',
        answer:
          'No. PinoyFormKit processes every photo 100% locally inside your web browser using the HTML5 Canvas API. Your photo is never uploaded, stored, or shared with any server.',
      },
      {
        question: 'Should I put a name tag on my DFA Passport or NBI Clearance photo?',
        answer:
          'No. DFA Passport, NBI Clearance, and eGovPH/PhilSys digital submissions require clean, unobstructed portraits with no text overlay, borders, or name tags.',
      },
    ],
  },
  gwa: {
    slug: 'gwa',
    navLabel: 'GWA Calculator',
    shortTitle: 'Philippine College GWA Calculator',
    h1: 'Philippine College GWA (1.00–5.00) & US GPA Calculator',
    subtitle:
      'Compute weighted General Weighted Average for UP, PUP, UST, FEU, and State Universities, check Latin Honors eligibility, and convert to percentage and US 4.0 GPA.',
    metaTitle: 'Philippine GWA Calculator (1.00–5.00) & US GPA Converter 2027 | PinoyFormKit',
    metaDescription:
      'Calculate your exact Philippine college GWA on the 1.00–5.00 scale for UP, PUP, UST, FEU & SUCs. Check Summa, Magna & Cum Laude standing plus US 4.0 GPA conversion.',
    guideTitle: 'How Philippine College GWA & Latin Honors Are Computed (2027)',
    guideParagraphs: [
      'Most Philippine state universities and traditional colleges—including the University of the Philippines (UP System), Polytechnic University of the Philippines (PUP), University of Santo Tomas (UST), and regional SUCs—use a reverse 1.00 to 5.00 numeric grading scale. Under this system, 1.00 represents the highest academic distinction (97–100%), 3.00 is the minimum passing mark (75%), 4.00 is typically a conditional grade, and 5.00 indicates a failing mark.',
      'Your General Weighted Average (GWA) is calculated by multiplying each subject’s final grade by its corresponding academic unit weight, summing those products (total quality points), and dividing by the total number of credited units. Subjects marked non-credited or excluded—commonly NSTP (CWTS/ROTC/LTS) and Physical Education (PE)—are toggled off by default in official Latin Honors evaluations at UP and many SUCs, so you can uncheck the "Include" box on any row to see both your overall GWA and honors-eligible GWA immediately.',
      'Latin Honors thresholds are remarkably consistent across public universities, though individual colleges enforce strict residency rules, minimum semestral unit loads (typically 15 units), and zero failing or dropped-under-probation disqualifications. Scholarship offices abroad, graduate schools, and international employers also ask for a US 4.0 GPA equivalent. PinoyFormKit displays a transparent piecewise conversion alongside your percentage estimate and lets you copy a clean summary with one click.',
    ],
    tableTitle: 'Standard Philippine 1.00–5.00 Grading Scale & US 4.0 Reference',
    tableHeaders: ['PH Grade', 'Equivalent %', 'US 4.0 GPA', 'Descriptor / Standing'],
    tableRows: [
      { cells: ['1.00', '97–100%', '4.00', 'Excellent · Highest Honors Range'] },
      { cells: ['1.25', '94–96%', '3.75', 'Very Good · Summa / Magna Range'] },
      { cells: ['1.50', '91–93%', '3.50', 'Very Good · Magna / Cum Laude Range'] },
      { cells: ['1.75', '88–90%', '3.25', 'Good · Cum Laude Cutoff (≤ 1.75)'] },
      { cells: ['2.00', '85–87%', '3.00', 'Good · Above Average'] },
      { cells: ['2.25 – 2.50', '79–84%', '2.50 – 2.75', 'Satisfactory'] },
      { cells: ['2.75 – 3.00', '75–78%', '2.00 – 2.25', 'Passing (3.00 minimum pass)'] },
      { cells: ['4.00 / 5.00', 'Below 75%', '0.00', 'Conditional (4.00) / Failed (5.00)'] },
    ],
    guideChecklist: [
      'Summa Cum Laude cutoff: GWA of 1.2000 or better (with no disqualifying grades per university handbook).',
      'Magna Cum Laude cutoff: GWA of 1.2001 to 1.4500 across credited academic courses.',
      'Cum Laude cutoff: GWA of 1.4501 to 1.7500 across credited academic courses.',
      'Uncheck NSTP and PE if your registrar excludes them from official GWA and honors computation.',
    ],
    faqs: [
      {
        question: 'How is the Philippine GWA formula calculated?',
        answer:
          'Multiply each subject’s grade by its unit count to get quality points, add all quality points together, then divide by the total number of credited units. Lower numbers mean higher academic performance on the 1.00–5.00 scale.',
      },
      {
        question: 'Are PE and NSTP included in Latin Honors GWA?',
        answer:
          'At UP System, PUP, and most Philippine State Universities, PE and NSTP are excluded from official GWA and Latin Honors calculations. Use the "Include" checkbox on each row to match your school’s rule.',
      },
      {
        question: 'What GWA is needed for Summa, Magna, and Cum Laude?',
        answer:
          'Standard cutoffs are ≤ 1.20 for Summa Cum Laude, ≤ 1.45 for Magna Cum Laude, and ≤ 1.75 for Cum Laude, subject to university-specific rules on minimum units per term, residency, and no failing grades.',
      },
      {
        question: 'Does this calculator save my subjects?',
        answer:
          'Your entered rows are stored only in your browser’s localStorage so you can return later without retyping. Nothing is transmitted to any external server.',
      },
    ],
  },
  salary: {
    slug: 'salary',
    navLabel: 'Salary & 13th',
    shortTitle: '2027 PH Salary & Maternity Calculator',
    h1: '2027 Philippines Take-Home Salary, 13th Month & SSS Maternity Calculator',
    subtitle:
      'Estimate monthly or semi-monthly net pay after 2026–2027 SSS, PhilHealth, Pag-IBIG, and TRAIN Law withholding tax—plus pro-rated 13th month and SSS maternity cash benefits.',
    metaTitle: '2027 Philippines Salary, 13th Month & SSS Maternity Calculator | PinoyFormKit',
    metaDescription:
      'Calculate your 2027 Philippines net take-home pay with updated SSS (5% up to ₱35k MSC), PhilHealth (2.5%), Pag-IBIG (₱200 cap), TRAIN Law tax, 13th month & maternity benefit.',
    guideTitle: 'Understanding 2026–2027 Philippine Statutory Deductions & Benefits',
    guideParagraphs: [
      'When evaluating a job offer or auditing your payslip in the Philippines, knowing the difference between gross basic pay and net take-home pay is essential. Mandatory employee contributions to SSS, PhilHealth, and Pag-IBIG are deducted first from your basic salary and are legally excluded from your taxable income under the TRAIN Law (Republic Act 10963) and BIR withholding rules.',
      'Starting with the 2025–2027 schedule, the SSS total contribution rate is 15% of Monthly Salary Credit (MSC), with the employee share set at 5% across MSC brackets ranging from ₱5,000 minimum (₱250/month) up to ₱35,000 maximum (₱1,750/month). For MSC amounts above ₱20,000, the portion up to ₱20,000 funds regular Social Security while the excess funds the Mandatory Provident Fund (WISP/MPF). PhilHealth uses a 5% premium split equally—2.5% employee share—applied to basic pay between a ₱10,000 floor (₱250) and ₱100,000 ceiling (₱2,500). Pag-IBIG employee contribution is 2% of monthly compensation capped at ₱200 per month.',
      'After mandatory deductions, employees earning ₱250,000 annually or less (₱20,833.33 monthly taxable income) pay zero withholding tax. Every rank-and-file employee who has worked at least one month during the calendar year is also entitled to a mandatory 13th month pay equal to total basic salary earned divided by 12, which is tax-exempt up to ₱90,000 alongside other bonuses. For eligible female members, the Expanded Maternity Leave Law (RA 11210) grants 105 days paid leave (120 days for solo parents, 60 days for miscarriage/ETP), calculated from the Average Daily Salary Credit.',
    ],
    tableTitle: '2026–2027 Employee Statutory Contribution Summary',
    tableHeaders: ['Agency', 'Employee Rate', 'Salary / MSC Range', 'Monthly Employee Cap'],
    tableRows: [
      { cells: ['SSS (incl. WISP/MPF)', '5.0% of MSC', '₱5,000 – ₱35,000 MSC', '₱250 min · ₱1,750 max'] },
      { cells: ['PhilHealth', '2.5% of Basic', '₱10,000 – ₱100,000', '₱250 min · ₱2,500 max'] },
      { cells: ['Pag-IBIG (HDMF)', '2.0% (1% if ≤ ₱1,500)', 'Max ₱10,000 base', '₱200 max'] },
      { cells: ['TRAIN Withholding Tax', '0% to 35% graduated', '₱20,833.33/mo exempt', 'Progressive by bracket'] },
    ],
    guideChecklist: [
      'Non-taxable de minimis allowances (rice subsidy, laundry, uniform) increase net pay without adding tax.',
      'Pro-rated 13th month pay formula: (Monthly Basic Salary × Months Worked) ÷ 12.',
      '13th month pay and other year-end benefits are tax-exempt up to ₱90,000 combined per year.',
      'Employed SSS maternity claimants may also receive employer-paid salary differential if regular pay exceeds SSS benefit.',
    ],
    faqs: [
      {
        question: 'What is the maximum SSS employee deduction for 2026–2027?',
        answer:
          'Under the 15% total SSS schedule (10% employer, 5% employee) with a ₱35,000 maximum Monthly Salary Credit, the maximum employee share is ₱1,750 per month (combined regular SS + WISP/MPF).',
      },
      {
        question: 'Who is exempt from TRAIN Law withholding tax?',
        answer:
          'Employees whose taxable income (gross basic pay minus SSS, PhilHealth, and Pag-IBIG employee shares) is ₱20,833.33 per month or ₱250,000 per year or lower pay ₱0 in income tax.',
      },
      {
        question: 'How is the SSS maternity cash benefit computed?',
        answer:
          'SSS multiplies your Average Daily Salary Credit (highest 6 MSCs in the 12 months before the semester of contingency, divided by 180 or roughly MSC ÷ 30) by 105 days for normal/CS delivery, 120 days for solo parents, or 60 days for miscarriage.',
      },
      {
        question: 'Is this calculation meant as official tax filing advice?',
        answer:
          'No. It is an accurate estimate based on current published SSS, PhilHealth, Pag-IBIG, and BIR TRAIN Law tables. Always verify final withholdings against your employer’s payroll computation or BIR Form 2316.',
      },
    ],
  },
  'pdf-compress': {
    slug: 'pdf-compress',
    navLabel: 'PDF Compressor',
    shortTitle: 'Exact-KB PDF & ID Compressor',
    h1: 'eGovPH, PSA & DFA Exact-KB PDF & ID Compressor',
    subtitle:
      'Shrink scanned PSA Birth Certificates, NBI Clearances, valid IDs, or multi-page PDFs strictly under 100 KB, 200 KB, or 500 KB—processed privately in your browser.',
    metaTitle: 'Compress PSA, NBI & eGovPH PDF Under 100KB / 200KB (2027) | PinoyFormKit',
    metaDescription:
      'Free exact-KB PDF and ID compressor for eGovPH, PSA Birth Certificates, NBI Clearance & DFA uploads. Shrink JPG, PNG & PDF strictly under 100KB, 200KB, or 500KB locally.',
    guideTitle: 'Preparing Clear PSA, NBI & Valid ID Scans Under Portal Size Limits',
    guideParagraphs: [
      'Philippine government portals—including eGovPH, DFA Passport renewal, PSAHelpline follow-ups, SSS online benefit claims, and Pag-IBIG MP2 verification—frequently enforce strict upload ceilings between 100 KB and 500 KB per file. A single smartphone photo of a PSA Birth Certificate or PhilSys ID easily exceeds 3 MB to 6 MB, triggering frustrating upload rejections even on fast fiber connections.',
      'Blindly shrinking image dimensions often blurs fine serial numbers, QR codes, and dry seals. PinoyFormKit uses an adaptive browser-based compression loop powered by HTML5 Canvas and jsPDF: it preserves readable document proportions while iteratively searching for the highest JPEG quality that stays strictly under your selected KB ceiling. Switching on Grayscale Scan removes unnecessary color noise from paper certificates, allowing text, signatures, and registry stamps to stay razor sharp even at 100 KB.',
      'If you need to combine the front and back of a valid ID (UMID, Driver’s License, PhilSys, or PRC License) into one PDF, simply select or drop multiple images at once. Everything is rendered and bundled locally in memory—zero copies of your sensitive birth certificate, passport page, or government ID ever touch a remote server.',
    ],
    tableTitle: 'Recommended Target File Sizes for Philippine Portals',
    tableHeaders: ['Document Type', 'Common Limit', 'Recommended Mode', 'Format'],
    tableRows: [
      { cells: ['Valid ID (Front & Back)', '100 KB – 200 KB', 'Color · Balanced', 'Single PDF or JPG'] },
      { cells: ['PSA Birth / Marriage Cert.', '200 KB – 500 KB', 'Grayscale Scan', 'PDF Document'] },
      { cells: ['NBI / Police Clearance', '200 KB', 'Grayscale or Color', 'PDF Document'] },
      { cells: ['eGovPH / SSS Claim Proof', '100 KB – 500 KB', 'Auto Exact-KB', 'PDF or JPG'] },
    ],
    guideChecklist: [
      'Photograph documents flat on a dark contrasting surface near indirect daylight—avoid camera flash glare.',
      'Enable Grayscale Scan for black-and-white forms or PSA text sheets to keep letters crisp at 100 KB.',
      'Combine front and back valid ID images into one single PDF for portals that only allow one attachment field.',
      'Double-check readability of the registry number, birthdate, and QR code in the compressed preview before submitting.',
    ],
    faqs: [
      {
        question: 'Is it safe to compress my PSA Birth Certificate or PhilSys ID here?',
        answer:
          'Yes. Compression happens 100% locally in your browser using HTML5 Canvas, PDF.js, and jsPDF. Your files are never uploaded to any server or cloud bucket, so your personal documents stay completely private.',
      },
      {
        question: 'Can I compress an existing PDF file, not just JPG or PNG images?',
        answer:
          'Yes. You can upload an existing multi-page PDF and PinoyFormKit renders each page locally, optimizes image compression to fit your exact KB target, and outputs a fresh compressed PDF ready for upload.',
      },
      {
        question: 'Why does Grayscale Scan make PDFs look sharper at 100 KB?',
        answer:
          'Removing color channel data frees up compression budget for luminance detail, keeping printed letters, lines, signatures, and barcodes crisper at very small file sizes.',
      },
      {
        question: 'Can I merge front and back valid ID photos into one PDF?',
        answer:
          'Yes. Select or drop two or more images together, keep the output set to PDF Document, pick 200 KB or 500 KB, and download a single combined multi-page PDF.',
      },
    ],
  },
};
