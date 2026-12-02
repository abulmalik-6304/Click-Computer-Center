import { GoogleSpreadsheet } from "google-spreadsheet";
import { JWT } from "google-auth-library";

const SCOPES = [
  "https://www.googleapis.com/auth/spreadsheets",
  "https://www.googleapis.com/auth/drive",
];

let cachedJwt: JWT | null = null;

// ─── Short-lived cache & in-flight deduplication to avoid Google Sheets 429 ───
const DOC_CACHE_TTL_MS = 20_000; // 20 seconds for spreadsheet metadata
const ROWS_CACHE_TTL_MS = 15_000; // 15 seconds for table rows

let cachedDoc: { doc: GoogleSpreadsheet; expiresAt: number } | null = null;
let inflightDocPromise: Promise<GoogleSpreadsheet> | null = null;

const rowsCache = new Map<string, { rows: any[]; expiresAt: number }>();
const inflightRowsPromises = new Map<string, Promise<any[]>>();

function getJwt(): JWT {
  if (cachedJwt) return cachedJwt;
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY;
  if (!email || !key) {
    throw new Error("Missing Google service account environment variables");
  }
  cachedJwt = new JWT({
    email,
    key: key.replace(/\\n/g, "\n"),
    scopes: SCOPES,
  });
  return cachedJwt;
}

export function invalidateSheetCache(title?: string) {
  if (title) {
    rowsCache.delete(title);
    inflightRowsPromises.delete(title);
  } else {
    rowsCache.clear();
    inflightRowsPromises.clear();
    cachedDoc = null;
  }
}

export async function getDoc(forceRefresh = false) {
  const sheetId = process.env.GOOGLE_SHEET_ID;
  if (!sheetId) throw new Error("Missing GOOGLE_SHEET_ID environment variable");

  const now = Date.now();
  if (!forceRefresh && cachedDoc && cachedDoc.expiresAt > now) {
    return cachedDoc.doc;
  }

  if (!forceRefresh && inflightDocPromise) {
    return inflightDocPromise;
  }

  inflightDocPromise = (async () => {
    try {
      const doc = new GoogleSpreadsheet(sheetId, getJwt());
      await doc.loadInfo();
      cachedDoc = {
        doc,
        expiresAt: Date.now() + DOC_CACHE_TTL_MS,
      };
      return doc;
    } finally {
      inflightDocPromise = null;
    }
  })();

  return inflightDocPromise;
}

export async function getSheet(title: string) {
  let doc = await getDoc();
  let sheet = doc.sheetsByTitle[title];

  // If a new sheet was recently added (e.g. Web_Products_TBL), refresh doc once
  if (!sheet) {
    doc = await getDoc(true);
    sheet = doc.sheetsByTitle[title];
  }

  if (!sheet) throw new Error(`Sheet "${title}" not found`);
  return sheet;
}

async function getCachedRows(title: string, forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh) {
    const entry = rowsCache.get(title);
    if (entry && entry.expiresAt > now) {
      return entry.rows;
    }
    const existingPromise = inflightRowsPromises.get(title);
    if (existingPromise) {
      return existingPromise;
    }
  }

  const promise = (async () => {
    try {
      const sheet = await getSheet(title);
      const rows = await sheet.getRows();
      rowsCache.set(title, {
        rows,
        expiresAt: Date.now() + ROWS_CACHE_TTL_MS,
      });
      return rows;
    } finally {
      inflightRowsPromises.delete(title);
    }
  })();

  inflightRowsPromises.set(title, promise);
  return promise;
}

// ═══════════════════════════════════════════════════════════════
// ✅ የእውነተኛ Sheet ስሞች (ከGoogle Sheet ጋር ይገጥማሉ)
// ═══════════════════════════════════════════════════════════════
export const SHEETS = {
  INVENTORY: "Inventory_TBL",
  STOCK_IN: "Stock_In_TBL",
  SALES: "Sales_TBL",
  SALES_ITEMS: "Sales_Items_TBL",
  INCOME: "Income_TBL",
  PAYMENTS: "Payments_TBL",
  USERS: "User_Access_TBL",
  EXPENSES: "Expense_TBL",
  EMPLOYEES: "Employee_TBL",
  CUSTOMERS: "Customer_TBL",
  SUPPLIERS: "Supplier_TBL",
  ANNOUNCEMENTS: "Announcements_TBL",
  SERVICES: "Services_TBL",
  TRAINING: "Training_TBL",
  WEB_CUSTOMERS: "Web_Customers_TBL",
  WEB_COURSES: "Web_Courses_TBL",
  WEB_PRODUCTS: "Web_Products_TBL",
  COURSE_ENROLLMENTS: "Course_Enrollments_TBL",
  COURSE_INSTRUCTORS: "Course_Instructors_TBL",
} as const;

// ─── አጋዥ ፋንክሽኖች ───

export async function getTableData(title: string, forceRefresh = false) {
  try {
    const rows = await getCachedRows(title, forceRefresh);
    return rows.map((r) => r.toObject());
  } catch (error) {
    console.error(`Error fetching data from sheet "${title}":`, error);
    return [];
  }
}

export async function appendRowToTable(
  title: string,
  rowData: Record<string, any>
) {
  try {
    const sheet = await getSheet(title);
    await sheet.addRow(rowData);
    invalidateSheetCache(title);
    return { success: true };
  } catch (error: any) {
    console.error(`Error appending row to sheet "${title}":`, error);
    return { success: false, error: error.message };
  }
}

// የረድፍ መጠን በመጠቀም መፈለግ (ለማረም/መሰረዝ)
export async function findRowById(
  title: string,
  idColumn: string,
  id: string,
  forceRefresh = false
) {
  const rows = await getCachedRows(title, forceRefresh);
  return rows.find((r) => String(r.get(idColumn)) === String(id)) || null;
}
