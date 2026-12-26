import './style.css'
import './special.css'
import { special, tacos } from './tacos.js'
import { drinks, desserts } from './refreshments.js'
import { reviewsSection, setupReviews } from './reviews.js'
import { cartSection } from './cart-dialog.js'
import { setupCart } from './cart-setup.js'

function quantityControl(item: { id: string; name: string }) {
  return `
    <div class="quantity-control" data-item-id="${item.id}">
      <button type="button" class="quantity-decrease" aria-label="Decrease ${item.name} quantity" disabled>−</button>
      <span class="quantity-count" aria-live="polite" aria-atomic="true">0</span>
      <button type="button" class="quantity-increase" aria-label="Increase ${item.name} quantity">+</button>
    </div>
  `
}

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
              ${quantityControl(item)}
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

<section class="special" aria-labelledby="special-title">
  <img class="special-taco" src="/suplex.webp" width="800" height="800"
    alt="Smoked brisket taco with red and green salsa, queso fresco and cilantro">
  <div>
    <h2 id="special-title">Today's Special</h2>
    <h3>${special.name}</h3>
    <p>${special.price} per taco</p>
    <p>Smoked brisket, salsa roja, queso fresco, salsa verde and cilantro on a toasted corn tortilla.</p>
    ${quantityControl(special)}
  </div>
  <div class="luchador">
    <p lang="es">¡Está de rechupete!</p>
    <img src="/luchador.webp" width="800" height="800"
      alt="A grinning lucha libre wrestler in a red mask raises a fist and holds a taco ready to bite">
  </div>
</section>

<main>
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
${cartSection}
`

setupReviews(document.querySelector<HTMLElement>('.reviews')!)
setupCart(document.querySelector<HTMLElement>('#app')!, special, tacos, drinks, desserts)
