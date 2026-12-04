// src/lib/course-settings.ts
import { getSheet, getDoc, invalidateSheetCache } from "@/lib/google-sheets";

const SETTINGS_SHEET = "Course_Settings_TBL";

export interface CourseSettings {
  minWithdrawalAmount: number;
  defaultRevenueSharePercent: number;
  updatedAt: string;
}

const DEFAULT_SETTINGS: CourseSettings = {
  minWithdrawalAmount: 100,
  defaultRevenueSharePercent: 50,
  updatedAt: new Date().toISOString(),
};

async function ensureSettingsSheet() {
  try {
    const sheet = await getSheet(SETTINGS_SHEET);
    await sheet.loadHeaderRow();
    return sheet;
  } catch {
    const doc = await getDoc();
    const sheet = await doc.addSheet({
      title: SETTINGS_SHEET,
      headerValues: [
        "Setting_Key",
        "Setting_Value",
        "Updated_At",
      ],
    });
    invalidateSheetCache();
    return sheet;
  }
}

export async function getCourseSettings(): Promise<CourseSettings> {
  try {
    const sheet = await ensureSettingsSheet();
    const rows = await sheet.getRows();
    const map: Record<string, string> = {};
    for (const r of rows) {
      const o = r.toObject() as any;
      map[String(o.Setting_Key || "")] = String(o.Setting_Value || "");
    }
    return {
      minWithdrawalAmount:
        Number(map.min_withdrawal_amount) ||
        DEFAULT_SETTINGS.minWithdrawalAmount,
      defaultRevenueSharePercent:
        Number(map.default_revenue_share_percent) ||
        DEFAULT_SETTINGS.defaultRevenueSharePercent,
      updatedAt: String(map.updated_at || DEFAULT_SETTINGS.updatedAt),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function updateCourseSettings(
  updates: Partial<CourseSettings>
): Promise<{ ok: boolean; error?: string }> {
  try {
    const sheet = await ensureSettingsSheet();
    const rows = await sheet.getRows();
    const now = new Date().toISOString();

    const setKey = async (key: string, value: string) => {
      const existing = rows.find(
        (r) => String(r.get("Setting_Key") || "") === key
      );
      if (existing) {
        existing.set("Setting_Value", value);
        existing.set("Updated_At", now);
        await existing.save();
      } else {
        await sheet.addRow({
          Setting_Key: key,
          Setting_Value: value,
          Updated_At: now,
        });
      }
    };

    if (updates.minWithdrawalAmount !== undefined) {
      await setKey(
        "min_withdrawal_amount",
        String(updates.minWithdrawalAmount)
      );
    }
    if (updates.defaultRevenueSharePercent !== undefined) {
      await setKey(
        "default_revenue_share_percent",
        String(updates.defaultRevenueSharePercent)
      );
    }
    await setKey("updated_at", now);

    invalidateSheetCache(SETTINGS_SHEET);
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e.message };
  }
}
