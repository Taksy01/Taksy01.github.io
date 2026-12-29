// Le voyage : cinq étapes et leurs photos (public/japon/<nom>.webp, et <nom>-m.webp pour le paravent).
// r : largeur / hauteur de la petite image ; plis : le nombre de panneaux qu'elle occupe ; x : ce qu'on garde au centre quand le panneau est étroit.
export const ETAPES = [
  {
    id: 'tokyo', ville: 'Tokyo', kanji: '東京', dates: '2 au 7 août',
    texte: 'Six jours entre Shibuya, Shinjuku, Akihabara et Asakusa. Je suis revenu à Sensō-ji le lendemain soir, pour voir la pagode éclairée.',
    photos: [
      { nom: 'shibuya', r: 1.775, x: 0.5, titre: 'Le carrefour de Shibuya', date: '4 août, 10 h 56' },
      { nom: 'akihabara', r: 1.775, x: 0.5, titre: 'Akihabara', date: '6 août, 14 h 27' },
      { nom: 'pagode', r: 1.088, x: 0.52, titre: 'La pagode de Sensō-ji', date: '6 août, 11 h 00' },
      { nom: 'kabukicho', r: 1.775, x: 0.62, titre: 'Kabukichō, à Shinjuku', date: '3 août, 19 h 40' },
      { nom: 'kanda', r: 1.775, x: 0.5, titre: 'La porte de Kanda Myōjin', date: '7 août, 18 h 28' },
      { nom: 'tours', r: 1.775, x: 0.58, titre: 'Des tours, vues d’en bas', date: '7 août, 14 h 10' },
      { nom: 'etang', r: 1.775, x: 0.6, titre: 'Un étang, en pleine ville', date: '5 août, 13 h 40' },
      { nom: 'yodobashi', r: 1.775, x: 0.5, titre: 'Un magasin d’Akihabara, à la tombée du jour', date: '6 août, 18 h 54' },
      { nom: 'pagode-nuit', r: 0.563, x: 0.5, titre: 'La même pagode, le lendemain soir', date: '7 août, 19 h 49' },
    ],
  },
  {
    id: 'fuji', ville: 'Fuji', kanji: '富士', dates: '8 août',
    texte: 'Photographié depuis le Shinkansen, à 7 h 18, sur la route de Kyoto.',
    photos: [{ nom: 'fuji', r: 1.501, plis: 6, x: 0.5, titre: 'Le mont Fuji et ses rizières', date: '8 août, 7 h 18' }],
  },
  {
    id: 'kyoto', ville: 'Kyoto', kanji: '京都', dates: '9 au 11 août',
    texte: 'Trois jours entre les temples et les jardins. Kiyomizu-dera le premier après-midi, Fushimi Inari le lendemain matin.',
    photos: [
      { nom: 'kiyomizu', r: 1.775, x: 0.72, titre: 'La terrasse de Kiyomizu-dera', date: '9 août, 13 h 19' },
      { nom: 'inari', r: 1.775, x: 0.5, titre: 'Les torii de Fushimi Inari', date: '10 août, 10 h 16' },
      { nom: 'mousse', r: 1.775, x: 0.42, titre: 'Un jardin de mousse', date: '10 août, 14 h 29' },
      { nom: 'galerie', r: 1.775, x: 0.62, titre: 'Les galeries couvertes d’un temple', date: '10 août, 14 h 51' },
      { nom: 'temple', r: 1.775, x: 0.45, titre: 'La cour d’un temple', date: '10 août, 12 h 31' },
      { nom: 'jardin', r: 1.775, x: 0.6, titre: 'Un pavillon au bord de l’eau', date: '11 août, 12 h 31' },
    ],
  },
  {
    id: 'osaka', ville: 'Osaka', kanji: '大阪', dates: '14 et 15 août',
    texte: 'Le temple Shitennō-ji en début d’après-midi, puis les rues de Dōtonbori à la nuit tombée.',
    photos: [
      { nom: 'shitennoji', r: 1.775, plis: 2, x: 0.5, titre: 'Shitennō-ji', date: '14 août, 14 h 15' },
      { nom: 'dotonbori', r: 0.563, plis: 2, x: 0.5, titre: 'Dōtonbori, le soir', date: '14 août, 21 h 50' },
      { nom: 'lanternes', r: 1.775, plis: 2, x: 0.55, titre: 'La façade d’un restaurant', date: '15 août, 18 h 46' },
    ],
  },
  {
    id: 'nara', ville: 'Nara', kanji: '奈良', dates: '15 août',
    texte: 'Les cerfs s’y promènent en liberté, dans le parc et jusque devant les sanctuaires.',
    photos: [
      { nom: 'cerf', r: 1.775, plis: 3, x: 0.45, titre: 'Un cerf, à l’ombre', date: '15 août, 12 h 12' },
      { nom: 'faon', r: 1.775, plis: 3, x: 0.6, titre: 'Un jeune cerf devant un torii', date: '15 août, 12 h 34' },
    ],
  },
];
export const PHOTOS = './japon/';
