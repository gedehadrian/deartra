import { ok as assert } from 'node:assert/strict'
import { BANKS, namesMatch } from './banks.ts'

Deno.test('nama rekening cocok dengan nama KTP (persis, beda format, singkatan)', () => {
  assert(namesMatch('I Gede Hadrian Astrawinata', 'I GEDE HADRIAN ASTRAWINATA'))
  assert(namesMatch('i gede hadrian astrawinata.', 'I Gede Hadrian Astrawinata'))
  assert(namesMatch('I GEDE HADRIAN A', 'I Gede Hadrian Astrawinata'))
  assert(namesMatch('GEDE HADRIAN', 'I Gede Hadrian Astrawinata'))
})

Deno.test('nama rekening orang lain atau terlalu pendek ditolak', () => {
  assert(!namesMatch('Budi Santoso', 'I Gede Hadrian Astrawinata'))
  assert(!namesMatch('GEDE', 'I Gede Hadrian Astrawinata'))
  assert(!namesMatch('Gede Hadrian Santoso', 'I Gede Hadrian Astrawinata'))
  assert(!namesMatch('I Gede Hadrian Astrawinata', null))
})

Deno.test('daftar bank memuat bank dan e-wallet utama', () => {
  for (const code of ['bca', 'bri', 'bni', 'mandiri', 'gopay', 'dana']) assert(BANKS[code])
})
