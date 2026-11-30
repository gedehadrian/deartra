// Pengaduan dan laporan konten (tabel complaints, dilindungi RLS).
import { db, unwrap } from './client.js'

export async function createComplaint({ userId, category, orderCode, serviceId, subject, message }) {
  return unwrap(
    await db()
      .from('complaints')
      .insert({
        user_id: userId,
        category,
        order_code: orderCode?.trim() || null,
        service_id: serviceId || null,
        subject: subject.trim(),
        message: message.trim(),
      })
      .select('id')
      .single(),
  )
}

export async function listMyComplaints(userId) {
  return unwrap(
    await db()
      .from('complaints')
      .select('id, category, subject, status, admin_note, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
  )
}

/** Khusus admin (RLS mengizinkan admin membaca dan mengubah semua pengaduan). */
export async function listAllComplaints(limit = 100) {
  return unwrap(
    await db()
      .from('complaints')
      .select('*, reporter:profiles(display_name), service:services(title)')
      .order('created_at', { ascending: false })
      .limit(limit),
  )
}

export async function updateComplaint(id, { status, adminNote }) {
  return unwrap(
    await db()
      .from('complaints')
      .update({ status, admin_note: adminNote?.trim() || null })
      .eq('id', id)
      .select('id')
      .single(),
  )
}
