// Album zagrody: wstążki za to, co i tak robi się z kózkami. Z nich rośnie tytuł zagrody.
const l = k => S => S.licz?.[k] || 0;
export const ALBUM = [
  ['pet', 'Czułe ręce', 'Głaszcz kózki', [15, 80, 250], l('pet')], ['daisy', 'Łowca stokrotek', 'Zbieraj stokrotki w zagrodzie', [30, 150, 500], l('daisy')],
  ['karm', 'Pełne brzuszki', 'Dokładaj siana i karmy', [5, 30, 100], S => l('hay')(S) + l('koryto')(S)], ['brush', 'Salon piękności', 'Czesz kózki do czysta', [3, 20, 70], l('brush')],
  ['run', 'Wiatr w kopytkach', 'Najlepszy bieg po łące', [20, 45, 80], S => S.best || 0], ['sad', 'Pełen koszyk', 'Łap owoce w sadzie', [20, 120, 400], l('sad')],
  ['skok', 'Zioła znad strumyka', 'Zbieraj zioła na kamieniach', [10, 60, 200], l('skok')], ['ser', 'Mistrz serów', 'Rób sery w serowarni', [1, 10, 40], l('ser')],
  ['ogrod', 'Zielone kopytko', 'Zbieraj plony z ogródka', [8, 60, 250], l('ogrod')], ['zloto', 'Złota kózka', 'Wygrywaj zawody', [1, 5, 15], S => S.zaw?.m?.[0] || 0],
  ['sasiad', 'Dobry sąsiad', 'Pomagaj sąsiadom', [3, 20, 70], l('sasiad')], ['stado', 'Wesołe stado', 'Miej coraz więcej kózek', [2, 5, 10], S => S.goats.length],
  ['deko', 'Oko do detali', 'Ozdabiaj zagrodę', [5, 12, 25], S => S.decor.length], ['yard', 'Szerokie pole', 'Powiększaj zagrodę', [1, 3, 5], S => S.yard | 0],
  ['mlyn', 'Odbudowany wiatrak', 'Kończ etapy budowy', [1, 3, 6], S => S.mlyn?.e || 0], ['dni', 'Razem na zawsze', 'Dni spędzone z kózkami', [7, 30, 100], S => S.day],
];
export const NAGRODA = [15, 40, 100];
export const TYTUL = [[0, 'Mała zagroda'], [6, 'Przytulna zagroda'], [14, 'Znana zagroda'], [24, 'Sławna zagroda'], [36, 'Perła okolicy'], [48, 'Legendarne Kózkowo']];
export const wstazki = S => Object.values(S.album || {}).reduce((a, b) => a + b, 0);
export const tytul = S => { const n = wstazki(S); return TYTUL.filter(t => t[0] <= n).pop()[1]; };
export const doOdbioru = S => ALBUM.filter(a => { const n = S.album?.[a[0]] || 0; return n < 3 && a[4](S) >= a[3][n]; }).map(a => a[0]);
