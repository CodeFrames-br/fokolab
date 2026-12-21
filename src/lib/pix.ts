// Gera o "Pix copia e cola" (BR Code estático) a partir da chave Pix, nome, cidade e valor.
const clean = (s: string, max: number) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ]/g, '').toUpperCase().trim().slice(0, max)
const f = (id: string, v: string) => id + String(v.length).padStart(2, '0') + v

function crc16(str: string) {
  let crc = 0xffff
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

export function pixPayload({ key, name, city, amountCents, txid = '***' }: { key: string; name: string; city: string; amountCents?: number; txid?: string }) {
  let p = f('00', '01') + f('26', f('00', 'br.gov.bcb.pix') + f('01', key.trim())) + f('52', '0000') + f('53', '986')
  if (amountCents && amountCents > 0) p += f('54', (amountCents / 100).toFixed(2))
  p += f('58', 'BR') + f('59', clean(name, 25) || 'RECEBEDOR') + f('60', clean(city, 15) || 'BRASIL') + f('62', f('05', txid))
  p += '6304'
  return p + crc16(p)
}
