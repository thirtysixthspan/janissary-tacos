import './style.css'
import { tacos } from './tacos.js'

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
  <h2>Tacos</h2>
  <p>Sample prices per taco</p>
  <ul role="list">
    ${tacos.map(taco => `
      <li>
        <img src="${taco.image}" alt="${taco.alt}" width="800" height="800">
        <div>
          <h3>${taco.name}</h3>
          <p>${taco.price}</p>
          <p class="ingredients">${taco.alt}</p>
        </div>
      </li>
    `).join('')}
  </ul>
</main>
`
