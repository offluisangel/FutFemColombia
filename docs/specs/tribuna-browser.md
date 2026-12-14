# Tribuna browser checks

Run the site with `pnpm dev` and open `http://localhost:3000` (the development server checks the origin). Use 320, 375, 390, 768 and 1366 CSS pixels.

- On `/`, select Goleadoras, Calendario and Resumen. Check that the selected section is visible and the calendar filters remain reachable. With upcoming games the lead action opens Próximos. With no upcoming games and completed results it opens the full calendar; the summary shows up to four recent scores. With a finished final the banner reads “Temporada finalizada” and the year.
- Follow a crest to a club. Verify the crest, statistics, results and calendar subscription. Check that the first panel clears the fixed header even when its title wraps.
- On `/cuadrangulares`, open and close each group's matches. Check that the other group's expanded state is unchanged.
- On an unknown route check “Fuera de juego” and follow “Volver al inicio”.
- Across all routes check `document.documentElement.scrollWidth === document.documentElement.clientWidth`. On the three league screens verify that shields move on desktop without hover and remain links. At 390px, at the top of each page, check the inherited carousel title color:

```js
const title = [...document.querySelectorAll('header span')].find(
  el => el.textContent.trim() === 'Liga Femenina' && el.getClientRects().length
);
if (!title || getComputedStyle(title).color !== 'rgb(253, 236, 250)') {
  throw new Error('Mobile carousel title changed');
}
```
