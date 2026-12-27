import { frame } from '../scene.mjs';
let app; // the scenes of the app and their words

export default {
  root: '#c9 .art',
  pausable: true,
  load: async () => {
    const mock = document.querySelector('.mock');
    app ??= await (await fetch(mock.dataset.scenes)).json();
    // Another tab starts from its beginning.
    mock.querySelector('.segs').onchange = () => {
      const { __scene: scene } = mock.parentElement;
      scene.finish();
      scene.play();
    };
  },
  build(m) {
    const { id } = m.one('.segs :checked'), picture = m.one(`[data-scene="${id}"]`);
    const scene = app.scenes.find(({ key }) => key === id);
    m.run(ms => picture.innerHTML = frame(scene, Math.min(ms / 1000, scene.length - .03), app.words), { dur: scene.length * 1000 });
  }
};
