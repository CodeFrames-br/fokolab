// Fotografias da landing page.
// Hoje: imagens do Unsplash (licença Unsplash: uso comercial gratuito, sem necessidade de atribuição),
// servidas pelo CDN do Unsplash em AVIF/WebP com o tamanho certo para cada tela (auto=format + srcset).
//
// Para trocar por fotos próprias da Frames/fokolab:
//   1. coloque o arquivo em /public/fotos/<nome>.webp (ex.: /public/fotos/casamento.webp, 2400px de largura)
//   2. preencha `local: 'casamento.webp'` na foto abaixo. O site passa a usar o arquivo local.
//   Fotos reais da agência fundadora têm prioridade para a seção "Criado por quem vive de criar" (chave `historia`).

export type PhotoKey =
  | 'casamento' | 'casal' | 'videomaker' | 'set' | 'editor' | 'agencia' | 'reuniao' | 'moda' | 'estudio' | 'estudioPb' | 'manifesto'

type Photo = { id?: string; local?: string; alt: string; source: string; pos?: string }

export const PHOTOS: Record<PhotoKey, Photo> = {
  casamento: { id: '1769635177236-116c95222fab', alt: 'Fotógrafa ajoelhada registrando um casal de noivos numa rua estreita', source: 'https://unsplash.com/photos/kao25pZxpiM', pos: '60% 55%' },
  casal: { id: '1519741497674-611481863552', alt: 'Noivos lado a lado, a noiva segurando o buquê', source: 'https://unsplash.com/photos/5BB_atDT4oA' },
  videomaker: { id: '1763280290224-1b7ed510a31e', alt: 'Cinegrafista operando uma câmera durante um evento iluminado em azul', source: 'https://unsplash.com/photos/kaOkKC5ehoE', pos: '30% 50%' },
  set: { id: '1781127445151-934bec1f4c75', alt: 'Bastidores de uma produção: operador ajustando uma câmera de cinema no set', source: 'https://unsplash.com/photos/QMa2FvZRoF0' },
  editor: { id: '1490810194309-344b3661ba39', alt: 'Editor de vídeo com fones de ouvido trabalhando numa ilha de edição à noite', source: 'https://unsplash.com/photos/VW2oU66mwbc', pos: '55% 50%' },
  agencia: { id: '1630487656049-6db93a53a7e9', alt: 'Equipe criativa analisando referências impressas sobre a mesa', source: 'https://unsplash.com/photos/wR56AUlEsE4' },
  reuniao: { id: '1758873269013-d914addd5d3b', alt: 'Equipe de agência em uma reunião criativa diante de um quadro com ideias', source: 'https://unsplash.com/photos/QiUWAuFleVg' },
  moda: { id: '1762430815537-e140755eedf9', alt: 'Desfile de moda com a plateia registrando a passarela', source: 'https://unsplash.com/photos/kIUkbwXnvRU' },
  estudio: { id: '1768818928341-3b31b8965c6d', alt: 'Estúdio fotográfico com softbox, iluminação profissional e uma cadeira ao centro', source: 'https://unsplash.com/photos/yxRLYkmhTVg', pos: '50% 60%' },
  estudioPb: { id: '1587090564077-c7b8f2f1249e', alt: 'Câmera no tripé ao lado de uma softbox, em preto e branco', source: 'https://unsplash.com/photos/2F3JgwHM0nU' },
  manifesto: { id: '1576280314550-773c50583407', alt: 'Silhueta de um filmmaker com a câmera na mão, contra a luz', source: 'https://unsplash.com/photos/FtQE89f3EXA', pos: '50% 45%' },
}

export const photoUrl = (k: PhotoKey, w: number, h?: number) => {
  const p = PHOTOS[k]
  if (p.local) return `/fotos/${p.local}`
  return `https://images.unsplash.com/photo-${p.id}?auto=format&fit=crop&q=70&w=${w}${h ? `&h=${h}` : ''}`
}
export const photoSrcSet = (k: PhotoKey) => (PHOTOS[k].local ? undefined : [640, 960, 1440, 2000].map((w) => `${photoUrl(k, w)} ${w}w`).join(', '))
