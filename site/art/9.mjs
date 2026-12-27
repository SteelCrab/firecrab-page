import { frame } from '../scene.mjs';
export default function draw(w, {
  scenes,
  signs,
  sceneURL
}) {
  const labels = [w.alt[8], ...w.sceneAlt];
  const tabs = scenes.map(({
    key
  }, i) => `<input class="sr" id="${key}" type="radio" name="scene" ${i ? '' : 'checked'}>
     <label for="${key}">${w.cap9[i]}</label>`).join('');
  const pictures = scenes.map((scene, i) => `
    <div class="diagram" role="img" aria-label="${labels[i]}">
      <svg aria-hidden="true" viewBox="0 0 600 290" data-scene="${scene.key}">
        ${frame(scene, scene.length - .03, w.scene)}
      </svg>
    </div>`).join('');
  return `<div class="mock" data-scenes="${sceneURL}">
    <svg width="0" height="0" aria-hidden="true">${signs}</svg>
    ${pictures}
    <div class="segs">${tabs}</div>
  </div>`;
}
