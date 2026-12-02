const gestures = [
  ['closer', 'Сядь ближче', 'closer-linen'],
  ['hand', 'Дай руку', 'hand-brunette'],
  ['hug', 'Обійми', 'new-embrace'],
  ['silence', 'Просто мовчи поруч', 'quiet-brunette'],
  ['space', 'Побудь поруч без дотику', 'stargazing']
];

export function createPresenceScene(React, { jsx, jsxs }) {
  return function PresenceScene({ onBack, onSea }) {
    const [gesture, setGesture] = React.useState('');
    const [sound, setSound] = React.useState(false);
    const audio = React.useRef(null);
    const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clip = gestures.find(([key]) => key === gesture)?.[2] || 'together';
    const asset = name => new URL(name, import.meta.url).href;

    async function toggleSound() {
      const player = audio.current;
      if (!player) return;
      if (!player.paused) {
        player.pause();
        return;
      }
      try { await player.play(); } catch { setSound(false); }
    }

    return jsxs('main', {
      className: 'tea-presence',
      children: [
        jsxs('div', {
          className: 'tea-presence-frame',
          children: [
            jsx('img', {
              src: asset(clip + '.webp'),
              alt: 'Брат і Дівчинка-веселка біля нічного моря'
            }),
            motion && jsx('video', {
              src: asset(clip + '.mp4'), autoPlay: true, muted: true,
              playsInline: true, loop: true, preload: 'auto', 'aria-hidden': true
            }, clip),
            jsx('h1', { children: 'Я тут' })
          ]
        }),
        jsx('audio', {
          ref: audio, src: asset('../sounds/sea-scene.mp3'), loop: true, preload: 'none',
          onPlay: () => setSound(true), onPause: () => setSound(false)
        }),
        jsx('div', {
          className: 'tea-presence-gestures',
          'aria-label': 'Побути поруч',
          children: gestures.map(([key, label]) => jsx('button', {
            type: 'button', 'aria-pressed': gesture === key,
            onClick: () => setGesture(key), children: label
          }, key))
        }),
        jsxs('div', {
          className: 'tea-presence-navigation',
          children: [
            jsx('button', { type: 'button', onClick: toggleSound, 'aria-pressed': sound, children: sound ? 'Вимкнути шум моря' : 'Увімкнути шум моря' }),
            jsx('button', { type: 'button', onClick: onSea, children: 'Побути біля моря' }),
            jsx('button', { type: 'button', onClick: onBack, children: 'До стабілізатора' })
          ]
        })
      ]
    });
  };
}
