// Compact, self-contained marks in a 32-unit coordinate system.
export function icon(name, x, y, width, color) {
  const stroke = d => `<path d="${d}" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" fill="none"/>`
  const label = (s, size, weight=700) => `<text x="16" y="23" font-size="${size}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="${weight}" letter-spacing="-1">${s}</text>`
  const marks = {
    'C#': stroke('M16 1 29 8.5V23.5L16 31 3 23.5V8.5Z') + label('C#',16),
    JavaScript: '<rect x="2" y="2" width="28" height="28" rx="3"/><text x="7" y="26" font-family="Arial,sans-serif" font-weight="bold" font-size="17" fill="#201417">JS</text>',
    React: '<circle cx="16" cy="16" r="2.8"/>' + [0,60,120].map(r=>`<ellipse transform="rotate(${r} 16 16)" cx="16" cy="16" rx="15" ry="5.8" fill="none" stroke="currentColor" stroke-width="1.5"/>`).join(''),
    Capacitor: '<path d="M1 8h30v5H1zm0 11h30v5H1zM8 1h5v30H8zm11 0h5v30h-5z" transform="rotate(45 16 16)"/>',
    Express: label('ex',26,400),
    PostgreSQL: stroke('M10 21C6 32 2 17 2 9Q2 1 12 4Q17 2 21 4Q31 1 30 10Q29 16 25 20L30 21Q29 24 22 23Q22 31 17 30Q14 30 15 22Q11 26 8 24L13 20Q7 15 10 9Q14 1 21 4Q26 7 25 12L22 13V23M15 22L14 13L10 12M22 13Q21 17 25 20')+'<circle cx="12" cy="14.5" r="1"/>',
    HTML: stroke('M4 3H28L26 27L16 30L6 27ZM22 9H10L11 15H21L20 22L16 23L12 22L11.7 20'),
    CSS: stroke('M4 3H28L26 27L16 30L6 27ZM10 9H22L20 22L16 23L12 22L11.7 20M12 15H21'),
    Portfolio: stroke('M2 16H30M16 2C7 8 7 24 16 30C25 24 25 8 16 2ZM30 16A14 14 0 1 1 2 16A14 14 0 1 1 30 16'),
    LinkedIn: '<path d="M3 11H9V29H3ZM13 11H18V13Q20 10 23 10Q30 10 30 18V29H24V19Q24 15 21 15Q18 15 18 19V29H13Z"/><circle cx="6" cy="5" r="3"/>',
    Instagram: stroke('M10 3H22Q29 3 29 10V22Q29 29 22 29H10Q3 29 3 22V10Q3 3 10 3ZM22 16A6 6 0 1 1 10 16A6 6 0 1 1 22 16')+'<circle cx="23.5" cy="8.5" r="1.7"/>',
    Email: stroke('M2 6H30V26H2ZM2 7L16 18L30 7')
  }
  if(!marks[name]) throw Error('Missing icon for ' + name)
  return `<g color="${color}" fill="currentColor" transform="translate(${x} ${y}) scale(${width/32})">${marks[name]}</g>`
}
