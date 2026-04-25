// Preset metal art elements for the element library
// Supports both inline SVG strings and PNG image URLs

export interface PresetElement {
  id: string;
  name: string;
  nameCn: string;
  category: string;
  type: 'svg' | 'png';
  /** Inline SVG string — required when type is 'svg' */
  svg?: string;
  /** URL or path to an image file — required when type is 'png' */
  imageUrl?: string;
  /** Optional thumbnail URL for sidebar preview (PNG elements). Falls back to imageUrl. */
  thumbnailUrl?: string;
  /** Filled SVG used as clipPath when this border element is set as canvas mask */
  clipSvg?: string;
  /** URL to an SVG file — optional alternative to inline svg string */
  svgUrl?: string;
}

export const presetElements: PresetElement[] = [
  {
    id: 'eagle',
    name: 'Eagle',
    nameCn: '雄鹰',
    category: 'animals',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <path d="M100 20 L60 60 L20 80 L10 90 L30 85 L50 80 L40 100 L30 130 L50 110 L60 120 L55 150 L70 130 L80 140 L75 170 L90 150 L100 160 L110 150 L125 170 L120 140 L130 130 L145 150 L140 120 L150 110 L170 130 L160 100 L150 80 L170 85 L190 90 L180 80 L140 60 Z"/>
        <path d="M95 55 Q100 45 105 55 Q100 50 95 55Z"/>
        <circle cx="92" cy="52" r="3"/>
      </g>
    </svg>`
  },
  {
    id: 'wolf',
    name: 'Wolf',
    nameCn: '苍狼',
    category: 'animals',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <path d="M70 30 L60 70 L40 80 L30 100 L35 120 L40 140 L35 170 L50 160 L60 170 L70 155 L80 165 L85 145 L95 160 L100 130 L105 160 L115 145 L120 165 L130 155 L140 170 L150 160 L165 170 L160 140 L165 120 L170 100 L160 80 L140 70 L130 30 L120 60 L110 50 L100 70 L90 50 L80 60 Z"/>
        <circle cx="80" cy="70" r="4" fill="var(--bg-primary, #f8f9fa)"/>
        <circle cx="120" cy="70" r="4" fill="var(--bg-primary, #f8f9fa)"/>
        <path d="M90 90 Q100 100 110 90 Q100 95 90 90Z" fill="var(--bg-primary, #f8f9fa)"/>
      </g>
    </svg>`
  },
  {
    id: 'compass',
    name: 'Compass Rose',
    nameCn: '罗盘',
    category: 'symbols',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <circle cx="100" cy="100" r="90" fill="none" stroke="currentColor" stroke-width="3"/>
        <circle cx="100" cy="100" r="80" fill="none" stroke="currentColor" stroke-width="1.5"/>
        <polygon points="100,15 108,85 100,75 92,85"/>
        <polygon points="100,185 108,115 100,125 92,115"/>
        <polygon points="15,100 85,92 75,100 85,108"/>
        <polygon points="185,100 115,92 125,100 115,108"/>
        <polygon points="100,30 104,90 100,82 96,90" transform="rotate(45 100 100)" opacity="0.6"/>
        <polygon points="100,30 104,90 100,82 96,90" transform="rotate(135 100 100)" opacity="0.6"/>
        <polygon points="100,30 104,90 100,82 96,90" transform="rotate(225 100 100)" opacity="0.6"/>
        <polygon points="100,30 104,90 100,82 96,90" transform="rotate(315 100 100)" opacity="0.6"/>
        <circle cx="100" cy="100" r="8" fill="none" stroke="currentColor" stroke-width="2"/>
        <circle cx="100" cy="100" r="3"/>
        <text x="100" y="14" text-anchor="middle" font-size="12" font-weight="bold" fill="currentColor">N</text>
        <text x="100" y="198" text-anchor="middle" font-size="12" font-weight="bold" fill="currentColor">S</text>
        <text x="194" y="104" text-anchor="middle" font-size="12" font-weight="bold" fill="currentColor">E</text>
        <text x="8" y="104" text-anchor="middle" font-size="12" font-weight="bold" fill="currentColor">W</text>
      </g>
    </svg>`
  },
  {
    id: 'mountains',
    name: 'Mountains',
    nameCn: '山峦',
    category: 'nature',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <path d="M0 180 L40 80 L55 110 L75 60 L95 110 L100 95 L120 40 L140 95 L145 110 L165 70 L185 120 L200 80 L200 180 Z"/>
        <circle cx="160" cy="40" r="15" opacity="0.8"/>
        <path d="M20 170 Q40 160 60 170 Q80 175 100 170 Q120 165 140 170 Q160 175 180 170" fill="none" stroke="var(--bg-primary, #f8f9fa)" stroke-width="2" opacity="0.3"/>
        <path d="M120 40 L130 60 L125 55 L135 75 L120 65 L140 95" fill="none" stroke="var(--bg-primary, #f8f9fa)" stroke-width="1.5" opacity="0.2"/>
      </g>
    </svg>`
  },
  {
    id: 'deer',
    name: 'Deer',
    nameCn: '鹿',
    category: 'animals',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <path d="M60 20 L55 40 L45 35 L50 50 L40 45 L48 60 L55 55 L58 65 L65 60 L70 70 L75 60 L80 55 L85 65 L90 55 L95 60 L105 50 L110 55 L115 45 L108 50 L105 40 L100 30 L95 45 L90 38 L85 50 L80 45 L75 55 L70 50 L65 55 L60 40 Z"/>
        <ellipse cx="80" cy="95" rx="25" ry="30"/>
        <ellipse cx="80" cy="130" rx="20" ry="25"/>
        <rect x="62" y="148" width="8" height="35" rx="3"/>
        <rect x="78" y="148" width="8" height="35" rx="3"/>
        <rect x="88" y="145" width="8" height="38" rx="3"/>
        <rect x="72" y="145" width="8" height="38" rx="3"/>
        <path d="M68 75 Q80 65 92 75 Q80 80 68 75Z"/>
        <circle cx="72" cy="78" r="2.5" fill="var(--bg-primary, #f8f9fa)"/>
        <circle cx="88" cy="78" r="2.5" fill="var(--bg-primary, #f8f9fa)"/>
      </g>
    </svg>`
  },
  {
    id: 'tree-of-life',
    name: 'Tree of Life',
    nameCn: '生命之树',
    category: 'nature',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <circle cx="100" cy="100" r="90" fill="none" stroke="currentColor" stroke-width="3"/>
        <path d="M100 180 L100 110 Q80 90 60 70 Q50 55 55 45 Q60 35 75 40 Q85 45 90 55 L100 75 L110 55 Q115 45 125 40 Q140 35 145 45 Q150 55 140 70 Q120 90 100 110" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
        <path d="M85 100 Q70 85 55 80 Q45 78 50 68" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
        <path d="M115 100 Q130 85 145 80 Q155 78 150 68" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
        <path d="M100 150 Q85 145 70 150 Q55 156 45 150" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M100 150 Q115 145 130 150 Q145 156 155 150" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M100 165 Q80 162 65 168 Q50 175 40 170" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        <path d="M100 165 Q120 162 135 168 Q150 175 160 170" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </g>
    </svg>`
  },
  {
    id: 'sun',
    name: 'Sun',
    nameCn: '太阳',
    category: 'symbols',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <circle cx="100" cy="100" r="35"/>
        <circle cx="100" cy="100" r="30" fill="var(--bg-primary, #f8f9fa)"/>
        <circle cx="100" cy="100" r="25"/>
        ${Array.from({ length: 16 }, (_, i) => {
      const angle = (i * 22.5) * Math.PI / 180;
      const x1 = 100 + Math.cos(angle) * 45;
      const y1 = 100 + Math.sin(angle) * 45;
      const x2 = 100 + Math.cos(angle) * (i % 2 === 0 ? 85 : 65);
      const y2 = 100 + Math.sin(angle) * (i % 2 === 0 ? 85 : 65);
      const w = i % 2 === 0 ? 4 : 2;
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round"/>`;
    }).join('\n        ')}
      </g>
    </svg>`
  },
  {
    id: 'horse',
    name: 'Horse',
    nameCn: '骏马',
    category: 'animals',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <path d="M150 40 Q145 30 140 25 L135 30 Q130 20 125 25 L128 35 Q120 30 115 40 L100 55 Q90 60 85 70 L80 80 Q75 85 70 95 L65 110 L60 130 L55 150 L50 170 L55 175 L65 175 L68 165 L72 140 Q78 135 82 130 L85 140 L82 165 L80 175 L85 180 L95 180 L98 170 L100 145 L105 130 Q112 135 118 140 L122 165 L120 175 L125 180 L135 180 L138 170 L135 145 L140 135 Q145 140 148 155 L150 175 L155 180 L165 180 L162 165 L155 140 L150 120 Q155 100 150 85 L145 75 Q150 65 155 55 Z"/>
        <circle cx="143" cy="42" r="3" fill="var(--bg-primary, #f8f9fa)"/>
        <path d="M155 35 Q160 30 165 32 Q162 38 155 40Z"/>
      </g>
    </svg>`
  },
  {
    id: 'star',
    name: 'Star',
    nameCn: '星星',
    category: 'symbols',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <polygon points="100,10 120,70 185,75 135,115 150,180 100,145 50,180 65,115 15,75 80,70"/>
        <polygon points="100,35 112,75 155,78 122,105 132,150 100,128 68,150 78,105 45,78 88,75" fill="var(--bg-primary, #f8f9fa)"/>
        <polygon points="100,50 108,78 135,80 114,98 120,128 100,112 80,128 86,98 65,80 92,78"/>
      </g>
    </svg>`
  },
  {
    id: 'flower',
    name: 'Mandala Flower',
    nameCn: '曼陀罗花',
    category: 'nature',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <circle cx="100" cy="100" r="90" fill="none" stroke="currentColor" stroke-width="2"/>
        <circle cx="100" cy="100" r="75" fill="none" stroke="currentColor" stroke-width="1.5"/>
        ${Array.from({ length: 8 }, (_, i) => {
      const angle = i * 45;
      return `<ellipse cx="100" cy="55" rx="18" ry="35" transform="rotate(${angle} 100 100)" fill="none" stroke="currentColor" stroke-width="2"/>`;
    }).join('\n        ')}
        ${Array.from({ length: 8 }, (_, i) => {
      const angle = i * 45 + 22.5;
      return `<ellipse cx="100" cy="65" rx="12" ry="25" transform="rotate(${angle} 100 100)" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
    }).join('\n        ')}
        <circle cx="100" cy="100" r="15"/>
        <circle cx="100" cy="100" r="10" fill="var(--bg-primary, #f8f9fa)"/>
        <circle cx="100" cy="100" r="5"/>
      </g>
    </svg>`
  },
  {
    id: 'dragon',
    name: 'Dragon',
    nameCn: '龙',
    category: 'mythical',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <path d="M40 60 Q35 50 40 40 L50 35 Q55 30 60 35 L65 40 Q70 35 75 40 L70 50 Q80 45 85 55 L80 65 Q90 60 95 70 L85 80 Q95 85 100 95 Q105 85 110 80 L120 85 Q130 75 140 80 Q145 90 140 100 Q150 105 155 115 Q160 125 155 135 Q148 140 145 145 L150 155 Q148 165 140 170 L130 165 Q120 170 110 165 L100 170 Q90 175 80 170 L70 180 Q60 185 55 175 L60 165 Q50 160 45 150 L40 155 Q35 145 40 135 Q45 125 50 120 L45 110 Q40 100 45 90 L40 80 Q35 70 40 60Z"/>
        <circle cx="62" cy="48" r="3" fill="var(--bg-primary, #f8f9fa)"/>
        <path d="M50 55 Q55 60 60 55" fill="none" stroke="var(--bg-primary, #f8f9fa)" stroke-width="2"/>
        <path d="M120 110 Q130 120 125 130 Q120 135 115 130 Q110 125 115 115Z" fill="var(--bg-primary, #f8f9fa)" opacity="0.3"/>
        <path d="M90 130 Q100 140 95 150 Q90 155 85 150 Q80 145 85 135Z" fill="var(--bg-primary, #f8f9fa)" opacity="0.3"/>
      </g>
    </svg>`
  },
  {
    id: 'butterfly',
    name: 'Butterfly',
    nameCn: '蝴蝶',
    category: 'nature',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <!-- Body -->
        <ellipse cx="100" cy="110" rx="4" ry="40"/>
        <!-- Antennae -->
        <path d="M98 72 Q85 50 75 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        <path d="M102 72 Q115 50 125 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        <circle cx="75" cy="40" r="3"/>
        <circle cx="125" cy="40" r="3"/>
        <!-- Left wings -->
        <path d="M96 85 Q60 50 30 60 Q15 70 20 90 Q25 105 50 110 Q70 112 96 105Z"/>
        <path d="M96 115 Q65 120 45 140 Q35 160 45 172 Q55 180 75 170 Q88 158 96 135Z"/>
        <!-- Right wings -->
        <path d="M104 85 Q140 50 170 60 Q185 70 180 90 Q175 105 150 110 Q130 112 104 105Z"/>
        <path d="M104 115 Q135 120 155 140 Q165 160 155 172 Q145 180 125 170 Q112 158 104 135Z"/>
        <!-- Wing details (cutouts) -->
        <circle cx="55" cy="82" r="10" fill="var(--bg-primary, #f8f9fa)" opacity="0.3"/>
        <circle cx="145" cy="82" r="10" fill="var(--bg-primary, #f8f9fa)" opacity="0.3"/>
        <circle cx="62" cy="148" r="7" fill="var(--bg-primary, #f8f9fa)" opacity="0.3"/>
        <circle cx="138" cy="148" r="7" fill="var(--bg-primary, #f8f9fa)" opacity="0.3"/>
      </g>
    </svg>`
  },
  {
    id: 'bird',
    name: 'Bird',
    nameCn: '飞鸟',
    category: 'animals',
    type: 'png',
    imageUrl: '/bird.png',
  },
  {
    id: 'solid-ring',
    name: 'Solid Ring',
    nameCn: '圆环',
    category: 'borders',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <circle cx="100" cy="100" r="85" fill="none" stroke="currentColor" stroke-width="10"/>
    </svg>`,
    clipSvg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><circle cx="100" cy="100" r="80" fill="black"/></svg>`
  },
  {
    id: 'solid-square',
    name: 'Solid Square',
    nameCn: '正方形',
    category: 'borders',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <rect x="15" y="15" width="170" height="170" fill="none" stroke="currentColor" stroke-width="10" stroke-linejoin="miter"/>
    </svg>`,
    clipSvg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><rect x="20" y="20" width="160" height="160" fill="black"/></svg>`
  },
  {
    id: 'solid-rectangle',
    name: 'Solid Rectangle',
    nameCn: '长方形(竖)',
    category: 'borders',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <rect x="35" y="15" width="130" height="170" fill="none" stroke="currentColor" stroke-width="10" stroke-linejoin="miter"/>
    </svg>`,
    clipSvg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><rect x="40" y="20" width="120" height="160" fill="black"/></svg>`
  },
  {
    id: 'solid-rectangle-h',
    name: 'Solid Rectangle (H)',
    nameCn: '长方形(横)',
    category: 'borders',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <rect x="15" y="35" width="170" height="130" fill="none" stroke="currentColor" stroke-width="10" stroke-linejoin="miter"/>
    </svg>`,
    clipSvg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><rect x="20" y="40" width="160" height="120" fill="black"/></svg>`
  },
  {
    id: 'solid-rounded',
    name: 'Rounded Frame',
    nameCn: '圆角框',
    category: 'borders',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <rect x="15" y="15" width="170" height="170" rx="30" fill="none" stroke="currentColor" stroke-width="10"/>
    </svg>`,
    clipSvg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><rect x="20" y="20" width="160" height="160" rx="26" fill="black"/></svg>`
  },
  {
    id: 'solid-hexagon',
    name: 'Hexagon Frame',
    nameCn: '六边形框',
    category: 'borders',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <polygon points="100,10 178,55 178,145 100,190 22,145 22,55" fill="none" stroke="currentColor" stroke-width="10" stroke-linejoin="miter"/>
    </svg>`,
    clipSvg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><polygon points="100,16 172,58 172,142 100,184 28,142 28,58" fill="black"/></svg>`
  },
  {
    id: 'solid-star',
    name: 'Solid Star',
    nameCn: '星星',
    category: 'symbols',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <path fill="currentColor" d="M100 10 L128 65 L190 75 L145 120 L155 180 L100 150 L45 180 L55 120 L10 75 L72 65 Z" />
    </svg>`
  },
  {
    id: 'solid-moon',
    name: 'Solid Moon',
    nameCn: '月亮',
    category: 'nature',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <path fill="currentColor" d="M165,100 C165,149.7 124.7,190 75,190 C62,190 50,187.2 39,182 C69,173 91,145 91,111 C91,73 63,42 27,31 C40.8,24.2 57,20 75,20 C124.7,20 165,60.3 165,100 Z" />
    </svg>`
  },
  {
    id: 'solid-heart',
    name: 'Solid Heart',
    nameCn: '爱心',
    category: 'symbols',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <path fill="currentColor" d="M100 180 C100 180 20 120 20 65 Q20 20 65 20 Q100 20 100 55 Q100 20 135 20 Q180 20 180 65 C180 120 100 180 100 180 Z" />
    </svg>`
  },
  {
    id: 'solid-cloud',
    name: 'Solid Cloud',
    nameCn: '云朵',
    category: 'nature',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <path fill="currentColor" d="M50 140 A30 30 0 0 1 50 80 A50 50 0 0 1 140 70 A40 40 0 0 1 160 140 Z" />
    </svg>`
  },
  {
    id: 'solid-star-4',
    name: '4-Point Star',
    nameCn: '四角星',
    category: 'symbols',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <path fill="currentColor" d="M100 10 C 100 80 80 100 10 100 C 80 100 100 120 100 190 C 100 120 120 100 190 100 C 120 100 100 80 100 10 Z" />
    </svg>`
  },
  {
    id: 'solid-flower',
    name: 'Flower',
    nameCn: '花朵',
    category: 'nature',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <circle cx="100" cy="110" r="12" />
        <ellipse cx="100" cy="75" rx="25" ry="35" transform="rotate(0, 100, 110)" />
        <ellipse cx="100" cy="75" rx="25" ry="35" transform="rotate(72, 100, 110)" />
        <ellipse cx="100" cy="75" rx="25" ry="35" transform="rotate(144, 100, 110)" />
        <ellipse cx="100" cy="75" rx="25" ry="35" transform="rotate(216, 100, 110)" />
        <ellipse cx="100" cy="75" rx="25" ry="35" transform="rotate(288, 100, 110)" />
      </g>
    </svg>`
  },
  {
    id: 'solid-leaf',
    name: 'Leaf',
    nameCn: '树叶',
    category: 'nature',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <path fill="currentColor" d="M100 190 C90 160 60 130 55 90 C50 50 80 20 120 10 C140 30 150 80 120 130 C100 160 105 180 100 190 Z" />
    </svg>`
  },
  {
    id: 'solid-flower-stem',
    name: 'Flower with Stem',
    nameCn: '带花梗的花朵',
    category: 'nature',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <!-- Slim curved stem -->
        <path d="M95 145 Q90 168 85 195 L91 195 Q97 168 101 145 Z"/>
        <!-- Small leaf on stem -->
        <path d="M93 175 Q72 162 64 147 Q80 150 93 175 Z"/>
        <!-- Flower head tilted right, center at (120, 90) -->
        <ellipse cx="120" cy="62" rx="14" ry="22" transform="rotate(0, 120, 90)"/>
        <ellipse cx="120" cy="62" rx="14" ry="22" transform="rotate(72, 120, 90)"/>
        <ellipse cx="120" cy="62" rx="14" ry="22" transform="rotate(144, 120, 90)"/>
        <ellipse cx="120" cy="62" rx="14" ry="22" transform="rotate(216, 120, 90)"/>
        <ellipse cx="120" cy="62" rx="14" ry="22" transform="rotate(288, 120, 90)"/>
        <!-- Center -->
        <circle cx="120" cy="90" r="9"/>
        <!-- Connecting curve from stem top to flower center -->
        <path d="M101 145 Q108 118 120 105 Q115 100 110 105 Q99 118 95 145 Z"/>
      </g>
    </svg>`
  },
  {
    id: 'solid-drop',
    name: 'Water Drop',
    nameCn: '水滴',
    category: 'nature',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <path fill="currentColor" d="M100 20 C60 90 40 110 40 140 A 60 60 0 0 0 160 140 C160 110 140 90 100 20 Z" />
    </svg>`
  },
  {
    id: 'solid-line',
    name: 'Horizontal Line',
    nameCn: '横线',
    category: 'symbols',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <rect x="10" y="95" width="180" height="10" fill="currentColor" rx="5" />
    </svg>`
  },
  {
    id: 'solid-circle',
    name: 'Solid Circle',
    nameCn: '圆',
    category: 'borders',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <circle cx="100" cy="100" r="90" fill="currentColor" />
    </svg>`
  },
  {
    id: 'fir-tree',
    name: 'Fir Tree',
    nameCn: '杉树',
    category: 'nature',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <path fill="currentColor" d="M100 20 L140 80 L115 80 L155 140 L125 140 L170 190 L110 190 L110 200 L90 200 L90 190 L30 190 L75 140 L45 140 L85 80 L60 80 Z" />
    </svg>`
  },
  {
    id: 'pine-tree',
    name: 'Pine Tree',
    nameCn: '松树',
    category: 'nature',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <path d="M105 190 L95 190 L95 150 Q70 155 55 145 Q30 130 45 110 Q60 90 85 105 L95 95 Q75 80 65 65 Q55 50 75 35 Q90 25 100 45 Q110 25 125 35 Q145 50 135 65 Q125 80 105 95 L115 105 Q140 90 155 110 Q170 130 145 145 Q130 155 105 150 Z" />
      </g>
    </svg>`
  },
  {
    id: 'flames',
    name: 'Flames',
    nameCn: '火焰',
    category: 'nature',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <path d="M100 10 Q110 40 100 70 Q125 55 140 90 Q150 120 120 150 Q150 140 165 170 Q140 185 100 190 Q60 185 35 170 Q50 140 80 150 Q50 120 60 90 Q75 55 100 10 Z"/>
        <path d="M100 50 Q105 70 100 90 Q115 80 125 105 Q130 130 100 150 Q70 130 75 105 Q85 80 100 50 Z" fill="var(--bg-primary, #f8f9fa)" opacity="0.3"/>
        <path d="M100 100 Q105 115 100 130 Q110 125 115 140 Q110 155 100 165 Q90 155 85 140 Q90 125 100 100 Z" fill="currentColor" opacity="0.6"/>
      </g>
    </svg>`
  },
  {
    id: 'undulating-ground',
    name: 'Undulating Ground',
    nameCn: '自然起伏地面',
    category: 'nature',
    type: 'svg',
    svg: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <path d="M0 150 Q50 110 100 150 T200 150 L200 200 L0 200 Z" />
        <path d="M0 170 Q60 140 120 170 T240 170 L240 200 L0 200 Z" opacity="0.5" transform="translate(-20, 10)"/>
        <path d="M-50 185 Q40 165 130 185 T310 185 L310 200 L-50 200 Z" opacity="0.3" transform="translate(0, 5)"/>
      </g>
    </svg>`
  },
  {
    id: 'art-element-1',
    name: 'Artistic Curve 1',
    nameCn: '艺术曲线 1',
    category: 'symbols',
    type: 'svg',
    svgUrl: '/element_1.svg'
  },
  {
    id: 'art-element-6',
    name: 'Artistic Motif 6',
    nameCn: '艺术图腾 6',
    category: 'symbols',
    type: 'svg',
    svgUrl: '/element_6.svg'
  },
  {
    id: 'deer-scene-2',
    name: 'Deer Mountain Scene',
    nameCn: '鹿鸣山涧',
    category: 'nature',
    type: 'svg',
    svgUrl: '/2.svg'
  },
  {
    id: 'deer-scene-no-deer',
    name: 'Mountain Lake Background',
    nameCn: '山涧远景',
    category: 'nature',
    type: 'svg',
    svgUrl: '/2_no_deer.svg'
  }
];

export const elementCategories = [
  { id: 'all', name: '全部', icon: '✦' },
  { id: 'borders', name: '边框', icon: '🖼️' },
  { id: 'animals', name: '动物', icon: '🦅' },
  { id: 'nature', name: '自然', icon: '🌿' },
  { id: 'symbols', name: '符号', icon: '✧' },
  { id: 'mythical', name: '神话', icon: '🐉' },
];
