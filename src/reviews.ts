import './reviews.css'

const reviews = [
  {
    name: 'Marisol',
    stars: 5,
    quote: 'I took the long way home for the al pastor. I live across the street.',
  },
  {
    name: 'Drew',
    stars: 5,
    quote: 'My band played three encores for a crowd of six. We came here and got a standing ovation from the shrimp.',
  },
  {
    name: 'June',
    stars: 5,
    quote: 'The bats get Congress Avenue. I get the corner table and a pair of carnitas. Everybody wins.',
  },
  {
    name: 'Frankie',
    stars: 4,
    quote: 'The birria was perfect. I lost a star trying to eat it in a white shirt.',
  },
  {
    name: 'Nico',
    stars: 5,
    quote: 'I brought my date a bouquet of tacos. We’re getting married in October.',
  },
  {
    name: 'Tess',
    stars: 5,
    quote: 'That mushroom and poblano taco made me put down my phone. I missed the whole sunset and I’d do it again.',
  },
  {
    name: 'Cal',
    stars: 5,
    quote: 'I come straight from Barton Springs. The potato and egg gets my toes warm again.',
  },
  {
    name: 'Rae',
    stars: 5,
    quote: 'My kid named her new goldfish Baja. We eat here a lot.',
  },
  {
    name: 'Lou',
    stars: 4,
    quote: 'Loved the steak. The grackle at the next table gave my last bite five stars.',
  },
  {
    name: 'Jo',
    stars: 5,
    quote: 'I traded my neighbor a jar of backyard honey for his spot in line. Best trade I ever made.',
  },
  {
    name: 'Sam',
    stars: 5,
    quote: 'The sweet potato taco is the only thing my dad and I agree on during football season.',
  },
  {
    name: 'Earl',
    stars: 1,
    quote: 'I can’t stop eating these tacos. They should be outlawed. Anyway, see y’all tomorrow.',
  },
]

export const reviewsSection = `
<section class="reviews" aria-labelledby="reviews-title">
  <h2 id="reviews-title">Reviews</h2>
  <p class="ratings">
    <strong>240 reviews</strong>
    <span>215 five-star</span>
    <span>24 four-star</span>
    <span>1 one-star</span>
  </p>
  <div class="carousel" role="group" aria-roledescription="carousel" aria-label="Sample reviews">
    <div class="review-controls">
      <h3>Sample reviews</h3>
      <span class="position" aria-live="polite" aria-atomic="true"></span>
      <button type="button" aria-label="Previous review">←</button>
      <button type="button" aria-label="Next review">→</button>
    </div>
    <div class="bubbles"></div>
  </div>
</section>
`

export function setupReviews(section: HTMLElement) {
  const bubbles = section.querySelector('.bubbles')!
  const position = section.querySelector('.position')!
  const [previous, next] = section.querySelectorAll('button')
  let current = 0

  function showReviews() {
    position.textContent = `${current + 1} of ${reviews.length}`
    bubbles.innerHTML = [0, 1, 2].map(offset => {
      const index = (current + offset) % reviews.length
      const review = reviews[index]
      return `
        <figure>
          <span class="stars" role="img" aria-label="${review.stars} out of 5 stars">
            ${'★'.repeat(review.stars)}${'☆'.repeat(5 - review.stars)}
          </span>
          <blockquote>${review.quote}</blockquote>
          <figcaption>${review.name}, Austin</figcaption>
        </figure>
      `
    }).join('')
  }

  previous.addEventListener('click', () => {
    current = (current + reviews.length - 1) % reviews.length
    showReviews()
  })
  next.addEventListener('click', () => {
    current = (current + 1) % reviews.length
    showReviews()
  })
  showReviews()
}
