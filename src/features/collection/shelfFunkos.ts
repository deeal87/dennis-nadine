/**
 * Funko Pops recognised from our shelf photos (December 2026). Imported once
 * into the collection; entries marked "check" could not be read for sure and
 * say so in their notes – just edit or delete them in the app.
 */
export interface ShelfFunko {
  name: string;
  series: string;
  number?: string;
  check?: boolean;
}

export const SHELF_FUNKOS: readonly ShelfFunko[] = [
  // Star Wars
  { name: 'Tech', series: 'Star Wars: The Bad Batch', number: '445' },
  { name: 'Crosshair', series: 'Star Wars: The Bad Batch', number: '444' },
  { name: 'Rey Skywalker (Japan-Look)', series: 'Star Wars', number: '774', check: true },
  { name: 'The Child mit Kontrollknopf', series: 'Star Wars: The Mandalorian' },
  { name: 'The Child mit Tasse', series: 'Star Wars: The Mandalorian', number: '378' },
  { name: 'The Child', series: 'Star Wars: The Mandalorian' },
  { name: 'The Child (zweites Exemplar)', series: 'Star Wars: The Mandalorian' },
  { name: 'Grogu als Schneemann', series: 'Star Wars: The Mandalorian', check: true },
  { name: 'Grogu mit Plätzchen', series: 'Star Wars: The Mandalorian', check: true },
  { name: 'Grogu with Cookies (Valentinstag, pink)', series: 'Star Wars: The Mandalorian', number: '493' },
  { name: 'The Mandalorian mit Grogu (Valentinstag)', series: 'Star Wars: The Mandalorian' },
  { name: 'The Mandalorian mit Liebesbrief (Valentinstag)', series: 'Star Wars: The Mandalorian' },
  { name: 'Grogu (Mystery Mini)', series: 'Star Wars: The Mandalorian' },
  { name: 'The Mandalorian & Grogu (Pop! Moment)', series: 'Star Wars: The Mandalorian', check: true },
  { name: 'Han Solo mit Fliegerbrille', series: 'Star Wars: Solo' },
  { name: 'Poe Dameron', series: 'Star Wars: Die letzten Jedi' },
  // Anime
  { name: 'Pain', series: 'Naruto Shippuden', number: '934' },
  { name: 'Trafalgar Law (Mini)', series: 'One Piece' },
  { name: 'Tanjiro Kamado', series: 'Demon Slayer', number: '867' },
  { name: 'Tanjiro Kamado (kniend)', series: 'Demon Slayer', check: true },
  { name: 'Kyojuro Rengoku', series: 'Demon Slayer' },
  { name: 'Kanao Tsuyuri', series: 'Demon Slayer' },
  { name: 'Mitsuri Kanroji', series: 'Demon Slayer' },
  { name: 'Kagaya Ubuyashiki', series: 'Demon Slayer' },
  { name: 'Rui', series: 'Demon Slayer', check: true },
  { name: 'Makomo', series: 'Demon Slayer' },
  { name: 'Sabito', series: 'Demon Slayer', check: true },
  { name: 'Muichiro Tokito', series: 'Demon Slayer', check: true },
  { name: 'Tanjiro & Nezuko (Pop! Moment)', series: 'Demon Slayer' },
  { name: 'Figur mit weißen, rot gestreiften Haaren', series: 'Anime', check: true },
  { name: 'Son Goku', series: 'Dragon Ball Z', number: '247' },
  { name: 'Super Saiyan Goku', series: 'Dragon Ball Z' },
  { name: 'Piccolo', series: 'Dragon Ball Z' },
  { name: 'Eren Jaeger', series: 'Attack on Titan', number: '1165' },
  { name: 'Mikasa Ackermann', series: 'Attack on Titan' },
  { name: 'Historia Reiss', series: 'Attack on Titan', check: true },
  { name: 'Hange Zoë', series: 'Attack on Titan' },
  { name: 'Levi Ackerman', series: 'Attack on Titan' },
  { name: 'Kenny Ackerman', series: 'Attack on Titan', check: true },
  { name: 'Ymir', series: 'Attack on Titan' },
  { name: 'Bertholdt Hoover', series: 'Attack on Titan' },
  { name: 'Jaw Titan', series: 'Attack on Titan', number: '1168', check: true },
  { name: "Ymir's Titan", series: 'Attack on Titan' },
  { name: 'Warhammer Titan', series: 'Attack on Titan' },
  { name: 'Female Titan', series: 'Attack on Titan' },
  { name: 'Attack Titan (groß, transparent blau)', series: 'Attack on Titan', check: true },
  { name: 'Eren Jaeger (transparent blau)', series: 'Attack on Titan', check: true },
  // Marvel
  { name: 'Groot als Hulk', series: 'Marvel: We Are Groot', number: '1397' },
  { name: 'Groot als Loki', series: 'Marvel: We Are Groot' },
  { name: 'Groot als Iron Man', series: 'Marvel: We Are Groot' },
  { name: 'Groot als Captain America', series: 'Marvel: We Are Groot' },
  { name: 'Groot als Scarlet Witch', series: 'Marvel: We Are Groot' },
  { name: 'Groot mit Auge', series: 'Marvel: Guardians of the Galaxy', check: true },
  { name: 'Dancing Groot', series: 'Marvel: Guardians of the Galaxy' },
  { name: 'Groot', series: 'Marvel: Guardians of the Galaxy' },
  { name: 'Groot mit Lichterkette (Holiday)', series: 'Marvel' },
  // Witcher
  { name: 'Geralt', series: 'The Witcher (Netflix)', number: '1192' },
  { name: 'Yennefer', series: 'The Witcher (Netflix)' },
  { name: 'Ciri', series: 'The Witcher (Netflix)' },
  { name: 'Jaskier', series: 'The Witcher (Netflix)' },
  { name: 'Leshen', series: 'The Witcher 3', number: '297' },
  { name: 'Geralt (Pop! Cover)', series: 'The Witcher 3: Wild Hunt', number: '02' },
  // Sonstiges
  { name: 'Belle (Pop! Cover)', series: 'Disney: Die Schöne und das Biest', number: '01' },
  { name: 'Evoli', series: 'Pokémon', number: '577' },
  { name: 'Rick Sanchez', series: 'Rick and Morty' },
  { name: 'Mini Puft (On Fire)', series: 'Ghostbusters: Legacy', number: '936' },
  { name: 'Mini Puft mit Cocktailschirm', series: 'Ghostbusters: Legacy', number: '934' },
  { name: 'Mini Puft in der Cappuccino-Tasse', series: 'Ghostbusters: Legacy' },
  { name: 'Captain Spaulding', series: 'Haus der 1000 Leichen' },
  { name: 'Valak', series: 'The Nun', check: true },
  { name: 'Annabelle im Schaukelstuhl', series: 'Annabelle', check: true },
  { name: 'Figur mit Pastell-Haaren und Brille', series: 'Pop! Movies', check: true },
];
