/* VeloFleet - Vector SVG Icons & Vehicle Illustrations (100% offline, zero emojis) */
(function (global) {
  'use strict';
  const VF = (global.VF = global.VF || {});

  const ICONS = {
    car: '<path d="M5 17h14v-5l-2-5H7l-2 5v5z"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/><path d="M5 12h14"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v6.5M4.5 16l5.5-3M19.5 16l-5.5-3"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
    parking: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>',
    chart: '<path d="M3 3v18h18"/><rect x="7" y="10" width="3" height="7"/><rect x="12" y="6" width="3" height="11"/><rect x="17" y="13" width="3" height="4"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.2"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/>',
    refresh: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    bolt: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
    fuel: '<path d="M3 22V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v17M3 22h12M15 9h2a2 2 0 0 1 2 2v5a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V9.83a2 2 0 0 0-.59-1.42L19 5M7 7h4v5H7z"/>',
    receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z"/><path d="M8 7h8M8 11h8M8 15h5"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'
  };

  VF.icon = function (name, size) {
    const s = size || 18;
    const body = ICONS[name] || ICONS.car;
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  };

  VF.carIllustration = function (style, fuel, accentHex) {
    const bodyColor = accentHex || (fuel === 'Điện' ? '#2563EB' : '#334155');
    const softTint = fuel === 'Điện' ? '#DBEAFE' : '#E2E8F0';
    const shapes = {
      sedan: `
        <path d="M36 96 L56 64 Q64 56 80 56 L154 56 Q170 56 184 68 L216 84 Q236 88 242 98 L244 114 Q244 120 236 120 L214 120 A20 20 0 0 0 174 120 L102 120 A20 20 0 0 0 62 120 L40 120 Q32 120 32 112 L34 102 Z" fill="${bodyColor}"/>
        <path d="M68 64 L112 64 L112 88 L56 88 Z" fill="#F8FAFC" opacity="0.92"/>
        <path d="M120 64 L154 64 Q165 64 176 74 L186 88 L120 88 Z" fill="#F8FAFC" opacity="0.92"/>
      `,
      suv: `
        <path d="M34 100 L44 56 Q48 48 64 48 L166 48 Q182 48 194 64 L214 78 Q236 82 242 96 L244 116 Q244 122 236 122 L214 122 A21 21 0 0 0 172 122 L104 122 A21 21 0 0 0 62 122 L40 122 Q32 122 32 114 Z" fill="${bodyColor}"/>
        <path d="M56 56 L108 56 L108 84 L48 84 Z" fill="#F8FAFC" opacity="0.92"/>
        <path d="M116 56 L166 56 Q176 56 184 68 L192 84 L116 84 Z" fill="#F8FAFC" opacity="0.92"/>
      `,
      mpv: `
        <path d="M32 104 L38 52 Q42 44 58 44 L176 44 Q190 44 202 62 L222 80 Q240 84 244 98 L244 116 Q244 122 236 122 L214 122 A21 21 0 0 0 172 122 L104 122 A21 21 0 0 0 62 122 L40 122 Q32 122 32 114 Z" fill="${bodyColor}"/>
        <path d="M48 52 L92 52 L92 84 L44 84 Z" fill="#F8FAFC" opacity="0.92"/>
        <path d="M100 52 L144 52 L144 84 L100 84 Z" fill="#F8FAFC" opacity="0.92"/>
        <path d="M152 52 L178 52 Q186 52 194 66 L202 84 L152 84 Z" fill="#F8FAFC" opacity="0.92"/>
      `,
      ev: `
        <path d="M40 98 L62 62 Q72 52 92 52 L158 52 Q176 52 192 68 L220 84 Q238 88 242 100 L242 114 Q242 120 234 120 L212 120 A20 20 0 0 0 172 120 L104 120 A20 20 0 0 0 64 120 L46 120 Q38 120 38 112 Z" fill="${bodyColor}"/>
        <path d="M74 60 L118 60 L118 86 L60 86 Z" fill="#EFF6FF" opacity="0.95"/>
        <path d="M126 60 L158 60 Q170 60 182 72 L192 86 L126 86 Z" fill="#EFF6FF" opacity="0.95"/>
      `
    };
    const carBody = shapes[style] || shapes.sedan;
    return `
      <svg viewBox="0 0 280 150" class="car-svg" role="img" aria-label="Minh họa ô tô">
        <rect x="0" y="0" width="280" height="150" rx="8" fill="#F8FAFC"/>
        <ellipse cx="140" cy="128" rx="108" ry="8" fill="${softTint}"/>
        ${carBody}
        <circle cx="82" cy="120" r="16" fill="#0F172A"/>
        <circle cx="82" cy="120" r="8" fill="#CBD5E1"/>
        <circle cx="194" cy="120" r="16" fill="#0F172A"/>
        <circle cx="194" cy="120" r="8" fill="#CBD5E1"/>
        <rect x="228" y="96" width="12" height="6" rx="3" fill="#FEF08A"/>
        <rect x="34" y="98" width="8" height="6" rx="2" fill="#FCA5A5"/>
      </svg>
    `;
  };
})(window);
