// Le voyage : cinq villes et leurs photos (public/japon/<nom>.webp, et <nom>-m.webp pour le paravent).
// r : largeur / hauteur de la petite image ; x : ce qu'on garde au centre quand le panneau est étroit.
export const ETAPES = [
  {
    id: 'tokyo', ville: 'Tokyo', kanji: '東京', dates: '2 au 7 août',
    texte: 'Six jours entre Shibuya, Shinjuku, Akihabara, Asakusa et Odaiba, avec un détour par l’hippodrome.',
    photos: [
      { nom: 'shibuya', r: 1.775, x: 0.5, titre: 'Carrefour de Shibuya', date: '4 août, 10 h 56' },
      { nom: 'akihabara', r: 1.775, x: 0.5, titre: 'Akihabara', date: '6 août, 14 h 27' },
      { nom: 'pagode', r: 1.088, x: 0.52, titre: 'Pagode de Sensō-ji', date: '6 août, 11 h 00' },
      { nom: 'kabukicho', r: 1.775, x: 0.62, titre: 'Kabukichō', date: '3 août, 19 h 40' },
      { nom: 'kanda', r: 1.775, x: 0.5, titre: 'Porte de Kanda Myōjin', date: '7 août, 18 h 28' },
      { nom: 'tours', r: 1.775, x: 0.58, titre: 'Odaiba', date: '7 août, 14 h 10' },
      { nom: 'etang', r: 1.775, x: 0.6, titre: 'Musée national de Tokyo', date: '5 août, 13 h 40' },
      { nom: 'yodobashi', r: 1.775, x: 0.5, titre: 'Yodobashi Camera', date: '6 août, 18 h 54' },
      { nom: 'hippodrome', r: 1.777, x: 0.42, titre: 'Hippodrome de Tokyo', date: '2 août, 11 h 38' },
    ],
  },
  {
    id: 'otsu', ville: 'Otsu', kanji: '大津', dates: '8 et 9 août',
    texte: 'Une ville au bord du lac Biwa, à côté de Kyoto. Le mont Fuji sur la route, puis le temple Mii-dera et les vieilles rues du centre.',
    photos: [
      { nom: 'fuji', r: 1.501, x: 0.5, titre: 'Mont Fuji', lieu: 'Sur la route d’Otsu', date: '8 août, 7 h 18' },
      { nom: 'kannondo', r: 1.777, x: 0.6, titre: 'Mii-dera', date: '8 août, 12 h 01' },
      { nom: 'miidera', r: 1.777, x: 0.55, titre: 'Pagode de Mii-dera', date: '8 août, 12 h 25' },
      { nom: 'torii', r: 1.777, x: 0.5, titre: 'Torii', date: '8 août, 12 h 47' },
      { nom: 'maisons', r: 1.777, x: 0.86, titre: 'Vieilles maisons', date: '8 août, 13 h 40' },
      { nom: 'gare', r: 1.777, x: 0.7, titre: 'Gare d’Otsu', date: '8 août, 13 h 49' },
      { nom: 'bassin', r: 1.777, x: 0.66, titre: 'Biwako Ryokusuitei', date: '8 août, 18 h 57' },
      { nom: 'biwa', r: 1.777, x: 0.52, titre: 'Lac Biwa', date: '9 août, 10 h 20' },
    ],
  },
  {
    id: 'kyoto', ville: 'Kyoto', kanji: '京都', dates: '9 au 11 août',
    texte: 'Trois jours entre les temples et les jardins. Kiyomizu-dera le premier après-midi, puis Fushimi Inari, le Ginkaku-ji et l’Eikan-dō le lendemain.',
    photos: [
      { nom: 'kiyomizu', r: 1.775, x: 0.72, titre: 'Kiyomizu-dera', date: '9 août, 13 h 19' },
      { nom: 'inari', r: 1.775, x: 0.5, titre: 'Fushimi Inari', date: '10 août, 10 h 16' },
      { nom: 'mousse', r: 1.775, x: 0.42, titre: 'Eikan-dō', date: '10 août, 14 h 29' },
      { nom: 'galerie', r: 1.775, x: 0.62, titre: 'Eikan-dō', date: '10 août, 14 h 51' },
      { nom: 'temple', r: 1.775, x: 0.45, titre: 'Ginkaku-ji', date: '10 août, 12 h 31' },
      { nom: 'jardin', r: 1.775, x: 0.6, titre: 'Pavillon', date: '11 août, 12 h 31' },
      { nom: 'rue', r: 0.563, x: 0.5, titre: 'Rue de Kyoto', date: '11 août, 17 h 39' },
      { nom: 'sushi', r: 0.563, x: 0.5, titre: 'Omakase', date: '11 août, 18 h 12' },
    ],
  },
  {
    id: 'osaka', ville: 'Osaka', kanji: '大阪', dates: '13 au 16 août',
    texte: 'Universal Studios Japan le premier jour, puis le temple Shitennō-ji, le château, et les rues de Dōtonbori à la nuit tombée.',
    photos: [
      { nom: 'chateau', r: 0.997, x: 0.5, titre: 'Château d’Osaka', date: '16 août, 14 h 46' },
      { nom: 'dotonbori', r: 0.563, x: 0.5, titre: 'Dōtonbori', date: '14 août, 21 h 50' },
      { nom: 'okonomiyaki', r: 0.563, x: 0.5, titre: 'Okonomiyaki', date: '14 août, 21 h 22' },
      { nom: 'shitennoji', r: 1.775, x: 0.5, titre: 'Shitennō-ji', date: '14 août, 14 h 15' },
      { nom: 'universal', r: 1.777, x: 0.55, titre: 'Universal Studios Japan', date: '13 août, 9 h 43' },
      { nom: 'gyukatsu', r: 1.777, x: 0.6, titre: 'Gyūkatsu', date: '16 août, 17 h 59' },
      { nom: 'lanternes', r: 1.775, x: 0.55, titre: 'Façade de restaurant', date: '15 août, 18 h 46' },
      { nom: 'onigiri', r: 1.777, x: 0.42, titre: 'Onigiri', date: '16 août, 11 h 47' },
    ],
  },
  {
    id: 'nara', ville: 'Nara', kanji: '奈良', dates: '15 août',
    texte: 'Les cerfs s’y promènent en liberté, dans le parc, devant les sanctuaires et jusqu’au milieu de la route.',
    photos: [
      { nom: 'todaiji', r: 1.777, x: 0.5, titre: 'Tōdai-ji', date: '15 août, 9 h 26' },
      { nom: 'cerfs', r: 1.777, x: 0.62, titre: 'Cerfs du parc', date: '15 août, 7 h 40' },
      { nom: 'route', r: 1.777, x: 0.76, titre: 'Cerfs au milieu de la route', date: '15 août, 7 h 41' },
      { nom: 'cerf', r: 1.775, x: 0.45, titre: 'Cerf', date: '15 août, 12 h 12' },
      { nom: 'faon', r: 1.775, x: 0.6, titre: 'Jeune cerf', date: '15 août, 12 h 34' },
    ],
  },
];
export const PHOTOS = './japon/';
