"""DeArtra versi offline untuk demo UAS.

Mesin ini meniru logika backend produksi (supabase/functions) supaya alur escrow,
tanda tangan notifikasi gateway, dan modul anti-scam bisa dijalankan dengan satu
perintah tanpa internet dan tanpa kunci API.

Penanda di kode:
  [CERMIN]  = salinan logika dari backend produksi (TypeScript) ke Python.
  [BARU-UAS] = fitur baru yang ditambahkan untuk UAS (tidak ada di versi sebelumnya).
"""

__version__ = "1.0.0"
