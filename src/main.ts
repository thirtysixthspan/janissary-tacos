import './style.css'
import './special.css'
import { tacos } from './tacos.js'
import { drinks, desserts } from './refreshments.js'
import { reviewsSection, setupReviews } from './reviews.js'

function menuSection(title: string, serving: string, items: typeof tacos) {
  return `
    <section aria-label="${title}">
      <h2>${title}</h2>
      <p>Sample prices per ${serving}</p>
      <ul role="list">
        ${items.map(item => `
          <li>
            <img src="${item.image}" alt="${item.alt}" width="800" height="800">
            <div>
              <h3>${item.name}</h3>
              <p>${item.price}</p>
              <p class="ingredients">${item.alt}</p>
            </div>
          </li>
        `).join('')}
      </ul>
    </section>
  `
}

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
<header class="truck-banner">
  <div>
    <p>Taco Truck</p>
    <h1>JT's</h1>
    <address>1311 S. 1st St. Park<br>South Austin, Texas</address>
  </div>
  <img src="/tacos/al-pastor.webp" alt="">
</header>

<main>
  <section class="special" aria-labelledby="special-title">
    <div class="special-details">
      <h2 id="special-title">Today's Special</h2>
      <h3>El Luchador</h3>
      <p>Sample price $5.50</p>
      <p>Grilled steak, roasted poblano, queso fresco and salsa roja on a corn tortilla.</p>
    </div>
    <img class="special-photo" src="/special/el-luchador.webp" width="800" height="800"
      alt="Steak taco with roasted poblano, crumbled queso fresco and salsa roja">
    <div class="luchador">
      <img src="/special/wrestler.webp" width="800" height="800"
        alt="A masked luchador eagerly lifts a taco to his open mouth">
      <p lang="es-MX">¡Me late este taco!</p>
    </div>
  </section>
  ${menuSection('Tacos', 'taco', tacos)}
  ${menuSection('Drinks', 'drink', drinks)}
  ${menuSection('Desserts', 'serving', desserts)}
</main>

<section class="about" aria-labelledby="about-title">
  <h2 id="about-title">About JT's</h2>
  <div class="visit">
    <div>
      <img src="/jts-truck.webp" width="1200" height="800" loading="lazy"
        alt="JT's red and cream taco truck under the oak trees beside picnic tables">
      <h3>Sample hours</h3>
      <p>Tuesday–Sunday, 11 am–9 pm</p>
      <p>Monday closed</p>
      <h3>Sample payment methods</h3>
      <p>Cash and credit cards</p>
      <p>Check with JT's before ordering.</p>
    </div>
    <div>
      <img src="/park-map.png" width="1000" height="620" loading="lazy"
        alt="Map of JT's on South 1st Street between West Gibson and West Elizabeth">
      <h3>1311 S. 1st St. Park</h3>
      <address>1311 S. 1st St., Austin, TX 78704</address>
      <h3>At the park</h3>
      <p>Parking is available at the park.</p>
      <p>Enjoy your tacos at the shared outdoor tables.</p>
      <a href="https://www.google.com/maps/dir/?api=1&destination=30.2507445,-97.754281">Get directions</a>
    </div>
  </div>
</section>

${reviewsSection}
`

setupReviews(document.querySelector<HTMLElement>('.reviews')!)
