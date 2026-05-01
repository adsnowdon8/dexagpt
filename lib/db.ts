import { Pool } from "pg";
import type { BodyCompositionSummary, BodySegment } from "./parse-dexa";

export interface ScanSummary extends BodyCompositionSummary {
  id: number;
  notes: string | null;
  name: string | null;
}

export interface ScanWithSegments {
  summary: ScanSummary;
  segments: BodySegment[];
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export interface MemberRecord {
  user_id: string;
  name: string | null;
  scan_count: number;
  latest_scan_date: string;
  earliest_scan_date: string;
}

export async function listAllMembers(): Promise<MemberRecord[]> {
  const { rows } = await pool.query<MemberRecord>(
    `SELECT bcs.user_id,
            u.name,
            COUNT(*)::int AS scan_count,
            MAX(bcs.scan_date) AS latest_scan_date,
            MIN(bcs.scan_date) AS earliest_scan_date
     FROM body_composition_summary bcs
     LEFT JOIN "user" u ON u.id = bcs.user_id
     GROUP BY bcs.user_id, u.name
     ORDER BY latest_scan_date DESC`,
  );
  return rows;
}

export async function getAllScans(userId: string): Promise<ScanSummary[]> {
  const { rows } = await pool.query<ScanSummary>(
    `SELECT bcs.*, u.name
     FROM body_composition_summary bcs
     LEFT JOIN "user" u ON u.id = bcs.user_id
     WHERE bcs.user_id = $1
     ORDER BY bcs.scan_date DESC`,
    [userId],
  );
  return rows;
}

export async function getScanWithSegments(
  scanId: number,
  userId: string,
): Promise<ScanWithSegments | null> {
  const client = await pool.connect();
  try {
    const { rows: summaryRows } = await client.query<ScanSummary>(
      `SELECT * FROM body_composition_summary WHERE id = $1 AND user_id = $2`,
      [scanId, userId],
    );
    if (summaryRows.length === 0) return null;

    const { rows: segments } = await client.query<BodySegment>(
      `SELECT segment, fat_mass_lb, lean_mass_lb, total_mass_lb, body_fat_percent
       FROM body_segment_composition WHERE scan_id = $1
       ORDER BY segment`,
      [scanId],
    );

    return { summary: summaryRows[0], segments };
  } finally {
    client.release();
  }
}

export async function getLatestScan(
  userId: string,
): Promise<ScanWithSegments | null> {
  const client = await pool.connect();
  try {
    const { rows } = await client.query<ScanSummary>(
      `SELECT * FROM body_composition_summary
       WHERE user_id = $1
       ORDER BY scan_date DESC
       LIMIT 1`,
      [userId],
    );
    if (rows.length === 0) return null;

    const { rows: segments } = await client.query<BodySegment>(
      `SELECT segment, fat_mass_lb, lean_mass_lb, total_mass_lb, body_fat_percent
       FROM body_segment_composition WHERE scan_id = $1
       ORDER BY segment`,
      [rows[0].id],
    );

    return { summary: rows[0], segments };
  } finally {
    client.release();
  }
}
