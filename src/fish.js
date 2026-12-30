// The Fishlist mascot. Tail, fin and eyelids are separate layers, so CSS can move them. It moves for a few seconds when it comes into view, then rests.
import F from './content/fish.js';
export function fish(pose, { w = 160, cls = '', eager = false } = {}) {
  const f = F[pose], h = Math.round(w * f.h / f.w), im = (l, at) => `<img class="f-${l}" src="/img/fish/${pose}-${l}.webp" width="${w}" height="${h}" alt=""${eager ? '' : ' loading="lazy"'}${at ? ` style="transform-origin:${at[0]}% ${at[1]}%"` : ''}>`;
  return `<span class="fi fi-${pose} ${cls}" aria-hidden="true" style="width:${w}px;aspect-ratio:${f.w}/${f.h}"><span>${im('tail', f.tail)}${im('body')}${f.eyes.map(([x, y, a, b, c]) => `<i style="left:${x}%;top:${y}%;width:${a}%;height:${b}%;background:${c}"></i>`).join('')}${f.arm ? im('arm', f.arm) : ''}</span></span>`;
}
