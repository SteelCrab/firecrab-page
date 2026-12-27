import { crab } from '../draw.mjs';
/** What walks on the upper line of the footer. The crab stands at the far end. */
export default function draw() {
  return `<div class="walk" aria-hidden="true"><i>${crab('foot')}</i></div>`;
}
